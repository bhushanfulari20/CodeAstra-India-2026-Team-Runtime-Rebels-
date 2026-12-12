"""API integration tests for BriefReady FastAPI endpoints."""

from unittest.mock import AsyncMock

from fastapi.testclient import TestClient
import pytest

from backend.config import Settings
from backend.main import create_app
from backend.models.schemas import (
    AnalysisResponse,
    ClientQuestion,
    ConfirmedRequirement,
    ConflictItem,
    Deliverable,
    EvidenceValidationSummary,
    MissingDecision,
    ProjectBrief,
    UnclearRequirement,
)
from backend.services.ai_service import (
    AIConfigurationError,
    AIInvalidResponseError,
    AIRateLimitError,
    AITimeoutError,
)


def _test_settings(**overrides) -> Settings:
    defaults = {
        "app_name": "BriefReady API",
        "app_version": "1.0.0",
        "environment": "test",
        "log_level": "WARNING",
        "ai_provider": "openai",
        "openai_api_key": "sk-super-secret-value-never-expose",
        "openai_base_url": None,
        "openai_model": "gpt-4o-mini",
        "ai_timeout_seconds": 15.0,
        "ai_temperature": 0.1,
        "ai_max_tokens": 2000,
        "cors_origins": ["http://localhost:5173", "http://127.0.0.1:5173"],
        "min_request_length": 10,
        "max_request_length": 10000,
        "max_body_bytes": 65536,
        "rate_limit_enabled": False,
        "rate_limit_requests": 20,
        "rate_limit_window_seconds": 60,
        "database_path": ":memory:",
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _sample_response(original_request: str, industry: str = "retail") -> AnalysisResponse:
    return AnalysisResponse(
        analysisId="brief_20261207_abc123",
        analyzedAt="2026-12-07T09:30:00Z",
        industry=industry,
        originalRequest=original_request,
        confirmedRequirements=[
            ConfirmedRequirement(
                id="conf-1",
                title="E-commerce website",
                explanation="Explicitly requested.",
                evidenceQuote="e-commerce website",
                evidenceVerified=True,
            )
        ],
        unclearRequirements=[
            UnclearRequirement(
                id="unc-1",
                title="Modern design",
                explanation="Subjective term.",
                evidenceQuote="modern",
                evidenceVerified=True,
            )
        ],
        missingDecisions=[
            MissingDecision(
                id="miss-1",
                title="Payment provider",
                explanation="Not specified.",
                impact="High — affects checkout.",
                evidenceQuote=None,
                evidenceVerified=False,
            )
        ],
        projectBrief=ProjectBrief(
            title="E-Commerce Project Brief",
            summary="Build an online store.",
            confirmedScope=["E-commerce website"],
            pendingClarifications=["Design style"],
            assumptionsAndRisks=["Payment gateway pending."],
        ),
        deliverables=[
            Deliverable(
                id="del-1",
                title="Discovery Sign-off",
                description="Confirm missing choices.",
                category="Planning",
                completed=False,
            )
        ],
        clientQuestions=[
            ClientQuestion(
                id="q-1",
                group="Payments",
                question="Which payment gateway should be used?",
            )
        ],
        evidenceValidation=EvidenceValidationSummary(
            totalConfirmedCandidates=1,
            verifiedConfirmedCount=1,
            rejectedConfirmedCount=0,
            unclearQuotesVerifiedCount=1,
            unclearQuotesClearedCount=0,
            missingEvidenceClearedCount=0,
            allConfirmedVerified=True,
        ),
    )


def test_health_endpoint_does_not_expose_secrets():
    app = create_app(settings=_test_settings())
    client = TestClient(app)

    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["aiConfigured"] is True
    assert body["aiProvider"] == "openai"
    assert body["model"] == "gpt-4o-mini"
    assert "sk-super-secret" not in response.text
    assert "openai_api_key" not in response.text.lower()


def test_analyze_valid_request_returns_contract_response():
    mock_service = AsyncMock()
    req_text = "I want an e-commerce website that looks modern."
    mock_service.analyze_request.return_value = _sample_response(req_text)

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": req_text},
        headers={"Origin": "http://localhost:5173"},
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
    data = response.json()
    assert data["originalRequest"] == req_text
    assert data["confirmedRequirements"][0]["evidenceQuote"] == "e-commerce website"
    assert data["missingDecisions"][0]["evidenceQuote"] is None
    assert data["evidenceValidation"]["allConfirmedVerified"] is True


def test_analyze_empty_request_returns_400():
    app = create_app(settings=_test_settings())
    client = TestClient(app)

    for payload in [{}, {"requestText": ""}, {"requestText": "    "}]:
        response = client.post("/api/analyze", json=payload)
        assert response.status_code == 400
        body = response.json()
        assert body["error"]["code"] == "INVALID_INPUT"
        assert body["error"]["message"]


def test_analyze_short_request_returns_400():
    app = create_app(settings=_test_settings())
    client = TestClient(app)

    response = client.post("/api/analyze", json={"requestText": "Too short"})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "INVALID_INPUT"
    assert "10 characters" in body["error"]["message"]


def test_analyze_excessively_long_request_returns_400():
    app = create_app(settings=_test_settings())
    client = TestClient(app)

    long_text = "a" * 10001
    response = client.post("/api/analyze", json={"requestText": long_text})
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "INVALID_INPUT"
    assert "10,000" in body["error"]["message"]


def test_analyze_missing_api_key_returns_503():
    app = create_app(settings=_test_settings(openai_api_key=None))
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": "I need an e-commerce website for my retail shop."},
    )
    assert response.status_code == 503
    body = response.json()
    assert body["error"]["code"] == "AI_NOT_CONFIGURED"


def test_analyze_provider_timeout_returns_504():
    mock_service = AsyncMock()
    mock_service.analyze_request.side_effect = AITimeoutError()

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": "I need an e-commerce website for my retail shop."},
    )
    assert response.status_code == 504
    assert response.json()["error"]["code"] == "AI_TIMEOUT"


def test_analyze_invalid_ai_response_returns_502():
    mock_service = AsyncMock()
    mock_service.analyze_request.side_effect = AIInvalidResponseError()

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": "I need an e-commerce website for my retail shop."},
    )
    assert response.status_code == 502
    assert response.json()["error"]["code"] == "INVALID_AI_RESPONSE"


def test_analyze_provider_rate_limit_returns_429():
    mock_service = AsyncMock()
    mock_service.analyze_request.side_effect = AIRateLimitError()

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": "I need an e-commerce website for my retail shop."},
    )
    assert response.status_code == 429
    assert response.json()["error"]["code"] == "PROVIDER_RATE_LIMITED"


def test_analyze_unexpected_exception_returns_safe_500():
    mock_service = AsyncMock()
    mock_service.analyze_request.side_effect = RuntimeError(
        "Internal trace with secret sk-super-secret"
    )

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app, raise_server_exceptions=False)

    response = client.post(
        "/api/analyze",
        json={"requestText": "I need an e-commerce website for my retail shop."},
    )
    assert response.status_code == 500
    body = response.json()
    assert body["error"]["code"] == "ANALYSIS_FAILED"
    assert "sk-super-secret" not in response.text
    assert "Traceback" not in response.text


def test_rate_limiter_blocks_excess_requests():
    mock_service = AsyncMock()
    req_text = "I want an e-commerce website that looks modern."
    mock_service.analyze_request.return_value = _sample_response(req_text)

    app = create_app(
        settings=_test_settings(
            rate_limit_enabled=True,
            rate_limit_requests=2,
            rate_limit_window_seconds=60,
        ),
        analysis_service=mock_service,
    )
    client = TestClient(app)

    assert client.post("/api/analyze", json={"requestText": req_text}).status_code == 200
    assert client.post("/api/analyze", json={"requestText": req_text}).status_code == 200
    blocked = client.post("/api/analyze", json={"requestText": req_text})
    assert blocked.status_code == 429
    assert blocked.json()["error"]["code"] == "RATE_LIMITED"
    assert blocked.headers.get("retry-after") is not None


def test_payload_size_limit_returns_413():
    app = create_app(settings=_test_settings(max_body_bytes=200))
    client = TestClient(app)

    oversized = {"requestText": "x" * 500}
    response = client.post("/api/analyze", json=oversized)
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "PAYLOAD_TOO_LARGE"


@pytest.mark.parametrize("industry", ["healthcare", "education", "finance", "retail"])
def test_analyze_accepts_all_supported_industries(industry: str):
    mock_service = AsyncMock()
    req_text = "We need a secure web portal tailored to our organization workflows."
    mock_service.analyze_request.return_value = _sample_response(
        req_text, industry=industry
    )

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": req_text, "industry": industry.upper()},
    )
    assert response.status_code == 200
    assert response.json()["industry"] == industry
    mock_service.analyze_request.assert_awaited_once_with(req_text, industry=industry)


def test_analyze_defaults_missing_industry_to_retail():
    mock_service = AsyncMock()
    req_text = "We need a storefront website where customers can browse and pay."
    mock_service.analyze_request.return_value = _sample_response(req_text, industry="retail")

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post("/api/analyze", json={"requestText": req_text})
    assert response.status_code == 200
    assert response.json()["industry"] == "retail"
    mock_service.analyze_request.assert_awaited_once_with(req_text, industry="retail")


def test_analyze_invalid_industry_returns_400():
    app = create_app(settings=_test_settings())
    client = TestClient(app)

    for bad_industry in ("gaming", "", 123):
        response = client.post(
            "/api/analyze",
            json={
                "requestText": "We need a web application for our team.",
                "industry": bad_industry,
            },
        )
        assert response.status_code == 400
        body = response.json()
        assert body["error"]["code"] == "INVALID_INPUT"
        assert "Unsupported industry" in body["error"]["message"]


def test_analyze_returns_conflicts_in_contract_response():
    mock_service = AsyncMock()
    req_text = "We need patient records without logins."
    sample = _sample_response(req_text, industry="healthcare")
    sample.conflicts = [
        ConflictItem(
            id="conflict-1",
            requirement_a="No patient login",
            requirement_b="Protected medical records",
            explanation="Medical records require authentication.",
            severity="high",
            clarification_question="Should patient records require login?",
            evidence_quote_a="without logins",
            evidence_quote_a_verified=True,
            evidence_quote_b="patient records",
            evidence_quote_b_verified=True,
        )
    ]
    mock_service.analyze_request.return_value = sample

    app = create_app(settings=_test_settings(), analysis_service=mock_service)
    client = TestClient(app)

    response = client.post(
        "/api/analyze",
        json={"requestText": req_text, "industry": "healthcare"},
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["conflicts"]) == 1
    assert data["conflicts"][0]["severity"] == "high"
    assert data["conflicts"][0]["requirement_a"] == "No patient login"
    assert data["conflicts"][0]["evidence_quote_a_verified"] is True
