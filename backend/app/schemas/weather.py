"""Pydantic schemas for Module 3: Weather Intelligence (Open-Meteo)."""

from datetime import date as DateType, datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field


class AlertSeverity(StrEnum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AlertType(StrEnum):
    HEAVY_RAINFALL = "heavy_rainfall"
    LOW_RAINFALL = "low_rainfall"
    HIGH_TEMPERATURE = "high_temperature"
    UNSUITABLE_SOWING = "unsuitable_sowing"


class WeatherAlert(BaseModel):
    """Advisory alert generated transparently from forecast thresholds."""

    type: AlertType
    severity: AlertSeverity
    title_en: str
    title_hi: str
    message_en: str
    message_hi: str
    date: DateType | None = None


class LocationPreset(BaseModel):
    """Pre-configured district coordinates (initial focus: Madhya Pradesh)."""

    id: str
    name_en: str
    name_hi: str
    state: str
    latitude: float
    longitude: float


class CurrentWeatherData(BaseModel):
    """Current weather snapshot sourced from Open-Meteo."""

    observed_at: str | None = None
    temperature_c: float | None = None
    min_temperature_c: float | None = None
    max_temperature_c: float | None = None
    relative_humidity_pct: float | None = None
    precipitation_mm: float | None = None
    wind_speed_kmh: float | None = None
    weather_code: int | None = None
    condition_en: str
    condition_hi: str


class DailyForecastItem(BaseModel):
    """Single day in the Open-Meteo forecast."""

    date: DateType
    temp_min_c: float | None = None
    temp_max_c: float | None = None
    precipitation_sum_mm: float | None = None
    wind_speed_max_kmh: float | None = None
    weather_code: int | None = None
    condition_en: str
    condition_hi: str


class WeatherCurrentResponse(BaseModel):
    """Response payload for GET /api/v1/weather/current."""

    latitude: float
    longitude: float
    timezone: str
    source: Literal["open_meteo"] = "open_meteo"
    fetched_at_utc: datetime
    current: CurrentWeatherData
    alerts: list[WeatherAlert] = Field(default_factory=list)
    disclaimer_en: str
    disclaimer_hi: str


class WeatherForecastResponse(BaseModel):
    """Response payload for GET /api/v1/weather/forecast."""

    latitude: float
    longitude: float
    timezone: str
    days: int
    source: Literal["open_meteo"] = "open_meteo"
    fetched_at_utc: datetime
    current: CurrentWeatherData
    daily: list[DailyForecastItem]
    total_expected_rainfall_mm: float
    alerts: list[WeatherAlert] = Field(default_factory=list)
    disclaimer_en: str
    disclaimer_hi: str
