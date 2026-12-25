"""Conservative, explainable crop matching rules for an early Madhya Pradesh prototype.

These rules are product logic for testing, not a validated agronomic model. They must
be reviewed against district-level KVK/agriculture department guidance before use.
"""

from dataclasses import dataclass

from app.schemas.soil import PreliminaryTextureGroup, DrainageOption
from app.schemas.recommendations import (
    CropRecommendationItem,
    CropRecommendationRequest,
    RainfallOutlook,
    WaterAccess,
)


@dataclass(frozen=True)
class CropProfile:
    crop_id: str
    name_en: str
    name_hi: str
    scientific_name: str
    seasons: tuple[str, ...]
    textures: tuple[str, ...]
    water_need: str
    waterlogging_sensitive: bool = True


CROPS: tuple[CropProfile, ...] = (
    CropProfile("rice", "Rice", "धान", "Oryza sativa", ("kharif",), ("clay_rich", "loamy", "silt_rich"), "high", False),
    CropProfile("soybean", "Soybean", "सोयाबीन", "Glycine max", ("kharif",), ("loamy", "clay_rich"), "medium"),
    CropProfile("maize", "Maize", "मक्का", "Zea mays", ("kharif", "rabi"), ("loamy", "sandy"), "medium"),
    CropProfile("pigeon_pea", "Pigeon pea", "अरहर", "Cajanus cajan", ("kharif",), ("loamy", "sandy", "clay_rich"), "low"),
    CropProfile("cotton", "Cotton", "कपास", "Gossypium hirsutum", ("kharif",), ("clay_rich", "loamy"), "medium"),
    CropProfile("sorghum", "Sorghum", "ज्वार", "Sorghum bicolor", ("kharif", "rabi"), ("sandy", "loamy"), "low"),
    CropProfile("wheat", "Wheat", "गेहूँ", "Triticum aestivum", ("rabi",), ("loamy", "clay_rich"), "high"),
    CropProfile("chickpea", "Chickpea", "चना", "Cicer arietinum", ("rabi",), ("loamy", "clay_rich", "sandy"), "low"),
    CropProfile("mustard", "Mustard", "सरसों", "Brassica juncea", ("rabi",), ("sandy", "loamy"), "low"),
    CropProfile("lentil", "Lentil", "मसूर", "Lens culinaris", ("rabi",), ("loamy", "clay_rich"), "low"),
    CropProfile("green_gram", "Green gram", "मूंग", "Vigna radiata", ("kharif", "zaid"), ("sandy", "loamy"), "low"),
)


def recommend_crops(payload: CropRecommendationRequest) -> list[CropRecommendationItem]:
    """Rank crops using transparent season, texture, water and drainage compatibility rules."""
    results: list[tuple[int, CropRecommendationItem]] = []

    for crop in CROPS:
        score = 0
        reasons: list[str] = []
        cautions: list[str] = []

        if payload.season.value in crop.seasons:
            score += 3
            reasons.append(f"Season compatibility: {payload.season.value} is in this crop's supported prototype seasons.")
        else:
            score -= 5
            cautions.append(f"Season mismatch: this prototype lists {', '.join(crop.seasons)} for this crop.")

        texture = payload.soil_texture_group.value
        if texture == "uncertain":
            cautions.append("Soil texture is uncertain; confirm it before making a crop decision.")
        elif texture in crop.textures:
            score += 2
            reasons.append("The reported preliminary soil texture is included in this crop's prototype soil matches.")
        else:
            cautions.append("The reported preliminary soil texture is not a primary match in this prototype.")

        water = payload.water_access.value
        if crop.water_need == "high":
            if water == "assured_irrigation" or payload.rainfall_outlook == RainfallOutlook.HIGH:
                score += 2
                reasons.append("Water availability may support a higher-water-demand crop; verify local supply.")
            else:
                score -= 2
                cautions.append("This crop can need substantial water; confirm reliable irrigation or rainfall.")
        elif crop.water_need == "medium":
            if water != "rainfed" or payload.rainfall_outlook in (RainfallOutlook.NORMAL, RainfallOutlook.HIGH):
                score += 1
                reasons.append("The stated water access may be compatible with this crop's moderate water demand.")
            else:
                cautions.append("Rainfed production may be exposed if seasonal rainfall is below normal.")
        else:
            score += 1
            reasons.append("This crop is comparatively lower-water-demand in the prototype crop set.")

        if payload.drainage in (DrainageOption.STAYS_WET_LONG, DrainageOption.COLLECTS_ON_SURFACE):
            if crop.waterlogging_sensitive:
                score -= 2
                cautions.append("Poor drainage or standing water may harm this crop; check field drainage.")
            else:
                reasons.append("This crop profile is less sensitive to standing water, but field conditions still matter.")
        elif payload.drainage == DrainageOption.DRAINS_QUICKLY and crop.water_need == "high":
            cautions.append("Fast drainage can increase irrigation needs for a high-water-demand crop.")

        if payload.rainfall_outlook == RainfallOutlook.LOW and water == "rainfed":
            cautions.append("Low rainfall outlook plus rainfed access increases production uncertainty.")

        if score >= 6:
            match = "good_match"
        elif score >= 2:
            match = "possible_match"
        else:
            match = "weak_match"

        if not reasons:
            reasons.append("No strong positive match was identified from the supplied information.")
        results.append((score, CropRecommendationItem(
            crop_id=crop.crop_id,
            crop_name_en=crop.name_en,
            crop_name_hi=crop.name_hi,
            scientific_name=crop.scientific_name,
            match=match,
            reasons=reasons,
            cautions=cautions,
        )))

    results.sort(key=lambda item: item[0], reverse=True)
    return [item for _, item in results]
