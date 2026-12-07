from fastapi import APIRouter, Depends

from schemas.analysis import AnalysisRequest, AnalysisResponse
from services.analysis_service import AnalysisService

router = APIRouter(prefix="/api", tags=["analysis"])


def get_analysis_service() -> AnalysisService:
    return AnalysisService()


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_project_request(
    body: AnalysisRequest,
    service: AnalysisService = Depends(get_analysis_service),
) -> AnalysisResponse:
    return await service.analyze(body.requestText)
