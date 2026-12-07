import asyncio
import json
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from main import app
from routes.analyze import get_analysis_service
from schemas.analysis import (
    AnalysisResponse,
    ClientQuestionItem,
    DeliverableItem,
    MissingDecisionItem,
    ProjectBrief,
    RequirementItem,
)
from services.analysis_service import AnalysisOutputError, AnalysisService
from services.errors import AIServiceUnavailable

REQUEST_TEXT = "Build a website for a local bakery."


def make_response(request_text: str = REQUEST_TEXT) -> AnalysisResponse:
    return AnalysisResponse(
        analysisId="brief_test",
        analyzedAt=datetime.now(timezone.utc),
        originalRequest=request_text,
        confirmedRequirements=[
            RequirementItem(
                id="conf-1",
                title="Bakery website",
                explanation="The request asks for a website for the bakery.",
                evidenceQuote="website for a local bakery",
            )
        ],
        unclearRequirements=[],
        missingDecisions=[
            MissingDecisionItem(
                id="miss-1",
                title="Website content",
                explanation="Pages and content have not been specified.",
                impact="Affects page structure and content preparation.",
                evidenceQuote=None,
            )
        ],
        projectBrief=ProjectBrief(
            title="Bakery Website Brief",
            summary="Create a website for a local bakery; content and page scope need confirmation.",
            confirmedScope=["A website for a local bakery"],
            pendingClarifications=["Pages and website content"],
            assumptionsAndRisks=[],
        ),
        deliverables=[
            DeliverableItem(
                id="del-1",
                title="Confirm website content",
                description="Agree on the required pages and content.",
                category="Planning",
            )
        ],
        clientQuestions=[
            ClientQuestionItem(
                id="q-1",
                group="Scope",
                question="Which pages should the website include?",
            )
        ],
    )


class FakeAnalysisService:
    async def analyze(self, request_text: str) -> AnalysisResponse:
        return make_response(request_text)


@pytest.fixture
def client():
    app.dependency_overrides[get_analysis_service] = lambda: FakeAnalysisService()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_analyze_returns_frontend_contract(client):
    response = client.post("/api/analyze", json={"requestText": REQUEST_TEXT})

    assert response.status_code == 200
    data = response.json()
    assert data["originalRequest"] == REQUEST_TEXT
    assert data["projectBrief"]["title"] == "Bakery Website Brief"
    assert data["projectBrief"]["summary"]
    assert data["confirmedRequirements"][0]["evidenceQuote"] in REQUEST_TEXT
    assert data["deliverables"][0]["completed"] is False
    assert data["clientQuestions"][0]["group"] == "Scope"
    assert set(data) == {
        "analysisId",
        "analyzedAt",
        "originalRequest",
        "confirmedRequirements",
        "unclearRequirements",
        "missingDecisions",
        "projectBrief",
        "deliverables",
        "clientQuestions",
    }
    assert set(data["projectBrief"]) == {
        "title",
        "summary",
        "confirmedScope",
        "pendingClarifications",
        "assumptionsAndRisks",
    }


@pytest.mark.parametrize(
    ("body", "message"),
    [
        ({}, "at least 10 characters"),
        ({"requestText": "   "}, "at least 10 characters"),
        ({"requestText": "short"}, "at least 10 characters"),
        ({"requestText": "x" * 10_001}, "10,000 characters"),
    ],
)
def test_invalid_requests_use_structured_error(client, body, message):
    response = client.post("/api/analyze", json=body)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_INPUT"
    assert message in response.json()["error"]["message"]


def test_project_request_alias_is_supported_without_changing_response(client):
    response = client.post("/api/analyze", json={"project_request": REQUEST_TEXT})

    assert response.status_code == 200
    assert response.json()["originalRequest"] == REQUEST_TEXT


def test_malformed_json_is_a_structured_error(client):
    response = client.post(
        "/api/analyze",
        content="{",
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_INPUT"
    assert response.json()["error"]["message"] == "Request body must be valid JSON."


def test_openai_compatible_cors_preflight(client):
    response = client.options(
        "/api/analyze",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "POST" in response.headers["access-control-allow-methods"]


def test_swagger_documentation_is_available(client):
    response = client.get("/docs")

    assert response.status_code == 200
    assert "swagger-ui" in response.text.lower()


def test_invalid_model_json_returns_contract_error(client):
    class FailedAnalysisService:
        async def analyze(self, _request_text: str):
            raise AnalysisOutputError("Invalid generated JSON.")

    app.dependency_overrides[get_analysis_service] = lambda: FailedAnalysisService()
    response = client.post("/api/analyze", json={"requestText": REQUEST_TEXT})

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "UNPROCESSABLE_REQUEST"


def test_ai_provider_failure_returns_service_unavailable(client):
    class FailedAnalysisService:
        async def analyze(self, _request_text: str):
            raise AIServiceUnavailable("Provider is unavailable.")

    app.dependency_overrides[get_analysis_service] = lambda: FailedAnalysisService()
    response = client.post("/api/analyze", json={"requestText": REQUEST_TEXT})

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "ANALYSIS_FAILED"


def test_missing_api_key_returns_service_unavailable(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    with TestClient(app) as test_client:
        response = test_client.post(
            "/api/analyze",
            json={"requestText": REQUEST_TEXT},
        )

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "ANALYSIS_FAILED"


@pytest.mark.parametrize("model_content", ["not JSON", "{}"])
def test_ai_service_rejects_invalid_generated_json(monkeypatch, model_content):
    import services.ai_service as ai_module

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "choices": [{"message": {"content": model_content}}],
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 60.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return False

        async def post(self, *_args, **_kwargs):
            return FakeResponse()

    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    monkeypatch.setattr(ai_module.httpx, "AsyncClient", FakeAsyncClient)

    with pytest.raises(AnalysisOutputError):
        asyncio.run(ai_module.generate_analysis(REQUEST_TEXT))


@pytest.mark.parametrize(
    "evidence",
    ["website for a LOCAL bakery", "website for another bakery", None],
)
def test_analysis_service_rejects_unverifiable_confirmed_evidence(
    monkeypatch, evidence
):
    from schemas.analysis import AnalysisContent, ProjectBrief, RequirementDraft
    import services.analysis_service as analysis_module

    content = AnalysisContent(
        confirmedRequirements=[
            RequirementDraft(
                title="Bakery website",
                explanation="The request specifies a website.",
                evidenceQuote=evidence,
                impact=None,
            )
        ],
        unclearRequirements=[],
        missingDecisions=[],
        projectBrief=ProjectBrief(
            title="Bakery Website",
            summary="A website for a local bakery.",
            confirmedScope=["A bakery website"],
            pendingClarifications=[],
            assumptionsAndRisks=[],
        ),
        deliverables=[],
        clientQuestions=[],
    )

    async def fake_generate_analysis(_request_text):
        return content

    monkeypatch.setattr(analysis_module, "generate_analysis", fake_generate_analysis)

    with pytest.raises(AnalysisOutputError):
        asyncio.run(AnalysisService().analyze(REQUEST_TEXT))


def test_analysis_service_rejects_duplicate_questions(monkeypatch):
    from schemas.analysis import AnalysisContent, ClientQuestionDraft, ProjectBrief
    import services.analysis_service as analysis_module

    content = AnalysisContent(
        confirmedRequirements=[],
        unclearRequirements=[],
        missingDecisions=[],
        projectBrief=ProjectBrief(
            title="Brief",
            summary="Needs more detail.",
            confirmedScope=[],
            pendingClarifications=[],
            assumptionsAndRisks=[],
        ),
        deliverables=[],
        clientQuestions=[
            ClientQuestionDraft(group="Scope", question="Which pages are needed?"),
            ClientQuestionDraft(group="Scope", question=" WHICH   PAGES ARE NEEDED? "),
        ],
    )

    async def fake_generate_analysis(_request_text):
        return content

    monkeypatch.setattr(analysis_module, "generate_analysis", fake_generate_analysis)

    with pytest.raises(AnalysisOutputError):
        asyncio.run(AnalysisService().analyze(REQUEST_TEXT))
