"""Strict Pydantic schemas aligned with API_CONTRACT.md and briefApi.js."""

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

SUPPORTED_INDUSTRIES: tuple[str, ...] = ("healthcare", "education", "finance", "retail")
DEFAULT_INDUSTRY = "retail"
SUPPORTED_SEVERITIES: tuple[str, ...] = ("high", "medium", "low")
DEFAULT_SEVERITY = "medium"


def normalize_severity(value: Optional[str]) -> str:
    """Normalize AI-provided conflict severity to high, medium, or low."""
    if not isinstance(value, str):
        return DEFAULT_SEVERITY
    normalized = value.strip().lower()
    return normalized if normalized in SUPPORTED_SEVERITIES else DEFAULT_SEVERITY


def normalize_industry(value: Optional[str]) -> str:
    """Validate and normalize an industry identifier, defaulting when omitted."""
    if value is None:
        return DEFAULT_INDUSTRY
    if not isinstance(value, str):
        raise ValueError(
            "Unsupported industry. Supported values are: healthcare, education, finance, retail."
        )
    normalized = value.strip().lower()
    if normalized not in SUPPORTED_INDUSTRIES:
        raise ValueError(
            "Unsupported industry. Supported values are: healthcare, education, finance, retail."
        )
    return normalized


class AnalyzeRequest(BaseModel):
    """Incoming request body for POST /api/analyze."""

    model_config = ConfigDict(extra="ignore")

    requestText: str = Field(
        ...,
        description="Raw client project request text pasted by the user.",
    )
    industry: str = Field(
        default=DEFAULT_INDUSTRY,
        description="Target industry context: healthcare, education, finance, or retail.",
    )

    @field_validator("industry", mode="before")
    @classmethod
    def validate_industry(cls, value: Optional[str]) -> str:
        return normalize_industry(value)

    @field_validator("requestText")
    @classmethod
    def validate_request_text(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("requestText must be a string.")
        trimmed = value.strip()
        if not trimmed:
            raise ValueError(
                "Please paste or enter a client project request before analyzing."
            )
        if len(trimmed) < 10:
            raise ValueError(
                "Please provide at least 10 characters describing the client request."
            )
        if len(trimmed) > 10000:
            raise ValueError(
                "Request text exceeds the 10,000 character limit."
            )
        return value


class ConfirmedRequirement(BaseModel):
    """Requirement explicitly stated in the original request with verbatim evidence."""

    id: str
    title: str = Field(..., min_length=1)
    explanation: str = Field(default="")
    evidenceQuote: str = Field(..., min_length=1)
    evidenceVerified: bool = True


class UnclearRequirement(BaseModel):
    """Ambiguous, subjective, or incomplete statement needing client clarification."""

    id: str
    title: str = Field(..., min_length=1)
    explanation: str = Field(default="")
    evidenceQuote: Optional[str] = None
    evidenceVerified: bool = False


class MissingDecision(BaseModel):
    """Critical product or technical decision absent from the original request."""

    id: str
    title: str = Field(..., min_length=1)
    explanation: str = Field(default="")
    impact: Optional[str] = None
    evidenceQuote: Optional[str] = None
    evidenceVerified: bool = False


class ProjectBrief(BaseModel):
    """Structured editable project brief sections."""

    title: str = Field(..., min_length=1)
    summary: str = Field(..., min_length=1)
    confirmedScope: list[str] = Field(default_factory=list)
    pendingClarifications: list[str] = Field(default_factory=list)
    assumptionsAndRisks: list[str] = Field(default_factory=list)


class Deliverable(BaseModel):
    """Actionable project deliverable item."""

    id: str
    title: str = Field(..., min_length=1)
    description: str = Field(default="")
    category: str = Field(default="General")
    completed: bool = False


class ClientQuestion(BaseModel):
    """Clarification question grouped by topic for the client."""

    id: str
    group: str = Field(default="General")
    question: str = Field(..., min_length=1)


class ConflictItem(BaseModel):
    """Potential contradiction or incompatibility between two project requirements."""

    id: str
    requirement_a: str = Field(..., min_length=1)
    requirement_b: str = Field(..., min_length=1)
    explanation: str = Field(..., min_length=1)
    severity: str = Field(default=DEFAULT_SEVERITY)
    clarification_question: str = Field(..., min_length=1)
    evidence_quote_a: Optional[str] = None
    evidence_quote_a_verified: bool = False
    evidence_quote_b: Optional[str] = None
    evidence_quote_b_verified: bool = False


class EvidenceValidationSummary(BaseModel):
    """Server-side programmatic evidence verification telemetry."""

    totalConfirmedCandidates: int = 0
    verifiedConfirmedCount: int = 0
    rejectedConfirmedCount: int = 0
    unclearQuotesVerifiedCount: int = 0
    unclearQuotesClearedCount: int = 0
    missingEvidenceClearedCount: int = 0
    conflictsCount: int = 0
    conflictQuotesVerifiedCount: int = 0
    conflictQuotesClearedCount: int = 0
    allConfirmedVerified: bool = True


class AnalysisResponse(BaseModel):
    """Complete structured response returned by POST /api/analyze."""

    analysisId: str
    analyzedAt: str
    industry: str = Field(default=DEFAULT_INDUSTRY)
    originalRequest: str
    confirmedRequirements: list[ConfirmedRequirement] = Field(default_factory=list)
    unclearRequirements: list[UnclearRequirement] = Field(default_factory=list)
    missingDecisions: list[MissingDecision] = Field(default_factory=list)
    conflicts: list[ConflictItem] = Field(default_factory=list)
    projectBrief: ProjectBrief
    deliverables: list[Deliverable] = Field(default_factory=list)
    clientQuestions: list[ClientQuestion] = Field(default_factory=list)
    evidenceValidation: EvidenceValidationSummary


class RawRequirementCandidate(BaseModel):
    """Raw AI-generated requirement item prior to server-side evidence verification."""

    model_config = ConfigDict(extra="ignore")

    id: Optional[str] = None
    title: str = Field(..., min_length=1)
    explanation: str = Field(default="")
    evidenceQuote: Optional[str] = None

    @field_validator("title", "explanation", mode="before")
    @classmethod
    def coerce_text(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip()


class RawMissingDecisionCandidate(BaseModel):
    """Raw AI-generated missing decision prior to server-side sanitization."""

    model_config = ConfigDict(extra="ignore")

    id: Optional[str] = None
    title: str = Field(..., min_length=1)
    explanation: str = Field(default="")
    impact: Optional[str] = None
    evidenceQuote: Optional[str] = None

    @field_validator("title", "explanation", mode="before")
    @classmethod
    def coerce_text(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip()


class RawDeliverableCandidate(BaseModel):
    """Raw AI-generated deliverable item."""

    model_config = ConfigDict(extra="ignore")

    id: Optional[str] = None
    title: str = Field(..., min_length=1)
    description: str = Field(default="")
    category: str = Field(default="General")
    completed: bool = False

    @field_validator("title", "description", "category", mode="before")
    @classmethod
    def coerce_text(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip()


class RawClientQuestionCandidate(BaseModel):
    """Raw AI-generated client clarification question."""

    model_config = ConfigDict(extra="ignore")

    id: Optional[str] = None
    group: str = Field(default="General")
    question: str = Field(..., min_length=1)

    @field_validator("group", "question", mode="before")
    @classmethod
    def coerce_text(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip()


class RawConflictCandidate(BaseModel):
    """Raw AI-generated conflict candidate prior to server-side validation."""

    model_config = ConfigDict(extra="ignore")

    id: Optional[str] = None
    requirement_a: str = Field(default="")
    requirement_b: str = Field(default="")
    explanation: str = Field(default="")
    severity: str = Field(default=DEFAULT_SEVERITY)
    clarification_question: str = Field(default="")
    evidence_quote_a: Optional[str] = None
    evidence_quote_b: Optional[str] = None

    @field_validator(
        "requirement_a",
        "requirement_b",
        "explanation",
        "clarification_question",
        mode="before",
    )
    @classmethod
    def coerce_text(cls, value: object) -> str:
        if value is None:
            return ""
        return str(value).strip()

    @field_validator("severity", mode="before")
    @classmethod
    def coerce_severity(cls, value: object) -> str:
        if value is None:
            return DEFAULT_SEVERITY
        return normalize_severity(str(value))


class RawAIAnalysisOutput(BaseModel):
    """Schema used to validate raw JSON returned by the AI provider."""

    model_config = ConfigDict(extra="ignore")

    confirmedRequirements: list[RawRequirementCandidate] = Field(default_factory=list)
    unclearRequirements: list[RawRequirementCandidate] = Field(default_factory=list)
    missingDecisions: list[RawMissingDecisionCandidate] = Field(default_factory=list)
    conflicts: list[RawConflictCandidate] = Field(default_factory=list)
    projectBrief: ProjectBrief
    deliverables: list[RawDeliverableCandidate] = Field(default_factory=list)
    clientQuestions: list[RawClientQuestionCandidate] = Field(default_factory=list)

    @field_validator("conflicts", mode="before")
    @classmethod
    def coerce_conflicts_list(cls, value: object) -> object:
        if value is None:
            return []
        if isinstance(value, list):
            return [item for item in value if isinstance(item, (dict, RawConflictCandidate))]
        return value


class ErrorDetail(BaseModel):
    """Normalized error payload matching API_CONTRACT.md."""

    code: str
    message: str


class ErrorResponse(BaseModel):
    """Error response wrapper expected by frontend briefApi.js."""

    error: ErrorDetail


class HealthResponse(BaseModel):
    """Health check response for GET /api/health."""

    status: str
    service: str
    version: str
    environment: str
    aiConfigured: bool
    aiProvider: str
    model: str
    timestamp: str


REVIEW_STATUSES: tuple[str, ...] = (
    "Draft",
    "In Review",
    "Changes Requested",
    "Approved",
)
INITIAL_REVIEW_STATUSES: tuple[str, ...] = ("Draft", "In Review")


def _clean_required_text(value: object, field_name: str, *, min_len: int = 1, max_len: int = 2000) -> str:
    if not isinstance(value, str):
        raise ValueError(f"{field_name} must be a string.")
    trimmed = value.strip()
    if len(trimmed) < min_len:
        raise ValueError(f"{field_name} must be at least {min_len} character(s).")
    if len(trimmed) > max_len:
        raise ValueError(f"{field_name} must not exceed {max_len} characters.")
    return trimmed


class CreateBriefRequest(BaseModel):
    """Payload for creating and sharing a collaborative project brief."""

    model_config = ConfigDict(extra="ignore")

    title: str = Field(..., min_length=1)
    summary: str = Field(default="")
    confirmedText: str = Field(default="")
    unclearText: str = Field(default="")
    missingText: str = Field(default="")
    originalRequest: str = Field(default="")
    industry: str = Field(default=DEFAULT_INDUSTRY)
    ownerName: str = Field(default="Project Lead")
    reviewStatus: str = Field(default="In Review")
    deliverables: list[Deliverable] = Field(default_factory=list)
    clientQuestions: list[ClientQuestion] = Field(default_factory=list)
    conflicts: list[ConflictItem] = Field(default_factory=list)

    @field_validator("industry", mode="before")
    @classmethod
    def validate_industry(cls, value: Optional[str]) -> str:
        return normalize_industry(value)

    @field_validator("title", mode="before")
    @classmethod
    def validate_title(cls, value: object) -> str:
        return _clean_required_text(value, "Brief title", min_len=1, max_len=250)

    @field_validator("ownerName", mode="before")
    @classmethod
    def validate_owner_name(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Project Lead"
        return _clean_required_text(value, "Owner name", min_len=1, max_len=100)

    @field_validator("reviewStatus", mode="before")
    @classmethod
    def validate_initial_status(cls, value: object) -> str:
        if value is None:
            return "In Review"
        if not isinstance(value, str) or value.strip() not in INITIAL_REVIEW_STATUSES:
            raise ValueError(
                "Initial reviewStatus must be either 'Draft' or 'In Review'."
            )
        return value.strip()


class SaveBriefRevisionRequest(BaseModel):
    """Payload for saving a new revision of an existing shared brief."""

    model_config = ConfigDict(extra="ignore")

    authorName: str = Field(default="Project Lead")
    changeSummary: str = Field(default="Updated project brief")
    title: str = Field(..., min_length=1)
    summary: str = Field(default="")
    confirmedText: str = Field(default="")
    unclearText: str = Field(default="")
    missingText: str = Field(default="")
    deliverables: list[Deliverable] = Field(default_factory=list)

    @field_validator("title", mode="before")
    @classmethod
    def validate_title(cls, value: object) -> str:
        return _clean_required_text(value, "Brief title", min_len=1, max_len=250)

    @field_validator("authorName", mode="before")
    @classmethod
    def validate_author(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Project Lead"
        return _clean_required_text(value, "Author name", min_len=1, max_len=100)

    @field_validator("changeSummary", mode="before")
    @classmethod
    def validate_change_summary(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Updated project brief"
        return _clean_required_text(value, "Change summary", min_len=2, max_len=300)


class CreateCommentRequest(BaseModel):
    """Payload for posting a review comment on a shared brief."""

    model_config = ConfigDict(extra="ignore")

    authorName: str
    authorRole: str = Field(default="Reviewer")
    body: str

    @field_validator("authorName", mode="before")
    @classmethod
    def validate_author_name(cls, value: object) -> str:
        return _clean_required_text(value, "Reviewer name", min_len=1, max_len=100)

    @field_validator("authorRole", mode="before")
    @classmethod
    def validate_author_role(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Reviewer"
        return _clean_required_text(value, "Reviewer role", min_len=1, max_len=50)

    @field_validator("body", mode="before")
    @classmethod
    def validate_body(cls, value: object) -> str:
        return _clean_required_text(value, "Comment", min_len=2, max_len=2000)


class RequestChangesRequest(BaseModel):
    """Payload for requesting changes on a shared brief."""

    model_config = ConfigDict(extra="ignore")

    authorName: str
    authorRole: str = Field(default="Reviewer")
    reason: str

    @field_validator("authorName", mode="before")
    @classmethod
    def validate_author_name(cls, value: object) -> str:
        return _clean_required_text(value, "Reviewer name", min_len=1, max_len=100)

    @field_validator("authorRole", mode="before")
    @classmethod
    def validate_author_role(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Reviewer"
        return _clean_required_text(value, "Reviewer role", min_len=1, max_len=50)

    @field_validator("reason", mode="before")
    @classmethod
    def validate_reason(cls, value: object) -> str:
        return _clean_required_text(value, "Change request details", min_len=2, max_len=2000)


class ApproveBriefRequest(BaseModel):
    """Payload for approving a shared project brief."""

    model_config = ConfigDict(extra="ignore")

    authorName: str
    authorRole: str = Field(default="Reviewer")
    note: Optional[str] = None

    @field_validator("authorName", mode="before")
    @classmethod
    def validate_author_name(cls, value: object) -> str:
        return _clean_required_text(value, "Approver name", min_len=1, max_len=100)

    @field_validator("authorRole", mode="before")
    @classmethod
    def validate_author_role(cls, value: object) -> str:
        if value is None or (isinstance(value, str) and not value.strip()):
            return "Reviewer"
        return _clean_required_text(value, "Approver role", min_len=1, max_len=50)

    @field_validator("note", mode="before")
    @classmethod
    def validate_note(cls, value: object) -> Optional[str]:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Approval note must be a string.")
        trimmed = value.strip()
        if not trimmed:
            return None
        if len(trimmed) > 1000:
            raise ValueError("Approval note must not exceed 1000 characters.")
        return trimmed


class BriefComment(BaseModel):
    """Persisted review comment, change request, or approval entry."""

    id: str
    briefId: str
    authorName: str
    authorRole: str
    commentType: str
    body: str
    createdAt: str


class BriefRevision(BaseModel):
    """Immutable snapshot of a brief version."""

    id: str
    briefId: str
    revisionNumber: int
    authorName: str
    changeSummary: str
    reviewStatus: str
    title: str
    summary: str
    confirmedText: str
    unclearText: str
    missingText: str
    deliverables: list[Deliverable] = Field(default_factory=list)
    createdAt: str


class SharedBrief(BaseModel):
    """Full shared brief payload returned after share-token validation."""

    id: str
    industry: str
    ownerName: str
    reviewStatus: str
    title: str
    summary: str
    confirmedText: str
    unclearText: str
    missingText: str
    originalRequest: str
    deliverables: list[Deliverable] = Field(default_factory=list)
    clientQuestions: list[ClientQuestion] = Field(default_factory=list)
    conflicts: list[ConflictItem] = Field(default_factory=list)
    currentRevisionNumber: int
    approvedBy: Optional[str] = None
    approvedAt: Optional[str] = None
    createdAt: str
    updatedAt: str
    comments: list[BriefComment] = Field(default_factory=list)
    revisions: list[BriefRevision] = Field(default_factory=list)


class CreateBriefResponse(BaseModel):
    """Response returned when creating a shared brief."""

    brief: SharedBrief
    shareToken: str
    sharePath: str


class BriefRevisionsResponse(BaseModel):
    """Response returned by GET /api/briefs/{brief_id}/revisions."""

    briefId: str
    currentRevisionNumber: int
    revisions: list[BriefRevision] = Field(default_factory=list)
