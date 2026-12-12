"""Server-side programmatic evidence validation for AI analysis output."""

from typing import Optional

from backend.models.schemas import (
    ConfirmedRequirement,
    ConflictItem,
    EvidenceValidationSummary,
    MissingDecision,
    RawAIAnalysisOutput,
    UnclearRequirement,
    normalize_severity,
)


def normalize_line_endings(text: str) -> str:
    """Normalize CRLF line endings to LF for consistent substring matching."""
    return text.replace("\r\n", "\n")


def verify_evidence_quote(
    evidence_quote: Optional[str],
    original_request: str,
) -> tuple[bool, Optional[str]]:
    """Verify that evidence_quote appears verbatim in original_request.

    Returns (is_verified, exact_quote_or_none).
    Never paraphrases or performs fuzzy matching.
    """
    if not isinstance(evidence_quote, str) or not evidence_quote.strip():
        return False, None

    if not isinstance(original_request, str) or not original_request:
        return False, None

    norm_original = normalize_line_endings(original_request)
    norm_quote = normalize_line_endings(evidence_quote)

    if norm_quote in norm_original:
        return True, evidence_quote

    stripped_quote = evidence_quote.strip()
    norm_stripped = normalize_line_endings(stripped_quote)
    if norm_stripped and norm_stripped in norm_original:
        return True, stripped_quote

    return False, None


def validate_and_sanitize_requirements(
    raw_output: RawAIAnalysisOutput,
    original_request: str,
) -> tuple[
    list[ConfirmedRequirement],
    list[UnclearRequirement],
    list[MissingDecision],
    EvidenceValidationSummary,
]:
    """Validate all AI requirement classifications against original_request.

    - Confirmed items without an exact verbatim substring quote in original_request
      are rejected as confirmed and moved to unclearRequirements with evidenceQuote=None.
    - Unclear items retain evidenceQuote only if it is an exact verbatim substring;
      otherwise their evidenceQuote is cleared to None.
    - Missing decisions are always forced to evidenceQuote=None.
    """
    confirmed_items: list[ConfirmedRequirement] = []
    unclear_items: list[UnclearRequirement] = []
    missing_items: list[MissingDecision] = []

    rejected_confirmed_count = 0
    unclear_verified_count = 0
    unclear_cleared_count = 0
    missing_cleared_count = 0

    for candidate in raw_output.confirmedRequirements:
        is_verified, exact_quote = verify_evidence_quote(
            candidate.evidenceQuote,
            original_request,
        )
        if is_verified and exact_quote is not None:
            confirmed_items.append(
                ConfirmedRequirement(
                    id=f"conf-{len(confirmed_items) + 1}",
                    title=candidate.title,
                    explanation=candidate.explanation
                    or "Explicitly stated in the original client request.",
                    evidenceQuote=exact_quote,
                    evidenceVerified=True,
                )
            )
        else:
            rejected_confirmed_count += 1
            base_explanation = (
                candidate.explanation.strip()
                if candidate.explanation
                else "Potential requirement inferred from the request."
            )
            unclear_items.append(
                UnclearRequirement(
                    id=f"unc-{len(unclear_items) + 1}",
                    title=candidate.title,
                    explanation=(
                        f"{base_explanation} "
                        "(Flagged for clarification: no verbatim quote in the original "
                        "request directly confirms this requirement.)"
                    ),
                    evidenceQuote=None,
                    evidenceVerified=False,
                )
            )

    for candidate in raw_output.unclearRequirements:
        has_raw_quote = (
            isinstance(candidate.evidenceQuote, str)
            and bool(candidate.evidenceQuote.strip())
        )
        is_verified, exact_quote = verify_evidence_quote(
            candidate.evidenceQuote,
            original_request,
        )
        if is_verified and exact_quote is not None:
            unclear_verified_count += 1
            unclear_items.append(
                UnclearRequirement(
                    id=f"unc-{len(unclear_items) + 1}",
                    title=candidate.title,
                    explanation=candidate.explanation
                    or "Requires further clarification with the client.",
                    evidenceQuote=exact_quote,
                    evidenceVerified=True,
                )
            )
        else:
            if has_raw_quote:
                unclear_cleared_count += 1
            unclear_items.append(
                UnclearRequirement(
                    id=f"unc-{len(unclear_items) + 1}",
                    title=candidate.title,
                    explanation=candidate.explanation
                    or "Requires further clarification with the client.",
                    evidenceQuote=None,
                    evidenceVerified=False,
                )
            )

    for candidate in raw_output.missingDecisions:
        if (
            isinstance(candidate.evidenceQuote, str)
            and bool(candidate.evidenceQuote.strip())
        ):
            missing_cleared_count += 1
        impact = candidate.impact.strip() if isinstance(candidate.impact, str) and candidate.impact.strip() else None
        missing_items.append(
            MissingDecision(
                id=f"miss-{len(missing_items) + 1}",
                title=candidate.title,
                explanation=candidate.explanation
                or "Client input is needed before implementation.",
                impact=impact,
                evidenceQuote=None,
                evidenceVerified=False,
            )
        )

    summary = EvidenceValidationSummary(
        totalConfirmedCandidates=len(raw_output.confirmedRequirements),
        verifiedConfirmedCount=len(confirmed_items),
        rejectedConfirmedCount=rejected_confirmed_count,
        unclearQuotesVerifiedCount=unclear_verified_count,
        unclearQuotesClearedCount=unclear_cleared_count,
        missingEvidenceClearedCount=missing_cleared_count,
        allConfirmedVerified=rejected_confirmed_count == 0,
    )

    return confirmed_items, unclear_items, missing_items, summary


def validate_and_sanitize_conflicts(
    raw_output: RawAIAnalysisOutput,
    original_request: str,
) -> tuple[list[ConflictItem], int, int]:
    """Validate conflict candidates and verify evidence quotes against original_request.

    Incomplete conflict candidates (missing either side) are safely skipped.
    Evidence quotes are retained only when found verbatim in original_request.
    """
    validated_conflicts: list[ConflictItem] = []
    quotes_verified_count = 0
    quotes_cleared_count = 0

    for candidate in raw_output.conflicts:
        req_a = candidate.requirement_a.strip()
        req_b = candidate.requirement_b.strip()
        if not req_a or not req_b:
            continue

        explanation = (
            candidate.explanation.strip()
            or "These two requirements may be incompatible without further scope clarification."
        )
        clarification_question = (
            candidate.clarification_question.strip()
            or f'How should the team prioritize between "{req_a}" and "{req_b}"?'
        )
        severity = normalize_severity(candidate.severity)

        has_raw_a = (
            isinstance(candidate.evidence_quote_a, str)
            and bool(candidate.evidence_quote_a.strip())
        )
        verified_a, exact_a = verify_evidence_quote(
            candidate.evidence_quote_a,
            original_request,
        )
        if verified_a and exact_a is not None:
            quotes_verified_count += 1
        elif has_raw_a:
            quotes_cleared_count += 1

        has_raw_b = (
            isinstance(candidate.evidence_quote_b, str)
            and bool(candidate.evidence_quote_b.strip())
        )
        verified_b, exact_b = verify_evidence_quote(
            candidate.evidence_quote_b,
            original_request,
        )
        if verified_b and exact_b is not None:
            quotes_verified_count += 1
        elif has_raw_b:
            quotes_cleared_count += 1

        validated_conflicts.append(
            ConflictItem(
                id=f"conflict-{len(validated_conflicts) + 1}",
                requirement_a=req_a,
                requirement_b=req_b,
                explanation=explanation,
                severity=severity,
                clarification_question=clarification_question,
                evidence_quote_a=exact_a,
                evidence_quote_a_verified=verified_a and exact_a is not None,
                evidence_quote_b=exact_b,
                evidence_quote_b_verified=verified_b and exact_b is not None,
            )
        )

    return validated_conflicts, quotes_verified_count, quotes_cleared_count
