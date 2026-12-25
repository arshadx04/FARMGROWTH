"""Unit and API tests for Module 3: Weather Intelligence (Open-Meteo)."""

from datetime import date
from typing import Any

import httpx
from fastapi.testclient import TestClient

from app.main import create_app
from app.schemas.weather import AlertType, DailyForecastItem
from app.services import weather as weather_service


def _client() -> TestClient:
    return TestClient(create_app())


def _sample_open_meteo_payload(rain_day0: float = 2.0, max_temp_day0: float = 31.0) -> dict[str, Any]:
    return {
        "latitude": 23.26,
        "longitude": 77.41,
        "timezone": "Asia/Kolkata",
        "current": {
            "time": "2026-12-25T12:00",
            "temperature_2m": 26.4,
            "relative_humidity_2m": 58,
            "precipitation": 0.0,
            "wind_speed_10m": 11.2,
            "weather_code": 2,
        },
        "daily": {
            "time": [
                "2026-12-25",
                "2026-12-26",
                "2026-12-27",
                "2026-12-28",
                "2026-12-29",
            ],
            "weather_code": [2, 3, 61, 1, 0],
            "temperature_2m_max": [max_temp_day0, 30.0, 28.5, 29.0, 30.2],
            "temperature_2m_min": [16.5, 17.0, 16.0, 15.8, 16.1],
            "precipitation_sum": [rain_day0, 1.5, 4.0, 0.0, 0.0],
            "wind_speed_10m_max": [14.0, 18.0, 22.0, 12.0, 10.0],
        },
    }


def test_list_weather_locations_returns_mp_presets() -> None:
    response = _client().get("/api/v1/weather/locations")
    assert response.status_code == 200
    items = response.json()
    assert len(items) >= 5
    names = {item["name_en"] for item in items}
    assert {"Bhopal", "Indore", "Jabalpur"}.issubset(names)


def test_weather_query_validation_rejects_invalid_coordinates_and_days() -> None:
    client = _client()
    assert client.get("/api/v1/weather/current?lat=120&lon=77.4").status_code == 422
    assert client.get("/api/v1/weather/current?lat=23.2&lon=200").status_code == 422
    assert client.get("/api/v1/weather/forecast?lat=23.2&lon=77.4&days=30").status_code == 422


def test_describe_weather_code_maps_known_and_unknown_codes() -> None:
    assert weather_service.describe_weather_code(0) == ("Clear sky", "साफ़ आसमान")
    assert weather_service.describe_weather_code(None) == ("Unknown", "अज्ञात")
    assert weather_service.describe_weather_code(999)[0] == "Weather code 999"


def test_evaluate_weather_alerts_detects_all_advisory_types() -> None:
    heavy_hot = [
        DailyForecastItem(
            date=date(2026, 7, 10),
            temp_min_c=26.0,
            temp_max_c=41.0,
            precipitation_sum_mm=70.0,
            wind_speed_max_kmh=40.0,
            weather_code=65,
            condition_en="Heavy rain",
            condition_hi="भारी बारिश",
        )
    ]
    alert_types = {a.type for a in weather_service.evaluate_weather_alerts(heavy_hot)}
    assert AlertType.HEAVY_RAINFALL in alert_types
    assert AlertType.HIGH_TEMPERATURE in alert_types
    assert AlertType.UNSUITABLE_SOWING in alert_types

    dry_week = [
        DailyForecastItem(
            date=date(2026, 12, d),
            temp_min_c=14.0,
            temp_max_c=28.0,
            precipitation_sum_mm=0.0,
            wind_speed_max_kmh=10.0,
            weather_code=0,
            condition_en="Clear sky",
            condition_hi="साफ़ आसमान",
        )
        for d in range(1, 6)
    ]
    dry_alerts = weather_service.evaluate_weather_alerts(dry_week)
    assert [a.type for a in dry_alerts] == [AlertType.LOW_RAINFALL]


def test_current_and_forecast_endpoints_parse_open_meteo_response(monkeypatch: Any) -> None:
    async def fake_request(latitude: float, longitude: float, days: int, settings: Any) -> dict[str, Any]:
        return _sample_open_meteo_payload(rain_day0=2.0, max_temp_day0=31.0)

    monkeypatch.setattr(weather_service, "_request_open_meteo", fake_request)
    client = _client()

    current_res = client.get("/api/v1/weather/current?lat=23.2599&lon=77.4126")
    assert current_res.status_code == 200
    curr = current_res.json()
    assert curr["source"] == "open_meteo"
    assert curr["current"]["temperature_c"] == 26.4
    assert curr["current"]["condition_en"] == "Partly cloudy"
    assert "not guaranteed" in curr["disclaimer_en"].lower()

    forecast_res = client.get("/api/v1/weather/forecast?lat=23.2599&lon=77.4126&days=5")
    assert forecast_res.status_code == 200
    fc = forecast_res.json()
    assert fc["days"] == 5
    assert len(fc["daily"]) == 5
    assert fc["total_expected_rainfall_mm"] == 7.5


def test_open_meteo_timeout_returns_504_without_fake_data(monkeypatch: Any) -> None:
    class TimeoutClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            pass

        async def __aenter__(self) -> "TimeoutClient":
            return self

        async def __aexit__(self, *args: Any) -> None:
            return None

        async def get(self, *args: Any, **kwargs: Any) -> Any:
            raise httpx.TimeoutException("timed out")

    monkeypatch.setattr(weather_service.httpx, "AsyncClient", TimeoutClient)
    response = _client().get("/api/v1/weather/current?lat=23.2599&lon=77.4126")
    assert response.status_code == 504
    body = response.json()
    assert body["error"]["code"] == "http_504"
    assert "timed out" in body["error"]["message"].lower()


def test_open_meteo_incomplete_payload_returns_502(monkeypatch: Any) -> None:
    async def fake_bad_request(latitude: float, longitude: float, days: int, settings: Any) -> dict[str, Any]:
        return {"unexpected": True}

    monkeypatch.setattr(weather_service, "_request_open_meteo", fake_bad_request)
    response = _client().get("/api/v1/weather/forecast?lat=23.2599&lon=77.4126&days=7")
    assert response.status_code == 502
    assert response.json()["error"]["code"] == "http_502"
