"""Crop recommendation endpoint for the rule-based prototype."""

from fastapi import APIRouter

from app.schemas.recommendations import CropRecommendationRequest, CropRecommendationResponse
from app.services.recommendations import recommend_crops

router = APIRouter(prefix="/recommendations", tags=["Crop Recommendations"])


@router.post(
    "/crops",
    response_model=CropRecommendationResponse,
    summary="Get explainable prototype crop matches",
)
def get_crop_recommendations(payload: CropRecommendationRequest) -> CropRecommendationResponse:
    return CropRecommendationResponse(
        recommendations=recommend_crops(payload),
        important_note_en=(
            "Prototype rule matches only — not a validated AI/ML prediction or a guarantee of yield. "
            "Confirm variety, sowing window, rotation, water, market and local KVK guidance. "
            "Questionnaire texture is preliminary and does not provide NPK, pH or EC."
        ),
        important_note_hi=(
            "ये केवल प्रारंभिक नियम-आधारित सुझाव हैं — प्रमाणित AI/ML भविष्यवाणी या उपज की गारंटी नहीं। "
            "किस्म, बुवाई समय, फसल चक्र, पानी, बाजार और स्थानीय कृषि विज्ञान केंद्र की सलाह की पुष्टि करें। "
            "प्रश्नावली से NPK, pH या EC नहीं मिलता।"
        ),
    )
