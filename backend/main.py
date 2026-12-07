"""FastAPI entrypoint for the BriefReady backend."""

from datetime import datetime, timezone
import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from backend.config import Settings, get_settings
from backend.models.schemas import (
    AnalysisResponse,
    AnalyzeRequest,
    ErrorDetail,
    ErrorResponse,
    HealthResponse,
)
from backend.services.ai_service import AIAnalysisClient, AIServiceError
from backend.services.analysis_service import AnalysisService
from backend.utils.rate_limiter import InMemoryRateLimiter


def _configure_logging(level_name: str) -> None:
    level = getattr(logging, level_name.upper(), logging.INFO)
    logging.basicConfig(
        level=level,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )
    # Prevent third-party HTTP debug logs from exposing authorization headers.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)
    logging.getLogger("openai").setLevel(logging.WARNING)


def _error_json(status_code: int, code: str, message: str) -> JSONResponse:
    payload = ErrorResponse(error=ErrorDetail(code=code, message=message))
    return JSONResponse(status_code=status_code, content=payload.model_dump())


def _extract_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_ip = forwarded_for.split(",")[0].strip()
        if first_ip:
            return first_ip
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def create_app(
    settings: Settings | None = None,
    analysis_service: AnalysisService | None = None,
) -> FastAPI:
    """Application factory for BriefReady FastAPI server."""
    active_settings = settings or get_settings()
    _configure_logging(active_settings.log_level)
    logger = logging.getLogger("briefready.api")

    app = FastAPI(
        title=active_settings.app_name,
        version=active_settings.app_version,
        docs_url="/api/docs" if active_settings.environment != "production" else None,
        redoc_url=None,
    )

    app.state.settings = active_settings
    app.state.rate_limiter = InMemoryRateLimiter(
        max_requests=active_settings.rate_limit_requests,
        window_seconds=active_settings.rate_limit_window_seconds,
    )
    app.state.analysis_service = analysis_service or AnalysisService(
        AIAnalysisClient(active_settings)
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    @app.middleware("http")
    async def enforce_request_limits(request: Request, call_next):
        if request.method == "POST":
            content_length = request.headers.get("content-length")
            if content_length:
                try:
                    if int(content_length) > active_settings.max_body_bytes:
                        return _error_json(
                            status.HTTP_413_CONTENT_TOO_LARGE,
                            "PAYLOAD_TOO_LARGE",
                            "Request payload exceeds the allowed size limit.",
                        )
                except ValueError:
                    return _error_json(
                        status.HTTP_400_BAD_REQUEST,
                        "INVALID_INPUT",
                        "Invalid Content-Length header.",
                    )

            body = await request.body()
            if len(body) > active_settings.max_body_bytes:
                return _error_json(
                    status.HTTP_413_CONTENT_TOO_LARGE,
                    "PAYLOAD_TOO_LARGE",
                    "Request payload exceeds the allowed size limit.",
                )

        return await call_next(request)

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_: Request, exc: RequestValidationError):
        errors = exc.errors()
        message = "Please provide a valid client project request (10 to 10,000 characters)."
        if errors:
            first = errors[0]
            raw_msg = str(first.get("msg", "")).strip()
            if raw_msg.startswith("Value error, "):
                raw_msg = raw_msg[len("Value error, ") :]
            loc = first.get("loc", ())
            if first.get("type") == "json_invalid":
                message = "Invalid JSON request body."
            elif "requestText" in loc and first.get("type") == "missing":
                message = "Please provide a 'requestText' field describing the client request."
            elif raw_msg:
                message = raw_msg

        return _error_json(
            status.HTTP_400_BAD_REQUEST,
            "INVALID_INPUT",
            message,
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(_: Request, exc: StarletteHTTPException):
        code = "HTTP_ERROR"
        if exc.status_code == status.HTTP_404_NOT_FOUND:
            code = "NOT_FOUND"
        elif exc.status_code == status.HTTP_405_METHOD_NOT_ALLOWED:
            code = "METHOD_NOT_ALLOWED"
        return _error_json(exc.status_code, code, str(exc.detail))

    @app.exception_handler(AIServiceError)
    async def handle_ai_service_error(_: Request, exc: AIServiceError):
        return _error_json(exc.status_code, exc.code, exc.message)

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_: Request, exc: Exception):
        logger.error("Unhandled server error: %s", type(exc).__name__)
        return _error_json(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "ANALYSIS_FAILED",
            "Analysis service is temporarily unavailable. Please try again.",
        )

    @app.get("/api/health", response_model=HealthResponse)
    async def health_check(request: Request) -> HealthResponse:
        cfg: Settings = request.app.state.settings
        return HealthResponse(
            status="ok",
            service=cfg.app_name,
            version=cfg.app_version,
            environment=cfg.environment,
            aiConfigured=cfg.is_ai_configured,
            aiProvider=cfg.ai_provider,
            model=cfg.openai_model,
            timestamp=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        )

    @app.post(
        "/api/analyze",
        response_model=AnalysisResponse,
        responses={
            400: {"model": ErrorResponse},
            413: {"model": ErrorResponse},
            422: {"model": ErrorResponse},
            429: {"model": ErrorResponse},
            502: {"model": ErrorResponse},
            503: {"model": ErrorResponse},
            504: {"model": ErrorResponse},
        },
    )
    async def analyze_project(
        payload: AnalyzeRequest,
        request: Request,
    ) -> AnalysisResponse | JSONResponse:
        cfg: Settings = request.app.state.settings
        if cfg.rate_limit_enabled:
            client_ip = _extract_client_ip(request)
            allowed, retry_after = request.app.state.rate_limiter.allow_request(client_ip)
            if not allowed:
                return JSONResponse(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    headers={"Retry-After": str(retry_after)},
                    content=ErrorResponse(
                        error=ErrorDetail(
                            code="RATE_LIMITED",
                            message="Too many analysis requests. Please wait a moment before trying again.",
                        )
                    ).model_dump(),
                )

        service: AnalysisService = request.app.state.analysis_service
        return await service.analyze_request(payload.requestText)

    return app


app = create_app()
