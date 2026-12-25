"""Pydantic schemas for Module 8: Farm Management & Saved Soil Reports."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import DataSourceType


class FarmLocationPayload(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    source: DataSourceType = DataSourceType.FARMER_REPORTED


class FarmCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    area_hectares: float = Field(..., gt=0, le=100000)
    state: str = Field(default="Madhya Pradesh", min_length=2, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    village: str | None = Field(default=None, max_length=150)
    location: FarmLocationPayload | None = None


class FarmUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    area_hectares: float | None = Field(default=None, gt=0, le=100000)
    state: str | None = Field(default=None, min_length=2, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    village: str | None = Field(default=None, max_length=150)
    location: FarmLocationPayload | None = None


class FarmResponse(BaseModel):
    id: str
    owner_id: str
    name: str
    area_hectares: float
    state: str
    district: str | None = None
    village: str | None = None
    location: FarmLocationPayload | None = None
    created_at_utc: datetime
    updated_at_utc: datetime


class SoilObservationInput(BaseModel):
    property_name: str = Field(..., min_length=1, max_length=64)
    value_text: str = Field(..., min_length=1, max_length=120)
    source: DataSourceType = DataSourceType.FARMER_REPORTED


class SoilMeasurementInput(BaseModel):
    parameter: str = Field(..., min_length=1, max_length=64)
    value_numeric: float
    unit: str = Field(..., min_length=1, max_length=32)
    source: DataSourceType = DataSourceType.LABORATORY_MEASURED
    measured_at_utc: datetime | None = None


class SoilReportCreateRequest(BaseModel):
    farm_id: str
    report_type: Literal["questionnaire", "laboratory", "sensor", "combined"]
    preliminary_texture_group: str | None = Field(default=None, max_length=40)
    texture_source: DataSourceType | None = None
    confidence_level: str | None = Field(default=None, max_length=24)
    is_laboratory_result: bool = False
    lab_name: str | None = Field(default=None, max_length=150)
    notes: str | None = Field(default=None, max_length=2000)
    observations: list[SoilObservationInput] = Field(default_factory=list)
    measurements: list[SoilMeasurementInput] = Field(default_factory=list)


class SoilObservationResponse(SoilObservationInput):
    id: str


class SoilMeasurementResponse(BaseModel):
    id: str
    parameter: str
    value_numeric: float
    unit: str
    source: DataSourceType
    measured_at_utc: datetime


class SoilReportResponse(BaseModel):
    id: str
    farm_id: str
    report_type: str
    preliminary_texture_group: str | None = None
    texture_source: str | None = None
    confidence_level: str | None = None
    is_laboratory_result: bool
    lab_name: str | None = None
    notes: str | None = None
    created_at_utc: datetime
    observations: list[SoilObservationResponse]
    measurements: list[SoilMeasurementResponse]
