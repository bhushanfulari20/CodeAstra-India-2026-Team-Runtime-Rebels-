"""Unit tests for server-side programmatic evidence validation."""

from backend.models.schemas import (
    ProjectBrief,
    RawAIAnalysisOutput,
    RawConflictCandidate,
    RawMissingDecisionCandidate,
    RawRequirementCandidate,
)
from backend.utils.evidence_validator import (
    validate_and_sanitize_conflicts,
    validate_and_sanitize_requirements,
    verify_evidence_quote,
)


def _sample_brief() -> ProjectBrief:
    return ProjectBrief(
        title="E-Commerce Storefront",
        summary="Build an online storefront.",
        confirmedScope=["E-commerce storefront"],
        pendingClarifications=["Visual style"],
        assumptionsAndRisks=["Timeline depends on payment scope."],
    )


def test_verify_evidence_quote_exact_substring():
    original = "I need an e-commerce website where customers can buy products."
    verified, quote = verify_evidence_quote("where customers can buy products", original)
    assert verified is True
    assert quote == "where customers can buy products"


def test_verify_evidence_quote_rejects_paraphrase_and_case_mismatch():
    original = "I need an e-commerce website where customers can buy products."
    verified_para, quote_para = verify_evidence_quote(
        "users can purchase items", original
    )
    assert verified_para is False
    assert quote_para is None

    verified_case, quote_case = verify_evidence_quote(
        "Where Customers Can Buy Products", original
    )
    assert verified_case is False
    assert quote_case is None


def test_verify_evidence_quote_rejects_empty_or_none():
    original = "I need an e-commerce website."
    assert verify_evidence_quote(None, original) == (False, None)
    assert verify_evidence_quote("", original) == (False, None)
    assert verify_evidence_quote("   ", original) == (False, None)


def test_verify_evidence_quote_handles_crlf_normalization():
    original = "Line one.\r\nLine two with exact phrase."
    verified, quote = verify_evidence_quote(
        "Line one.\nLine two with exact phrase.", original
    )
    assert verified is True
    assert quote is not None


def test_validate_and_sanitize_demotes_unverified_confirmed_and_clears_missing():
    original = (
        "I want an e-commerce website where customers can browse products, "
        "add items to cart and make payments. The website should be modern and mobile-friendly."
    )
    raw = RawAIAnalysisOutput(
        confirmedRequirements=[
            RawRequirementCandidate(
                id="conf-1",
                title="E-commerce storefront",
                explanation="Client explicitly asks for an e-commerce website.",
                evidenceQuote="I want an e-commerce website",
            ),
            RawRequirementCandidate(
                id="conf-2",
                title="Admin analytics dashboard",
                explanation="Assumed admin dashboard.",
                evidenceQuote="admin analytics dashboard with charts",
            ),
            RawRequirementCandidate(
                id="conf-3",
                title="User login system",
                explanation="Assumed login without quote.",
                evidenceQuote=None,
            ),
        ],
        unclearRequirements=[
            RawRequirementCandidate(
                id="unc-1",
                title="Modern look",
                explanation="Subjective term.",
                evidenceQuote="modern and mobile-friendly",
            ),
            RawRequirementCandidate(
                id="unc-2",
                title="Fast performance",
                explanation="Not in text.",
                evidenceQuote="blazingly fast load times",
            ),
        ],
        missingDecisions=[
            RawMissingDecisionCandidate(
                id="miss-1",
                title="Payment gateway",
                explanation="No provider mentioned.",
                impact="High",
                evidenceQuote="make payments",
            ),
        ],
        projectBrief=_sample_brief(),
        deliverables=[],
        clientQuestions=[],
    )

    confirmed, unclear, missing, summary = validate_and_sanitize_requirements(
        raw, original
    )

    assert len(confirmed) == 1
    assert confirmed[0].id == "conf-1"
    assert confirmed[0].evidenceQuote == "I want an e-commerce website"
    assert confirmed[0].evidenceVerified is True

    # Two rejected confirmed items were moved into unclear + two original unclear items = 4
    assert len(unclear) == 4
    assert unclear[0].title == "Admin analytics dashboard"
    assert unclear[0].evidenceQuote is None
    assert unclear[0].evidenceVerified is False
    assert "no verbatim quote" in unclear[0].explanation

    assert unclear[1].title == "User login system"
    assert unclear[1].evidenceQuote is None

    assert unclear[2].title == "Modern look"
    assert unclear[2].evidenceQuote == "modern and mobile-friendly"
    assert unclear[2].evidenceVerified is True

    assert unclear[3].title == "Fast performance"
    assert unclear[3].evidenceQuote is None
    assert unclear[3].evidenceVerified is False

    # Missing decision must never keep invented evidenceQuote
    assert len(missing) == 1
    assert missing[0].evidenceQuote is None
    assert missing[0].evidenceVerified is False

    assert summary.totalConfirmedCandidates == 3
    assert summary.verifiedConfirmedCount == 1
    assert summary.rejectedConfirmedCount == 2
    assert summary.unclearQuotesVerifiedCount == 1
    assert summary.unclearQuotesClearedCount == 1
    assert summary.missingEvidenceClearedCount == 1
    assert summary.allConfirmedVerified is False


def test_validate_and_sanitize_conflicts_verifies_quotes_and_normalizes_severity():
    original = (
        "We need a clinic portal without requiring patient logins, "
        "while letting patients view their medical records securely."
    )
    raw = RawAIAnalysisOutput(
        conflicts=[
            RawConflictCandidate(
                id="c1",
                requirement_a="No patient login required",
                requirement_b="Secure medical records access",
                explanation="Unauthenticated access conflicts with protecting medical records.",
                severity="HIGH",
                clarification_question="Should medical records require patient login?",
                evidence_quote_a="without requiring patient logins",
                evidence_quote_b="invented non-verbatim quote",
            ),
            RawConflictCandidate(
                id="c2",
                requirement_a="Only one side provided",
                requirement_b="",
                explanation="Incomplete conflict should be dropped.",
                severity="low",
                clarification_question="Ignored?",
            ),
        ],
        projectBrief=_sample_brief(),
    )

    conflicts, verified_count, cleared_count = validate_and_sanitize_conflicts(
        raw, original
    )

    assert len(conflicts) == 1
    assert conflicts[0].id == "conflict-1"
    assert conflicts[0].severity == "high"
    assert conflicts[0].evidence_quote_a == "without requiring patient logins"
    assert conflicts[0].evidence_quote_a_verified is True
    assert conflicts[0].evidence_quote_b is None
    assert conflicts[0].evidence_quote_b_verified is False
    assert verified_count == 1
    assert cleared_count == 1
