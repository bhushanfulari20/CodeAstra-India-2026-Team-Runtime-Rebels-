"""Strict Pydantic schemas aligned with API_CONTRACT.md and briefApi.js."""

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AnalyzeRequest(BaseModel):
    """Incoming request body for POST /api/analyze."""

    model_config = ConfigDict(extra="ignore")

    requestText: str = Field(
        ...,
        description="Raw client project request text pasted by the user.",
    )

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


class EvidenceValidationSummary(BaseModel):
    """Server-side programmatic evidence verification telemetry."""

    totalConfirmedCandidates: int = 0
    verifiedConfirmedCount: int = 0
    rejectedConfirmedCount: int = 0
    unclearQuotesVerifiedCount: int = 0
    unclearQuotesClearedCount: int = 0
    missingEvidenceClearedCount: int = 0
    allConfirmedVerified: bool = True


class AnalysisResponse(BaseModel):
    """Complete structured response returned by POST /api/analyze."""

    analysisId: str
    analyzedAt: str
    originalRequest: str
    confirmedRequirements: list[ConfirmedRequirement] = Field(default_factory=list)
    unclearRequirements: list[UnclearRequirement] = Field(default_factory=list)
    missingDecisions: list[MissingDecision] = Field(default_factory=list)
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


class RawAIAnalysisOutput(BaseModel):
    """Schema used to validate raw JSON returned by the AI provider."""

    model_config = ConfigDict(extra="ignore")

    confirmedRequirements: list[RawRequirementCandidate] = Field(default_factory=list)
    unclearRequirements: list[RawRequirementCandidate] = Field(default_factory=list)
    missingDecisions: list[RawMissingDecisionCandidate] = Field(default_factory=list)
    projectBrief: ProjectBrief
    deliverables: list[RawDeliverableCandidate] = Field(default_factory=list)
    clientQuestions: list[RawClientQuestionCandidate] = Field(default_factory=list)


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
