"""AI provider client and structured JSON extraction service."""

import json
import logging
import re
from typing import Any

from openai import (
    APIConnectionError,
    APIError,
    APITimeoutError,
    AsyncOpenAI,
    AuthenticationError,
    BadRequestError,
    RateLimitError,
)
from pydantic import ValidationError

from backend.config import Settings
from backend.models.schemas import DEFAULT_INDUSTRY, RawAIAnalysisOutput, normalize_industry
from backend.prompts.analysis_prompt import SYSTEM_PROMPT, build_analysis_user_prompt

logger = logging.getLogger("briefready.ai")

_JSON_FENCE_RE = re.compile(
    r"^\s*```(?:json)?\s*(.*?)\s*```\s*$",
    re.DOTALL | re.IGNORECASE,
)


class AIServiceError(Exception):
    """Base error for AI provider failures with safe user-facing messages."""

    def __init__(
        self,
        message: str,
        *,
        code: str = "ANALYSIS_FAILED",
        status_code: int = 503,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


class AIConfigurationError(AIServiceError):
    """Raised when AI credentials or configuration are missing."""

    def __init__(self, message: str = "AI analysis service is not configured.") -> None:
        super().__init__(message, code="AI_NOT_CONFIGURED", status_code=503)


class AITimeoutError(AIServiceError):
    """Raised when the upstream AI provider times out."""

    def __init__(
        self,
        message: str = "The analysis request timed out. Please try again.",
    ) -> None:
        super().__init__(message, code="AI_TIMEOUT", status_code=504)


class AIRateLimitError(AIServiceError):
    """Raised when the upstream AI provider rejects requests due to rate limits."""

    def __init__(
        self,
        message: str = "AI analysis service is busy right now. Please wait a moment and try again.",
    ) -> None:
        super().__init__(message, code="PROVIDER_RATE_LIMITED", status_code=429)


class AIInvalidResponseError(AIServiceError):
    """Raised when the AI provider returns malformed or non-schema JSON."""

    def __init__(
        self,
        message: str = "Unable to parse structured requirements from the AI response. Please try again.",
    ) -> None:
        super().__init__(message, code="INVALID_AI_RESPONSE", status_code=502)


class AIProviderError(AIServiceError):
    """Raised when the upstream AI provider returns an unexpected API error."""

    def __init__(
        self,
        message: str = "Analysis service is temporarily unavailable. Please try again.",
    ) -> None:
        super().__init__(message, code="ANALYSIS_FAILED", status_code=503)


def extract_json_payload(raw_text: str) -> dict[str, Any]:
    """Parse JSON from AI output, stripping accidental markdown code fences."""
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise AIInvalidResponseError("AI provider returned an empty response.")

    cleaned = raw_text.strip()
    fence_match = _JSON_FENCE_RE.match(cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()

    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1 and end > start:
            try:
                parsed = json.loads(cleaned[start : end + 1])
            except json.JSONDecodeError as exc:
                raise AIInvalidResponseError() from exc
        else:
            raise AIInvalidResponseError()

    if not isinstance(parsed, dict):
        raise AIInvalidResponseError()

    return parsed


class AIAnalysisClient:
    """Async client wrapping OpenAI / OpenAI-compatible chat completions."""

    def __init__(self, settings: Settings, client: AsyncOpenAI | None = None) -> None:
        self.settings = settings
        self._client = client

    def _get_client(self) -> AsyncOpenAI:
        if self._client is not None:
            return self._client

        if not self.settings.is_ai_configured:
            raise AIConfigurationError(
                "AI provider API key is not configured on the server."
            )

        kwargs: dict[str, Any] = {
            "api_key": self.settings.openai_api_key,
            "timeout": self.settings.ai_timeout_seconds,
            "max_retries": 2,
        }
        if self.settings.openai_base_url:
            kwargs["base_url"] = self.settings.openai_base_url

        self._client = AsyncOpenAI(**kwargs)
        return self._client

    async def _request_completion(
        self,
        client: AsyncOpenAI,
        request_text: str,
        *,
        industry: str = DEFAULT_INDUSTRY,
        use_json_format: bool,
        use_reasoning_effort: bool = True,
    ) -> str:
        params: dict[str, Any] = {
            "model": self.settings.openai_model,
            "temperature": self.settings.ai_temperature,
            "max_tokens": self.settings.ai_max_tokens,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": build_analysis_user_prompt(
                        request_text,
                        industry=industry,
                    ),
                },
            ],
        }
        if use_json_format:
            params["response_format"] = {"type": "json_object"}
        if use_reasoning_effort and self.settings.ai_provider == "gemini":
            params["reasoning_effort"] = "minimal"

        completion = await client.chat.completions.create(**params)
        if not completion.choices:
            raise AIInvalidResponseError()
        content = completion.choices[0].message.content
        if not content:
            raise AIInvalidResponseError()
        return content

    async def generate_raw_analysis(
        self,
        request_text: str,
        industry: str = DEFAULT_INDUSTRY,
    ) -> RawAIAnalysisOutput:
        """Send client request text and industry context to the configured LLM and validate raw JSON."""
        normalized_industry = normalize_industry(industry)
        client = self._get_client()

        try:
            try:
                raw_content = await self._request_completion(
                    client,
                    request_text,
                    industry=normalized_industry,
                    use_json_format=True,
                )
            except BadRequestError as exc:
                err_text = str(exc).lower()
                # Some OpenAI-compatible endpoints reject response_format or reasoning_effort.
                if "response_format" in err_text or "reasoning_effort" in err_text:
                    logger.info("Retrying completion with relaxed optional parameters.")
                    raw_content = await self._request_completion(
                        client,
                        request_text,
                        industry=normalized_industry,
                        use_json_format="response_format" not in err_text,
                        use_reasoning_effort="reasoning_effort" not in err_text,
                    )
                else:
                    raise
        except AIServiceError:
            raise
        except APITimeoutError as exc:
            logger.warning("Upstream AI provider timed out.")
            raise AITimeoutError() from exc
        except RateLimitError as exc:
            logger.warning("Upstream AI provider rate limit reached.")
            raise AIRateLimitError() from exc
        except AuthenticationError as exc:
            logger.error("Upstream AI provider authentication failed.")
            raise AIConfigurationError(
                "AI provider authentication failed. Check server API key configuration."
            ) from exc
        except APIConnectionError as exc:
            logger.warning("Unable to connect to upstream AI provider.")
            raise AIProviderError(
                "Unable to reach the AI provider. Please try again shortly."
            ) from exc
        except APIError as exc:
            logger.warning("Upstream AI provider returned API error status=%s", getattr(exc, "status_code", "unknown"))
            raise AIProviderError() from exc

        payload = extract_json_payload(raw_content)

        try:
            return RawAIAnalysisOutput.model_validate(payload)
        except ValidationError as exc:
            logger.warning("AI JSON failed Pydantic schema validation (%d errors).", len(exc.errors()))
            raise AIInvalidResponseError() from exc
