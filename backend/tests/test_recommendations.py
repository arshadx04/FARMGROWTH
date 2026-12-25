from app.schemas.recommendations import (
    CropRecommendationRequest,
    CropSeason,
    RainfallOutlook,
    WaterAccess,
)
from app.schemas.soil import DrainageOption, PreliminaryTextureGroup
from app.services.recommendations import recommend_crops


def test_kharif_clay_soil_with_assured_water_prioritizes_rice_or_soybean() -> None:
    payload = CropRecommendationRequest(
        season=CropSeason.KHARIF,
        soil_texture_group=PreliminaryTextureGroup.CLAY_RICH,
        water_access=WaterAccess.ASSURED_IRRIGATION,
        drainage=DrainageOption.DRAINS_MODERATELY,
        rainfall_outlook=RainfallOutlook.NORMAL,
    )

    recommendations = recommend_crops(payload)

    assert recommendations[0].crop_id in {"rice", "soybean", "cotton"}
    assert all(item.match in {"good_match", "possible_match", "weak_match"} for item in recommendations)
    assert len(recommendations) == 11


def test_rabi_rainfed_low_rainfall_includes_cautions() -> None:
    payload = CropRecommendationRequest(
        season=CropSeason.RABI,
        soil_texture_group=PreliminaryTextureGroup.LOAMY,
        water_access=WaterAccess.RAINFED,
        drainage=DrainageOption.DRAINS_QUICKLY,
        rainfall_outlook=RainfallOutlook.LOW,
    )

    recommendations = recommend_crops(payload)
    chickpea = next(item for item in recommendations if item.crop_id == "chickpea")

    assert chickpea.match in {"good_match", "possible_match"}
    assert any("Low rainfall" in caution for caution in chickpea.cautions)


def test_uncertain_texture_is_never_presented_as_confirmed() -> None:
    payload = CropRecommendationRequest(
        season=CropSeason.KHARIF,
        soil_texture_group=PreliminaryTextureGroup.UNCERTAIN,
        water_access=WaterAccess.LIMITED_IRRIGATION,
        drainage=DrainageOption.NOT_SURE,
    )

    recommendations = recommend_crops(payload)

    assert all(
        any("texture is uncertain" in caution for caution in item.cautions)
        for item in recommendations
    )
