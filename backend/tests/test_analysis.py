"""Unit tests for AI service error handling and analysis pipeline."""

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import httpx
from openai import (
    APIConnectionError,
    APIError,
    APITimeoutError,
    AuthenticationError,
    BadRequestError,
    RateLimitError,
)
import pytest

from backend.config import (
    DEFAULT_GEMINI_MODEL,
    GEMINI_OPENAI_COMPAT_BASE_URL,
    Settings,
    load_settings,
)
from backend.models.schemas import (
    DEFAULT_INDUSTRY,
    SUPPORTED_INDUSTRIES,
    normalize_industry,
)
from backend.prompts.analysis_prompt import (
    build_analysis_user_prompt,
    get_industry_template,
)
from backend.services.ai_service import (
    AIAnalysisClient,
    AIConfigurationError,
    AIInvalidResponseError,
    AIProviderError,
    AIRateLimitError,
    AITimeoutError,
    extract_json_payload,
)
from backend.services.analysis_service import AnalysisService


def _make_settings(**overrides) -> Settings:
    defaults = {
        "app_name": "BriefReady API",
        "app_version": "1.0.0",
        "environment": "test",
        "log_level": "WARNING",
        "ai_provider": "openai",
        "openai_api_key": "sk-test-secret-key-do-not-leak",
        "openai_base_url": None,
        "openai_model": "gpt-4o-mini",
        "ai_timeout_seconds": 15.0,
        "ai_temperature": 0.1,
        "ai_max_tokens": 2000,
        "cors_origins": ["http://localhost:5173"],
        "min_request_length": 10,
        "max_request_length": 10000,
        "max_body_bytes": 65536,
        "rate_limit_enabled": False,
        "rate_limit_requests": 20,
        "rate_limit_window_seconds": 60,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _mock_openai_response(content: str):
    return SimpleNamespace(
        choices=[SimpleNamespace(message=SimpleNamespace(content=content))]
    )


def _dummy_httpx_request() -> httpx.Request:
    return httpx.Request("POST", "https://api.openai.com/v1/chat/completions")


def _dummy_httpx_response(status_code: int) -> httpx.Response:
    return httpx.Response(status_code=status_code, request=_dummy_httpx_request())


def test_extract_json_payload_handles_markdown_fences():
    raw = '```json\n{"hello": "world"}\n```'
    assert extract_json_payload(raw) == {"hello": "world"}


def test_extract_json_payload_rejects_non_json():
    with pytest.raises(AIInvalidResponseError):
        extract_json_payload("This is not JSON at all.")


@pytest.mark.asyncio
async def test_missing_api_key_raises_configuration_error():
    settings = _make_settings(openai_api_key=None)
    client = AIAnalysisClient(settings)
    with pytest.raises(AIConfigurationError):
        await client.generate_raw_analysis("I need an e-commerce website.")


@pytest.mark.asyncio
async def test_placeholder_api_key_raises_configuration_error():
    settings = _make_settings(openai_api_key="your_openai_api_key_here")
    client = AIAnalysisClient(settings)
    with pytest.raises(AIConfigurationError):
        await client.generate_raw_analysis("I need an e-commerce website.")


@pytest.mark.asyncio
async def test_valid_ai_response_builds_complete_analysis():
    original = (
        "I want an e-commerce website where customers can browse products, "
        "add items to cart and make payments. The website should be modern and mobile-friendly."
    )
    valid_json = """{
      "confirmedRequirements": [
        {
          "id": "c1",
          "title": "E-commerce website",
          "explanation": "Client asks for an e-commerce site.",
          "evidenceQuote": "I want an e-commerce website"
        },
        {
          "id": "c2",
          "title": "Browse, cart, and payments",
          "explanation": "Client specifies browsing, cart, and payment capability.",
          "evidenceQuote": "browse products, add items to cart and make payments"
        }
      ],
      "unclearRequirements": [
        {
          "id": "u1",
          "title": "Modern design expectation",
          "explanation": "'Modern' lacks brand or UI guidelines.",
          "evidenceQuote": "modern and mobile-friendly"
        }
      ],
      "missingDecisions": [
        {
          "id": "m1",
          "title": "Payment gateway selection",
          "explanation": "No payment provider is named.",
          "impact": "High — determines checkout integration.",
          "evidenceQuote": null
        }
      ],
      "projectBrief": {
        "title": "E-Commerce Website Project Brief",
        "summary": "Build an online store with browsing, cart, and payments.",
        "confirmedScope": ["E-commerce website", "Browse products, cart, payments"],
        "pendingClarifications": ["Visual design definition for 'modern'"],
        "assumptionsAndRisks": ["Payment integration timeline depends on gateway choice."]
      },
      "deliverables": [
        {
          "id": "d1",
          "title": "Requirements & Gateway Sign-off",
          "description": "Confirm payment provider and design guidelines.",
          "category": "Planning",
          "completed": false
        }
      ],
      "clientQuestions": [
        {
          "id": "q1",
          "group": "Payments",
          "question": "Which payment gateway should we integrate?"
        }
      ]
    }"""

    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        return_value=_mock_openai_response(valid_json)
    )

    service = AnalysisService(AIAnalysisClient(_make_settings(), client=mock_sdk))
    result = await service.analyze_request(original)

    assert result.originalRequest == original
    assert len(result.confirmedRequirements) == 2
    assert result.confirmedRequirements[0].id == "conf-1"
    assert result.confirmedRequirements[0].evidenceVerified is True
    assert result.evidenceValidation.allConfirmedVerified is True
    assert result.deliverables[0].id == "del-1"
    assert result.deliverables[0].completed is False
    assert result.clientQuestions[0].id == "q-1"
    assert result.analysisId.startswith("brief_")


@pytest.mark.asyncio
async def test_invalid_ai_json_raises_invalid_response_error():
    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        return_value=_mock_openai_response('{"confirmedRequirements": "wrong-type"}')
    )

    client = AIAnalysisClient(_make_settings(), client=mock_sdk)
    with pytest.raises(AIInvalidResponseError):
        await client.generate_raw_analysis("I need a website for my business.")


@pytest.mark.asyncio
async def test_provider_timeout_maps_to_ai_timeout_error():
    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        side_effect=APITimeoutError(request=_dummy_httpx_request())
    )

    client = AIAnalysisClient(_make_settings(), client=mock_sdk)
    with pytest.raises(AITimeoutError):
        await client.generate_raw_analysis("I need a website for my business.")


@pytest.mark.asyncio
async def test_provider_rate_limit_maps_to_rate_limit_error():
    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        side_effect=RateLimitError(
            "Rate limit exceeded",
            response=_dummy_httpx_response(429),
            body=None,
        )
    )

    client = AIAnalysisClient(_make_settings(), client=mock_sdk)
    with pytest.raises(AIRateLimitError):
        await client.generate_raw_analysis("I need a website for my business.")


@pytest.mark.asyncio
async def test_provider_auth_error_does_not_leak_secret_key():
    secret = "sk-test-secret-key-do-not-leak"
    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        side_effect=AuthenticationError(
            f"Incorrect API key provided: {secret}",
            response=_dummy_httpx_response(401),
            body=None,
        )
    )

    client = AIAnalysisClient(_make_settings(openai_api_key=secret), client=mock_sdk)
    with pytest.raises(AIConfigurationError) as exc_info:
        await client.generate_raw_analysis("I need a website for my business.")

    assert secret not in exc_info.value.message


@pytest.mark.asyncio
async def test_provider_connection_and_api_errors():
    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        side_effect=APIConnectionError(request=_dummy_httpx_request())
    )
    client = AIAnalysisClient(_make_settings(), client=mock_sdk)
    with pytest.raises(AIProviderError):
        await client.generate_raw_analysis("I need a website for my business.")

    mock_sdk.chat.completions.create = AsyncMock(
        side_effect=APIError(
            "Upstream server error",
            request=_dummy_httpx_request(),
            body=None,
        )
    )
    with pytest.raises(AIProviderError):
        await client.generate_raw_analysis("I need a website for my business.")


@pytest.mark.asyncio
async def test_response_format_fallback_when_provider_rejects_json_object():
    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        side_effect=[
            BadRequestError(
                "response_format json_object is not supported by this model",
                response=_dummy_httpx_response(400),
                body=None,
            ),
            _mock_openai_response(
                '{"confirmedRequirements":[],"unclearRequirements":[],"missingDecisions":[],"projectBrief":{"title":"Test","summary":"Summary","confirmedScope":[],"pendingClarifications":[],"assumptionsAndRisks":[]},"deliverables":[],"clientQuestions":[]}'
            ),
        ]
    )

    client = AIAnalysisClient(_make_settings(), client=mock_sdk)
    raw = await client.generate_raw_analysis("I need a website for my business.")
    assert raw.projectBrief.title == "Test"
    assert mock_sdk.chat.completions.create.await_count == 2


def test_load_settings_supports_gemini_provider(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "AIza-test-gemini-key")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_BASE_URL", raising=False)
    monkeypatch.delenv("OPENAI_MODEL", raising=False)
    monkeypatch.delenv("GEMINI_MODEL", raising=False)

    settings = load_settings()
    assert settings.ai_provider == "gemini"
    assert settings.openai_api_key == "AIza-test-gemini-key"
    assert settings.openai_base_url == GEMINI_OPENAI_COMPAT_BASE_URL
    assert settings.openai_model == DEFAULT_GEMINI_MODEL
    assert settings.is_ai_configured is True


def test_load_settings_rejects_placeholder_gemini_key(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "your_gemini_api_key_here")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    settings = load_settings()
    assert settings.is_ai_configured is False


@pytest.mark.parametrize(
    ("industry", "expected_snippet"),
    [
        ("healthcare", "Patient data privacy"),
        ("education", "Student, teacher, administrator"),
        ("finance", "Transaction workflows"),
        ("retail", "Product catalogue structure"),
    ],
)
def test_industry_prompt_templates_cover_all_four_industries(industry, expected_snippet):
    template = get_industry_template(industry)
    assert template["id"] == industry
    prompt = build_analysis_user_prompt("Build a web portal for our team.", industry=industry)
    assert f"Selected Industry Context: {template['label']} ({industry})" in prompt
    assert expected_snippet in prompt
    assert "<<<CLIENT_REQUEST_START>>>" in prompt


def test_normalize_industry_handles_defaults_case_and_invalid_values():
    assert normalize_industry(None) == DEFAULT_INDUSTRY
    assert SUPPORTED_INDUSTRIES == ("healthcare", "education", "finance", "retail")
    assert normalize_industry("  Healthcare ") == "healthcare"
    assert normalize_industry("FINANCE") == "finance"

    for invalid in ("", "   ", "gaming", 123):
        with pytest.raises(ValueError, match="Unsupported industry"):
            normalize_industry(invalid)


@pytest.mark.asyncio
async def test_analysis_service_passes_selected_industry_to_prompt_and_response():
    original = "We need a patient portal and appointment booking web app."
    ai_json = """{
      "confirmedRequirements": [
        {
          "id": "c1",
          "title": "Patient portal and booking",
          "explanation": "Explicitly requested by clinic.",
          "evidenceQuote": "patient portal and appointment booking web app"
        }
      ],
      "unclearRequirements": [],
      "missingDecisions": [],
      "projectBrief": {
        "title": "Clinic Patient Portal",
        "summary": "Build a patient portal and appointment booking web app.",
        "confirmedScope": ["Patient portal and appointment booking"],
        "pendingClarifications": [],
        "assumptionsAndRisks": []
      },
      "deliverables": [],
      "clientQuestions": []
    }"""

    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        return_value=_mock_openai_response(ai_json)
    )

    service = AnalysisService(AIAnalysisClient(_make_settings(), client=mock_sdk))
    result = await service.analyze_request(original, industry="healthcare")

    assert result.industry == "healthcare"
    assert result.confirmedRequirements[0].evidenceVerified is True
    sent_messages = mock_sdk.chat.completions.create.call_args.kwargs["messages"]
    assert "Selected Industry Context: Healthcare (healthcare)" in sent_messages[1]["content"]


@pytest.mark.parametrize(
    ("industry", "conflict_snippet"),
    [
        ("healthcare", "anonymous/no-login access"),
        ("education", "open/public access"),
        ("finance", "frictionless/no-verification transfers"),
        ("retail", "guest-only/no-account checkout"),
    ],
)
def test_industry_prompts_include_conflict_detection_guidance(industry, conflict_snippet):
    prompt = build_analysis_user_prompt("Build a web portal.", industry=industry)
    assert "Industry Conflict Detection Focus:" in prompt
    assert conflict_snippet in prompt


@pytest.mark.asyncio
async def test_analysis_service_detects_conflicts_across_severities_and_validates_quotes():
    original = (
        "We need instant anonymous transfers and detailed audit reports for small businesses, "
        "plus a quick rollout next week."
    )
    ai_json = """{
      "confirmedRequirements": [],
      "unclearRequirements": [],
      "missingDecisions": [],
      "conflicts": [
        {
          "requirement_a": "Instant anonymous transfers",
          "requirement_b": "Detailed audit reports",
          "explanation": "Anonymous transfers conflict with auditability.",
          "severity": "high",
          "clarification_question": "Should transfers require verified identities?",
          "evidence_quote_a": "instant anonymous transfers",
          "evidence_quote_b": "detailed audit reports"
        },
        {
          "requirement_a": "Audit reporting scope",
          "requirement_b": "Quick rollout next week",
          "explanation": "Full audit reporting may exceed a 1-week timeline.",
          "severity": "medium",
          "clarification_question": "Can reporting be phased after launch?",
          "evidence_quote_a": "detailed audit reports",
          "evidence_quote_b": "quick rollout next week"
        },
        {
          "requirement_a": "Small business focus",
          "requirement_b": "Enterprise-style reporting wording",
          "explanation": "Minor UX complexity trade-off.",
          "severity": "low",
          "clarification_question": "What level of report detail do small businesses need?",
          "evidence_quote_a": "for small businesses",
          "evidence_quote_b": "fabricated phrase"
        }
      ],
      "projectBrief": {
        "title": "Business Wallet Brief",
        "summary": "Wallet platform with conflicting scope and timeline expectations.",
        "confirmedScope": [],
        "pendingClarifications": [],
        "assumptionsAndRisks": []
      },
      "deliverables": [],
      "clientQuestions": []
    }"""

    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        return_value=_mock_openai_response(ai_json)
    )

    service = AnalysisService(AIAnalysisClient(_make_settings(), client=mock_sdk))
    result = await service.analyze_request(original, industry="finance")

    assert [c.severity for c in result.conflicts] == ["high", "medium", "low"]
    assert result.conflicts[0].evidence_quote_a_verified is True
    assert result.conflicts[0].evidence_quote_b_verified is True
    assert result.conflicts[2].evidence_quote_b is None
    assert result.conflicts[2].evidence_quote_b_verified is False
    assert result.evidenceValidation.conflictsCount == 3
    assert result.evidenceValidation.conflictQuotesVerifiedCount == 5
    assert result.evidenceValidation.conflictQuotesClearedCount == 1


@pytest.mark.asyncio
async def test_analysis_service_returns_empty_conflicts_when_compatible_and_handles_malformed_conflicts():
    original = "We need a simple course portal where teachers can upload PDF lessons."
    ai_json = """{
      "confirmedRequirements": [],
      "unclearRequirements": [],
      "missingDecisions": [],
      "conflicts": null,
      "projectBrief": {
        "title": "Course Portal",
        "summary": "Simple course portal.",
        "confirmedScope": [],
        "pendingClarifications": [],
        "assumptionsAndRisks": []
      },
      "deliverables": [],
      "clientQuestions": []
    }"""

    mock_sdk = MagicMock()
    mock_sdk.chat.completions.create = AsyncMock(
        return_value=_mock_openai_response(ai_json)
    )
    service = AnalysisService(AIAnalysisClient(_make_settings(), client=mock_sdk))
    result = await service.analyze_request(original, industry="education")
    assert result.conflicts == []
    assert result.evidenceValidation.conflictsCount == 0

    malformed_conflicts_json = """{
      "confirmedRequirements": [],
      "unclearRequirements": [],
      "missingDecisions": [],
      "conflicts": [
        "bad-non-dict-entry",
        {"requirement_a": "Missing B", "requirement_b": ""},
        {
          "requirement_a": "Public portal",
          "requirement_b": "Private student grades",
          "explanation": "",
          "severity": "extreme",
          "clarification_question": ""
        }
      ],
      "projectBrief": {
        "title": "Course Portal",
        "summary": "Simple course portal.",
        "confirmedScope": [],
        "pendingClarifications": [],
        "assumptionsAndRisks": []
      },
      "deliverables": [],
      "clientQuestions": []
    }"""

    mock_sdk.chat.completions.create = AsyncMock(
        return_value=_mock_openai_response(malformed_conflicts_json)
    )
    malformed_result = await service.analyze_request(original, industry="education")
    assert len(malformed_result.conflicts) == 1
    assert malformed_result.conflicts[0].severity == "medium"
    assert malformed_result.conflicts[0].explanation
    assert malformed_result.conflicts[0].clarification_question


