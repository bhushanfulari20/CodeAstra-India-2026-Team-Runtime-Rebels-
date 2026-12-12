"""Integration and persistence tests for collaborative brief review & approval."""

from fastapi.testclient import TestClient

from backend.config import Settings
from backend.main import create_app


def _test_settings(db_path: str) -> Settings:
    return Settings(
        app_name="BriefReady API",
        app_version="1.0.0",
        environment="test",
        log_level="WARNING",
        ai_provider="openai",
        openai_api_key="sk-test-secret",
        openai_base_url=None,
        openai_model="gpt-4o-mini",
        ai_timeout_seconds=15.0,
        ai_temperature=0.1,
        ai_max_tokens=2000,
        cors_origins=["http://localhost:5173"],
        min_request_length=10,
        max_request_length=10000,
        max_body_bytes=65536,
        rate_limit_enabled=False,
        rate_limit_requests=20,
        rate_limit_window_seconds=60,
        database_path=db_path,
    )


def _sample_brief_payload(**overrides) -> dict:
    payload = {
        "title": "Clinic Patient Portal Brief",
        "summary": "Build a secure patient portal and appointment booking web app.",
        "confirmedText": "- Patient portal\n- Appointment booking",
        "unclearText": "- Exact MFA policy",
        "missingText": "- HIPAA/DISHA audit retention rules",
        "originalRequest": "We need a patient portal and appointment booking web app for doctors and patients.",
        "industry": "healthcare",
        "ownerName": "Priya Sharma",
        "reviewStatus": "In Review",
        "deliverables": [
            {
                "id": "del-1",
                "title": "Clinical Workflow Sign-off",
                "description": "Confirm role permissions and booking rules.",
                "category": "Planning",
                "completed": False,
            }
        ],
        "clientQuestions": [
            {
                "id": "q-1",
                "group": "Patient Privacy",
                "question": "Which privacy compliance standards apply?",
            }
        ],
        "conflicts": [],
    }
    payload.update(overrides)
    return payload


def test_create_retrieve_and_token_validation_for_shared_brief(tmp_path):
    db_file = str(tmp_path / "briefs.db")
    app = create_app(settings=_test_settings(db_file))
    client = TestClient(app)

    create_res = client.post("/api/briefs", json=_sample_brief_payload())
    assert create_res.status_code == 201
    created = create_res.json()

    brief_id = created["brief"]["id"]
    token = created["shareToken"]
    assert token
    assert created["sharePath"] == f"/?briefId={brief_id}&token={token}"
    assert created["brief"]["reviewStatus"] == "In Review"
    assert created["brief"]["industry"] == "healthcare"
    assert created["brief"]["ownerName"] == "Priya Sharma"
    assert created["brief"]["currentRevisionNumber"] == 1
    assert len(created["brief"]["revisions"]) == 1

    # Retrieve via query parameter
    get_res = client.get(f"/api/briefs/{brief_id}", params={"token": token})
    assert get_res.status_code == 200
    assert get_res.json()["title"] == "Clinic Patient Portal Brief"

    # Retrieve via X-Share-Token header
    header_res = client.get(
        f"/api/briefs/{brief_id}",
        headers={"X-Share-Token": token},
    )
    assert header_res.status_code == 200

    # Missing token -> 401
    missing_res = client.get(f"/api/briefs/{brief_id}")
    assert missing_res.status_code == 401
    assert missing_res.json()["error"]["code"] == "SHARE_TOKEN_REQUIRED"

    # Invalid token -> 403
    wrong_res = client.get(f"/api/briefs/{brief_id}", params={"token": "wrong-token"})
    assert wrong_res.status_code == 403
    assert wrong_res.json()["error"]["code"] == "INVALID_SHARE_TOKEN"

    # Non-existent brief -> 404
    not_found = client.get("/api/briefs/brief_does_not_exist", params={"token": token})
    assert not_found.status_code == 404
    assert not_found.json()["error"]["code"] == "BRIEF_NOT_FOUND"


def test_comments_request_changes_approval_and_revisions_persist_across_restarts(tmp_path):
    db_file = str(tmp_path / "persistent_briefs.db")
    app_one = create_app(settings=_test_settings(db_file))
    client_one = TestClient(app_one)

    create_res = client_one.post(
        "/api/briefs",
        json=_sample_brief_payload(reviewStatus="Draft"),
    )
    assert create_res.status_code == 201
    created = create_res.json()
    brief_id = created["brief"]["id"]
    token = created["shareToken"]
    assert created["brief"]["reviewStatus"] == "Draft"

    # Add comment
    comment_res = client_one.post(
        f"/api/briefs/{brief_id}/comments",
        params={"token": token},
        json={
            "authorName": "Dr. Rao",
            "authorRole": "Client",
            "body": "Please include receptionist scheduling permissions.",
        },
    )
    assert comment_res.status_code == 201
    assert len(comment_res.json()["comments"]) == 1
    assert comment_res.json()["comments"][0]["commentType"] == "comment"

    # Request changes
    changes_res = client_one.post(
        f"/api/briefs/{brief_id}/request-changes",
        params={"token": token},
        json={
            "authorName": "Dr. Rao",
            "authorRole": "Client",
            "reason": "Clarify patient MFA onboarding before development.",
        },
    )
    assert changes_res.status_code == 200
    assert changes_res.json()["reviewStatus"] == "Changes Requested"
    assert len(changes_res.json()["comments"]) == 2

    # Save revision 2 (preserves revision 1)
    rev_res = client_one.post(
        f"/api/briefs/{brief_id}/revisions",
        params={"token": token},
        json={
            "authorName": "Priya Sharma",
            "changeSummary": "Added MFA onboarding clarification",
            "title": "Clinic Patient Portal Brief v2",
            "summary": "Updated summary with MFA onboarding scope.",
            "confirmedText": "- Patient portal\n- Appointment booking",
            "unclearText": "- Confirm SMS vs email MFA",
            "missingText": "- HIPAA/DISHA audit retention rules",
            "deliverables": [],
        },
    )
    assert rev_res.status_code == 201
    assert rev_res.json()["currentRevisionNumber"] == 2
    assert rev_res.json()["reviewStatus"] == "In Review"
    assert len(rev_res.json()["revisions"]) == 2

    # Approve final brief
    approve_res = client_one.post(
        f"/api/briefs/{brief_id}/approve",
        params={"token": token},
        json={
            "authorName": "Dr. Rao",
            "authorRole": "Client",
            "note": "Approved v2 for Sprint 1 kickoff.",
        },
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["reviewStatus"] == "Approved"
    assert approve_res.json()["approvedBy"] == "Dr. Rao"
    assert approve_res.json()["approvedAt"] is not None

    # Simulate full application restart with a fresh FastAPI app & SQLiteBriefStore
    app_two = create_app(settings=_test_settings(db_file))
    client_two = TestClient(app_two)

    reloaded = client_two.get(f"/api/briefs/{brief_id}", params={"token": token})
    assert reloaded.status_code == 200
    body = reloaded.json()
    assert body["title"] == "Clinic Patient Portal Brief v2"
    assert body["reviewStatus"] == "Approved"
    assert body["approvedBy"] == "Dr. Rao"
    assert body["currentRevisionNumber"] == 2
    assert len(body["comments"]) == 3

    revisions_res = client_two.get(
        f"/api/briefs/{brief_id}/revisions",
        params={"token": token},
    )
    assert revisions_res.status_code == 200
    revs = revisions_res.json()["revisions"]
    assert len(revs) == 2
    assert revs[0]["revisionNumber"] == 2
    assert revs[0]["title"] == "Clinic Patient Portal Brief v2"
    assert revs[1]["revisionNumber"] == 1
    assert revs[1]["title"] == "Clinic Patient Portal Brief"


def test_invalid_collaboration_payloads_return_400(tmp_path):
    db_file = str(tmp_path / "validation.db")
    app = create_app(settings=_test_settings(db_file))
    client = TestClient(app)

    bad_create = client.post(
        "/api/briefs",
        json={"title": "   ", "reviewStatus": "Approved"},
    )
    assert bad_create.status_code == 400
    assert bad_create.json()["error"]["code"] == "INVALID_INPUT"

    created = client.post("/api/briefs", json=_sample_brief_payload()).json()
    brief_id = created["brief"]["id"]
    token = created["shareToken"]

    bad_comment = client.post(
        f"/api/briefs/{brief_id}/comments",
        params={"token": token},
        json={"authorName": "", "body": "x"},
    )
    assert bad_comment.status_code == 400
    assert bad_comment.json()["error"]["code"] == "INVALID_INPUT"

    bad_changes = client.post(
        f"/api/briefs/{brief_id}/request-changes",
        params={"token": token},
        json={"authorName": "Alex", "reason": " "},
    )
    assert bad_changes.status_code == 400

    bad_approve = client.post(
        f"/api/briefs/{brief_id}/approve",
        params={"token": token},
        json={"authorName": "   "},
    )
    assert bad_approve.status_code == 400
