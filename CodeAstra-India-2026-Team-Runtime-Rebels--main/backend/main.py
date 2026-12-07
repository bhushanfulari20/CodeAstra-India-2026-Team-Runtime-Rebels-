import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routes.analyze import router as analyze_router
from services.errors import AnalysisOutputError, AIServiceUnavailable

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="BriefReady API",
    description="Grounded project requirement analysis for the BriefReady frontend.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


def error_response(status_code: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message}},
    )


def is_request_text_field_error(error: dict) -> bool:
    location = error.get("loc", ())
    return "requestText" in location or "project_request" in location


@app.exception_handler(RequestValidationError)
async def handle_request_validation(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    del request
    errors = exc.errors()

    if any(error.get("type") == "json_invalid" for error in errors):
        message = "Request body must be valid JSON."
    elif any(
        error.get("type") == "missing" and is_request_text_field_error(error)
        for error in errors
    ):
        message = "Please provide at least 10 characters describing the client request."
    elif any(
        is_request_text_field_error(error)
        and "10,000 characters" in error.get("msg", "")
        for error in errors
    ):
        message = "Request text must not exceed 10,000 characters."
    elif any(
        is_request_text_field_error(error)
        and "10 characters" in error.get("msg", "")
        for error in errors
    ):
        message = "Please provide at least 10 characters describing the client request."
    else:
        message = "Request body must contain a valid string field named requestText."

    return error_response(400, "INVALID_INPUT", message)


@app.exception_handler(AnalysisOutputError)
async def handle_invalid_analysis(
    request: Request, exc: AnalysisOutputError
) -> JSONResponse:
    del request
    logger.warning("Analysis output could not be validated: %s", exc)
    return error_response(
        422,
        "UNPROCESSABLE_REQUEST",
        "Unable to extract requirements from the provided text.",
    )


@app.exception_handler(AIServiceUnavailable)
async def handle_ai_failure(
    request: Request, exc: AIServiceUnavailable
) -> JSONResponse:
    del request
    logger.error("AI analysis service unavailable: %s", exc)
    return error_response(
        503,
        "ANALYSIS_FAILED",
        "Analysis service is temporarily unavailable. Please try again.",
    )


@app.exception_handler(Exception)
async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    del request
    logger.error(
        "Unexpected server error: %s",
        exc,
        exc_info=(type(exc), exc, exc.__traceback__),
    )
    return error_response(
        500,
        "ANALYSIS_FAILED",
        "Analysis service is temporarily unavailable. Please try again.",
    )


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(analyze_router)
