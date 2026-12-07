from datetime import datetime, timezone
from uuid import uuid4

from pydantic import ValidationError

from schemas.analysis import (
    AnalysisContent,
    AnalysisResponse,
    ClientQuestionItem,
    DeliverableItem,
    MissingDecisionItem,
    RequirementItem,
)
from services.ai_service import generate_analysis
from services.errors import AnalysisOutputError


class AnalysisService:
    async def analyze(self, request_text: str) -> AnalysisResponse:
        content = await generate_analysis(request_text)

        try:
            self._validate_evidence(content, request_text)
            self._validate_questions(content)
            result = AnalysisResponse(
                analysisId=f"brief_{uuid4().hex[:12]}",
                analyzedAt=datetime.now(timezone.utc),
                originalRequest=request_text,
                confirmedRequirements=[
                    RequirementItem(
                        id=f"conf-{index}",
                        **item.model_dump(),
                    )
                    for index, item in enumerate(content.confirmedRequirements, 1)
                ],
                unclearRequirements=[
                    RequirementItem(
                        id=f"unc-{index}",
                        **item.model_dump(),
                    )
                    for index, item in enumerate(content.unclearRequirements, 1)
                ],
                missingDecisions=[
                    MissingDecisionItem(
                        id=f"miss-{index}",
                        **item.model_dump(),
                    )
                    for index, item in enumerate(content.missingDecisions, 1)
                ],
                projectBrief=content.projectBrief,
                deliverables=[
                    DeliverableItem(
                        id=f"del-{index}",
                        completed=False,
                        **item.model_dump(),
                    )
                    for index, item in enumerate(content.deliverables, 1)
                ],
                clientQuestions=[
                    ClientQuestionItem(
                        id=f"q-{index}",
                        **item.model_dump(),
                    )
                    for index, item in enumerate(content.clientQuestions, 1)
                ],
            )
        except (ValidationError, ValueError) as exc:
            raise AnalysisOutputError(
                "The AI analysis failed grounding or response validation."
            ) from exc

        return result

    @staticmethod
    def _validate_evidence(content: AnalysisContent, request_text: str) -> None:
        for item in content.confirmedRequirements:
            if (
                not item.evidenceQuote
                or not item.evidenceQuote.strip()
                or item.evidenceQuote not in request_text
            ):
                raise ValueError(
                    "Confirmed requirement evidence must exactly match the request."
                )

        for item in content.unclearRequirements:
            if item.evidenceQuote is not None and item.evidenceQuote not in request_text:
                raise ValueError(
                    "Unclear requirement evidence must exactly match the request."
                )

        for item in content.missingDecisions:
            if item.evidenceQuote is not None and item.evidenceQuote not in request_text:
                raise ValueError(
                    "Missing-decision evidence must exactly match the request."
                )

    @staticmethod
    def _validate_questions(content: AnalysisContent) -> None:
        normalized_questions = [
            " ".join(item.question.casefold().split())
            for item in content.clientQuestions
        ]
        if len(normalized_questions) != len(set(normalized_questions)):
            raise ValueError("Clarification questions must not be duplicated.")
