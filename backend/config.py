"""Configuration management for the BriefReady backend."""

from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
ENV_FILE_PATH = BACKEND_DIR / ".env"

# Load backend/.env if present without overriding explicit environment variables.
if ENV_FILE_PATH.exists():
    load_dotenv(dotenv_path=ENV_FILE_PATH, override=False)


def _parse_bool(value: Optional[str], default: bool) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_int(value: Optional[str], default: int) -> int:
    if value is None or not value.strip():
        return default
    try:
        return int(value.strip())
    except ValueError:
        return default


def _parse_float(value: Optional[str], default: float) -> float:
    if value is None or not value.strip():
        return default
    try:
        return float(value.strip())
    except ValueError:
        return default


def _parse_origins(value: Optional[str]) -> list[str]:
    if not value or not value.strip():
        return ["http://localhost:5173", "http://127.0.0.1:5173"]
    return [origin.strip().rstrip("/") for origin in value.split(",") if origin.strip()]


@dataclass(frozen=True)
class Settings:
    """Application settings loaded from environment variables."""

    app_name: str
    app_version: str
    environment: str
    log_level: str

    ai_provider: str
    openai_api_key: Optional[str]
    openai_base_url: Optional[str]
    openai_model: str
    ai_timeout_seconds: float
    ai_temperature: float
    ai_max_tokens: int

    cors_origins: list[str]
    min_request_length: int
    max_request_length: int
    max_body_bytes: int

    rate_limit_enabled: bool
    rate_limit_requests: int
    rate_limit_window_seconds: int
    database_path: str = "backend/data/briefready.db"

    @property
    def is_ai_configured(self) -> bool:
        """Return True when a non-placeholder API key is present."""
        if not self.openai_api_key:
            return False
        stripped = self.openai_api_key.strip()
        if not stripped or stripped in {
            "your_openai_api_key_here",
            "your_gemini_api_key_here",
        }:
            return False
        return True


GEMINI_OPENAI_COMPAT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite"


def load_settings() -> Settings:
    """Build a fresh Settings instance from the current environment."""
    raw_provider = os.getenv("AI_PROVIDER", "").strip().lower()
    gemini_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    openai_key = (os.getenv("OPENAI_API_KEY") or "").strip()

    if not raw_provider:
        ai_provider = "gemini" if gemini_key and not openai_key else "openai"
    else:
        ai_provider = raw_provider

    if ai_provider == "gemini":
        api_key = gemini_key or openai_key or None
        base_url = (
            os.getenv("OPENAI_BASE_URL") or ""
        ).strip() or GEMINI_OPENAI_COMPAT_BASE_URL
        configured_model = (
            os.getenv("GEMINI_MODEL") or os.getenv("OPENAI_MODEL") or ""
        ).strip()
        model = (
            configured_model
            if configured_model and configured_model != "gpt-4o-mini"
            else DEFAULT_GEMINI_MODEL
        )
    else:
        api_key = openai_key or None
        raw_base_url = os.getenv("OPENAI_BASE_URL")
        base_url = raw_base_url.strip() if raw_base_url and raw_base_url.strip() else None
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"

    default_db_path = str(BACKEND_DIR / "data" / "briefready.db")
    raw_db_path = (os.getenv("DATABASE_PATH") or os.getenv("BRIEFS_DB_PATH") or "").strip()

    return Settings(
        app_name="BriefReady API",
        app_version="1.0.0",
        environment=os.getenv("ENVIRONMENT", "development").strip() or "development",
        log_level=os.getenv("LOG_LEVEL", "INFO").strip().upper() or "INFO",
        ai_provider=ai_provider,
        openai_api_key=api_key,
        openai_base_url=base_url,
        openai_model=model,
        ai_timeout_seconds=max(5.0, _parse_float(os.getenv("AI_TIMEOUT_SECONDS"), 60.0)),
        ai_temperature=max(0.0, min(1.0, _parse_float(os.getenv("AI_TEMPERATURE"), 0.1))),
        ai_max_tokens=max(500, _parse_int(os.getenv("AI_MAX_TOKENS"), 3500)),
        cors_origins=_parse_origins(os.getenv("CORS_ORIGINS")),
        min_request_length=10,
        max_request_length=10000,
        max_body_bytes=max(16384, _parse_int(os.getenv("MAX_BODY_BYTES"), 65536)),
        rate_limit_enabled=_parse_bool(os.getenv("RATE_LIMIT_ENABLED"), True),
        rate_limit_requests=max(1, _parse_int(os.getenv("RATE_LIMIT_REQUESTS"), 20)),
        rate_limit_window_seconds=max(
            1, _parse_int(os.getenv("RATE_LIMIT_WINDOW_SECONDS"), 60)
        ),
        database_path=raw_db_path or default_db_path,
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings."""
    return load_settings()
