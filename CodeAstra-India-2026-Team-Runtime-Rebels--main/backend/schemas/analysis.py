from datetime import datetime
from typing import Annotated

from pydantic import (
    AliasChoices,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)
from utils.validators import validate_request_text

NonEmptyText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
EvidenceText = Annotated[str, StringConstraints(min_length=1)]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class AnalysisRequest(StrictModel):
    requestText: str = Field(
        validation_alias=AliasChoices("requestText", "project_request")
    )

    @field_validator("requestText")
    @classmethod
    def validate_request_text(cls, value: str) -> str:
        return validate_request_text(value)


class RequirementDraft(StrictModel):
    title: NonEmptyText
    explanation: NonEmptyText
    evidenceQuote: EvidenceText | None
    impact: NonEmptyText | None


class MissingDecisionDraft(StrictModel):
    title: NonEmptyText
    explanation: NonEmptyText
    impact: NonEmptyText
    evidenceQuote: EvidenceText | None


class ProjectBrief(StrictModel):
    title: NonEmptyText
    summary: NonEmptyText
    confirmedScope: list[NonEmptyText]
    pendingClarifications: list[NonEmptyText]
    assumptionsAndRisks: list[NonEmptyText]


class DeliverableDraft(StrictModel):
    title: NonEmptyText
    description: NonEmptyText
    category: NonEmptyText


class ClientQuestionDraft(StrictModel):
    group: NonEmptyText
    question: NonEmptyText


class AnalysisContent(StrictModel):
    confirmedRequirements: list[RequirementDraft]
    unclearRequirements: list[RequirementDraft]
    missingDecisions: list[MissingDecisionDraft]
    projectBrief: ProjectBrief
    deliverables: list[DeliverableDraft]
    clientQuestions: list[ClientQuestionDraft]


class RequirementItem(StrictModel):
    id: NonEmptyText
    title: NonEmptyText
    explanation: NonEmptyText
    evidenceQuote: EvidenceText | None
    impact: NonEmptyText | None = None


class MissingDecisionItem(StrictModel):
    id: NonEmptyText
    title: NonEmptyText
    explanation: NonEmptyText
    impact: NonEmptyText
    evidenceQuote: EvidenceText | None = None


class DeliverableItem(StrictModel):
    id: NonEmptyText
    title: NonEmptyText
    description: NonEmptyText
    category: NonEmptyText
    completed: bool = False


class ClientQuestionItem(StrictModel):
    id: NonEmptyText
    group: NonEmptyText
    question: NonEmptyText


class AnalysisResponse(StrictModel):
    analysisId: NonEmptyText
    analyzedAt: datetime
    originalRequest: str
    confirmedRequirements: list[RequirementItem]
    unclearRequirements: list[RequirementItem]
    missingDecisions: list[MissingDecisionItem]
    projectBrief: ProjectBrief
    deliverables: list[DeliverableItem]
    clientQuestions: list[ClientQuestionItem]

    @model_validator(mode="after")
    def validate_evidence_quotes(self) -> "AnalysisResponse":
        for item in self.confirmedRequirements:
            if not item.evidenceQuote or item.evidenceQuote not in self.originalRequest:
                raise ValueError("Confirmed requirement evidence must match the request.")

        all_items = [*self.unclearRequirements, *self.missingDecisions]
        for item in all_items:
            if (
                item.evidenceQuote is not None
                and item.evidenceQuote not in self.originalRequest
            ):
                raise ValueError("Evidence quotes must exactly match the request.")
        return self
