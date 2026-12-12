"""FastAPI entrypoint for the BriefReady backend."""

from datetime import datetime, timezone
import logging
from typing import Optional

from fastapi import FastAPI, Query, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from backend.config import Settings, get_settings
from backend.db.brief_store import BriefStoreError, SQLiteBriefStore
from backend.models.schemas import (
    AnalysisResponse,
    AnalyzeRequest,
    ApproveBriefRequest,
    BriefRevisionsResponse,
    CreateBriefRequest,
    CreateBriefResponse,
    CreateCommentRequest,
    ErrorDetail,
    ErrorResponse,
    HealthResponse,
    RequestChangesRequest,
    SaveBriefRevisionRequest,
    SharedBrief,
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


def _resolve_share_token(request: Request, token: Optional[str]) -> Optional[str]:
    if isinstance(token, str) and token.strip():
        return token.strip()
    header_token = request.headers.get("x-share-token")
    if isinstance(header_token, str) and header_token.strip():
        return header_token.strip()
    return None


def create_app(
    settings: Settings | None = None,
    analysis_service: AnalysisService | None = None,
    brief_store: SQLiteBriefStore | None = None,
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
    app.state.brief_store = brief_store or SQLiteBriefStore(
        active_settings.database_path
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Share-Token"],
    )

    @app.middleware("http")
    async def enforce_request_limits(request: Request, call_next):
        if request.method in {"POST", "PUT", "PATCH"}:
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

    @app.exception_handler(BriefStoreError)
    async def handle_brief_store_error(_: Request, exc: BriefStoreError):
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
        return await service.analyze_request(
            payload.requestText,
            industry=payload.industry,
        )

    @app.post(
        "/api/briefs",
        response_model=CreateBriefResponse,
        status_code=status.HTTP_201_CREATED,
        responses={400: {"model": ErrorResponse}, 413: {"model": ErrorResponse}},
    )
    async def create_shared_brief(
        payload: CreateBriefRequest,
        request: Request,
    ) -> CreateBriefResponse:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.create_brief(payload)

    @app.get(
        "/api/briefs/{brief_id}",
        response_model=SharedBrief,
        responses={
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def get_shared_brief(
        brief_id: str,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> SharedBrief:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.get_brief(brief_id, _resolve_share_token(request, token))

    @app.post(
        "/api/briefs/{brief_id}/comments",
        response_model=SharedBrief,
        status_code=status.HTTP_201_CREATED,
        responses={
            400: {"model": ErrorResponse},
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def add_brief_comment(
        brief_id: str,
        payload: CreateCommentRequest,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> SharedBrief:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.add_comment(
            brief_id,
            _resolve_share_token(request, token),
            payload,
        )

    @app.post(
        "/api/briefs/{brief_id}/request-changes",
        response_model=SharedBrief,
        responses={
            400: {"model": ErrorResponse},
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def request_brief_changes(
        brief_id: str,
        payload: RequestChangesRequest,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> SharedBrief:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.request_changes(
            brief_id,
            _resolve_share_token(request, token),
            payload,
        )

    @app.post(
        "/api/briefs/{brief_id}/approve",
        response_model=SharedBrief,
        responses={
            400: {"model": ErrorResponse},
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def approve_shared_brief(
        brief_id: str,
        payload: ApproveBriefRequest,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> SharedBrief:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.approve_brief(
            brief_id,
            _resolve_share_token(request, token),
            payload,
        )

    @app.get(
        "/api/briefs/{brief_id}/revisions",
        response_model=BriefRevisionsResponse,
        responses={
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def get_brief_revisions(
        brief_id: str,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> BriefRevisionsResponse:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.get_revisions(brief_id, _resolve_share_token(request, token))

    @app.post(
        "/api/briefs/{brief_id}/revisions",
        response_model=SharedBrief,
        status_code=status.HTTP_201_CREATED,
        responses={
            400: {"model": ErrorResponse},
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def save_brief_revision(
        brief_id: str,
        payload: SaveBriefRevisionRequest,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> SharedBrief:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.save_revision(
            brief_id,
            _resolve_share_token(request, token),
            payload,
        )

    @app.put(
        "/api/briefs/{brief_id}",
        response_model=SharedBrief,
        responses={
            400: {"model": ErrorResponse},
            401: {"model": ErrorResponse},
            403: {"model": ErrorResponse},
            404: {"model": ErrorResponse},
        },
    )
    async def update_shared_brief(
        brief_id: str,
        payload: SaveBriefRevisionRequest,
        request: Request,
        token: Optional[str] = Query(default=None),
    ) -> SharedBrief:
        store: SQLiteBriefStore = request.app.state.brief_store
        return store.save_revision(
            brief_id,
            _resolve_share_token(request, token),
            payload,
        )

    return app


app = create_app()
