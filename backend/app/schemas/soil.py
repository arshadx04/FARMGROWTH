"""Pydantic schemas for Module 2: SmartSoil preliminary soil identification."""

from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import DataSourceType


class SoilFeelOption(StrEnum):
    GRITTY_OR_SANDY = "gritty_or_sandy"
    SMOOTH_OR_POWDERY = "smooth_or_powdery"
    STICKY = "sticky"
    CRUMBLY = "crumbly"
    NOT_SURE = "not_sure"


class WetRibbonOption(StrEnum):
    NO_RIBBON = "no_ribbon"
    SHORT_RIBBON = "short_ribbon"
    MEDIUM_RIBBON = "medium_ribbon"
    LONG_RIBBON = "long_ribbon"
    NOT_SURE = "not_sure"


class DrainageOption(StrEnum):
    DRAINS_QUICKLY = "drains_quickly"
    DRAINS_MODERATELY = "drains_moderately"
    STAYS_WET_LONG = "stays_wet_long"
    COLLECTS_ON_SURFACE = "collects_on_surface"
    NOT_SURE = "not_sure"


class SoilColourOption(StrEnum):
    BLACK = "black"
    RED = "red"
    BROWN = "brown"
    YELLOW = "yellow"
    LIGHT_OR_PALE = "light_or_pale"
    NOT_SURE = "not_sure"


class PreliminaryTextureGroup(StrEnum):
    SANDY = "sandy"
    LOAMY = "loamy"
    CLAY_RICH = "clay_rich"
    SILT_RICH = "silt_rich"
    UNCERTAIN = "uncertain"


class ConfidenceLevel(StrEnum):
    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"


class SmartSoilIdentifyRequest(BaseModel):
    """Input payload for the 4-question SmartSoil screening flow."""

    soil_feel: SoilFeelOption = Field(
        default=SoilFeelOption.NOT_SURE,
        description="How dry soil feels when rubbed between fingers.",
    )
    wet_ribbon: WetRibbonOption = Field(
        default=WetRibbonOption.NOT_SURE,
        description="Length of ribbon formed when moist soil is pressed between fingers.",
    )
    drainage: DrainageOption = Field(
        default=DrainageOption.NOT_SURE,
        description="Observed water drainage after rainfall or irrigation.",
    )
    soil_colour: SoilColourOption = Field(
        default=SoilColourOption.NOT_SURE,
        description="Usual visible colour of the soil (kept separate from texture).",
    )


class PropertyObservation(BaseModel):
    """Individual observed property tagged with its explicit data source."""

    value: str
    source: DataSourceType


class SmartSoilChemistryStatus(BaseModel):
    """Explicit confirmation that chemical soil values are never inferred."""

    nitrogen: None = None
    phosphorus: None = None
    potassium: None = None
    ph: None = None
    ec: None = None
    values_inferred: Literal[False] = False
    note: str


class SmartSoilIdentifyResponse(BaseModel):
    """Conservative preliminary soil texture screening output."""

    preliminary_texture_group: PreliminaryTextureGroup
    texture_source: Literal[DataSourceType.QUESTIONNAIRE_ESTIMATED] = (
        DataSourceType.QUESTIONNAIRE_ESTIMATED
    )
    confidence_level: ConfidenceLevel
    confidence_note: str
    is_laboratory_result: Literal[False] = False
    laboratory_testing_recommended: bool = True
    lab_test_urgency: Literal["standard", "strongly_recommended"]
    reasons: list[str]
    observed_drainage: PropertyObservation
    drainage_note: str | None = None
    reported_soil_colour: PropertyObservation
    soil_colour_note: str
    soil_feel: PropertyObservation
    wet_ribbon: PropertyObservation
    next_steps: list[str]
    chemistry_status: SmartSoilChemistryStatus
    methodology_note: str


class QuestionnaireOption(BaseModel):
    value: str
    label_en: str
    label_hi: str
    hint_en: str | None = None
    hint_hi: str | None = None


class QuestionnaireStep(BaseModel):
    id: str
    order: int
    field: str
    prompt_en: str
    prompt_hi: str
    options: list[QuestionnaireOption]
    has_ribbon_illustration: bool = False


class QuestionnaireResponse(BaseModel):
    version: str
    steps: list[QuestionnaireStep]
    scientific_disclaimer_en: str
    scientific_disclaimer_hi: str
