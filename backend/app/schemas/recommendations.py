"""Schemas for transparent, rule-based crop suggestions (prototype; not ML)."""

from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.soil import PreliminaryTextureGroup, DrainageOption


class CropSeason(StrEnum):
    KHARIF = "kharif"
    RABI = "rabi"
    ZAID = "zaid"


class WaterAccess(StrEnum):
    RAINFED = "rainfed"
    LIMITED_IRRIGATION = "limited_irrigation"
    ASSURED_IRRIGATION = "assured_irrigation"


class RainfallOutlook(StrEnum):
    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"
    UNKNOWN = "unknown"


class CropRecommendationRequest(BaseModel):
    season: CropSeason
    soil_texture_group: PreliminaryTextureGroup
    water_access: WaterAccess
    drainage: DrainageOption
    rainfall_outlook: RainfallOutlook = RainfallOutlook.UNKNOWN


class CropRecommendationItem(BaseModel):
    crop_id: str
    crop_name_en: str
    crop_name_hi: str
    scientific_name: str
    match: Literal["good_match", "possible_match", "weak_match"]
    reasons: list[str]
    cautions: list[str]


class CropRecommendationResponse(BaseModel):
    engine: Literal["rule_based_prototype"] = "rule_based_prototype"
    is_machine_learning: Literal[False] = False
    recommendations: list[CropRecommendationItem]
    important_note_en: str
    important_note_hi: str
