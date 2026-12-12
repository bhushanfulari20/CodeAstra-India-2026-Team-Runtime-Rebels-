"""End-to-end analysis pipeline coordinating AI extraction and evidence validation."""

from datetime import datetime, timezone
from uuid import uuid4

from backend.models.schemas import (
    DEFAULT_INDUSTRY,
    AnalysisResponse,
    ClientQuestion,
    Deliverable,
    ProjectBrief,
    RawAIAnalysisOutput,
    normalize_industry,
)
from backend.services.ai_service import AIAnalysisClient
from backend.utils.evidence_validator import (
    validate_and_sanitize_conflicts,
    validate_and_sanitize_requirements,
)


def _clean_string_list(items: list[str]) -> list[str]:
    return [item.strip() for item in items if isinstance(item, str) and item.strip()]


def build_analysis_response(
    raw_output: RawAIAnalysisOutput,
    original_request: str,
    industry: str = DEFAULT_INDUSTRY,
) -> AnalysisResponse:
    """Apply server-side evidence validation and normalize IDs/timestamps."""
    normalized_industry = normalize_industry(industry)
    confirmed, unclear, missing, validation_summary = validate_and_sanitize_requirements(
        raw_output,
        original_request,
    )
    conflicts, conflict_quotes_verified, conflict_quotes_cleared = (
        validate_and_sanitize_conflicts(raw_output, original_request)
    )
    validation_summary = validation_summary.model_copy(
        update={
            "conflictsCount": len(conflicts),
            "conflictQuotesVerifiedCount": conflict_quotes_verified,
            "conflictQuotesClearedCount": conflict_quotes_cleared,
        }
    )

    confirmed_scope = _clean_string_list(raw_output.projectBrief.confirmedScope)
    if not confirmed:
        confirmed_scope = []
    elif not confirmed_scope:
        confirmed_scope = [item.title for item in confirmed]

    pending_clarifications = _clean_string_list(
        raw_output.projectBrief.pendingClarifications
    )
    assumptions_and_risks = _clean_string_list(
        raw_output.projectBrief.assumptionsAndRisks
    )

    if validation_summary.rejectedConfirmedCount > 0:
        rejection_note = (
            f"{validation_summary.rejectedConfirmedCount} candidate requirement(s) lacked "
            "an exact verbatim quote in the client request and were moved to Unclear "
            "Requirements for confirmation."
        )
        if rejection_note not in assumptions_and_risks:
            assumptions_and_risks.append(rejection_note)

    project_brief = ProjectBrief(
        title=raw_output.projectBrief.title.strip() or "Project Brief",
        summary=raw_output.projectBrief.summary.strip()
        or "Structured project brief generated from the client request.",
        confirmedScope=confirmed_scope,
        pendingClarifications=pending_clarifications,
        assumptionsAndRisks=assumptions_and_risks,
    )

    deliverables = [
        Deliverable(
            id=f"del-{index}",
            title=item.title.strip(),
            description=item.description.strip(),
            category=item.category.strip() or "General",
            completed=False,
        )
        for index, item in enumerate(raw_output.deliverables, start=1)
        if item.title.strip()
    ]

    client_questions = [
        ClientQuestion(
            id=f"q-{index}",
            group=item.group.strip() or "General",
            question=item.question.strip(),
        )
        for index, item in enumerate(raw_output.clientQuestions, start=1)
        if item.question.strip()
    ]

    now = datetime.now(timezone.utc)
    analysis_id = f"brief_{now:%Y%m%d}_{uuid4().hex[:8]}"
    analyzed_at = now.strftime("%Y-%m-%dT%H:%M:%SZ")

    return AnalysisResponse(
        analysisId=analysis_id,
        analyzedAt=analyzed_at,
        industry=normalized_industry,
        originalRequest=original_request,
        confirmedRequirements=confirmed,
        unclearRequirements=unclear,
        missingDecisions=missing,
        conflicts=conflicts,
        projectBrief=project_brief,
        deliverables=deliverables,
        clientQuestions=client_questions,
        evidenceValidation=validation_summary,
    )


class AnalysisService:
    """Orchestrates AI analysis and deterministic server-side validation."""

    def __init__(self, ai_client: AIAnalysisClient) -> None:
        self.ai_client = ai_client

    async def analyze_request(
        self,
        request_text: str,
        industry: str = DEFAULT_INDUSTRY,
    ) -> AnalysisResponse:
        """Analyze client project request and return a validated AnalysisResponse."""
        normalized_industry = normalize_industry(industry)
        raw_output = await self.ai_client.generate_raw_analysis(
            request_text,
            industry=normalized_industry,
        )
        return build_analysis_response(
            raw_output,
            original_request=request_text,
            industry=normalized_industry,
        )
