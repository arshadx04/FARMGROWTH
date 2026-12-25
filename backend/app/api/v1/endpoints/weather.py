"""Weather Intelligence API endpoints (Module 3, powered by Open-Meteo)."""

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.config import Settings, get_settings
from app.schemas.weather import (
    LocationPreset,
    WeatherCurrentResponse,
    WeatherForecastResponse,
)
from app.services.weather import (
    MP_LOCATION_PRESETS,
    WeatherServiceError,
    fetch_current_weather,
    fetch_weather_forecast,
)

router = APIRouter(prefix="/weather", tags=["Weather"])


@router.get(
    "/locations",
    response_model=list[LocationPreset],
    summary="List reference district coordinates (Madhya Pradesh)",
)
def list_weather_locations() -> list[LocationPreset]:
    """Return preset district coordinates for quick weather lookup prior to Phase 4 farm maps."""
    return MP_LOCATION_PRESETS


@router.get(
    "/current",
    response_model=WeatherCurrentResponse,
    summary="Get current weather conditions for coordinates",
)
async def read_current_weather(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude in decimal degrees"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude in decimal degrees"),
    settings: Settings = Depends(get_settings),
) -> WeatherCurrentResponse:
    """Retrieve live Open-Meteo current weather and near-term advisory alerts."""
    try:
        return await fetch_current_weather(latitude=lat, longitude=lon, settings=settings)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@router.get(
    "/forecast",
    response_model=WeatherForecastResponse,
    summary="Get multi-day weather forecast and rainfall trend",
)
async def read_weather_forecast(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude in decimal degrees"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude in decimal degrees"),
    days: int = Query(7, ge=1, le=14, description="Number of forecast days (1-14)"),
    settings: Settings = Depends(get_settings),
) -> WeatherForecastResponse:
    """Retrieve Open-Meteo daily forecast, expected rainfall total, and advisory alerts."""
    try:
        return await fetch_weather_forecast(
            latitude=lat,
            longitude=lon,
            days=days,
            settings=settings,
        )
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
