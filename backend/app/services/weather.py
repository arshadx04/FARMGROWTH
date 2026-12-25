"""Open-Meteo weather client, WMO code mapping, and transparent alert logic.

Guardrails:
- Never fabricate weather readings or fall back to fake forecast numbers on error.
- Ordinary weather forecasts are explicitly marked as advisory, not guaranteed
  agricultural predictions.
"""

from datetime import date, datetime, timezone
from typing import Any

import httpx

from app.core.config import Settings
from app.schemas.weather import (
    AlertSeverity,
    AlertType,
    CurrentWeatherData,
    DailyForecastItem,
    LocationPreset,
    WeatherAlert,
    WeatherCurrentResponse,
    WeatherForecastResponse,
)

DISCLAIMER_EN = (
    "Weather data is retrieved from Open-Meteo forecasts and provided for decision support only. "
    "Forecasts are not guaranteed agricultural predictions; verify locally before sowing or spraying."
)
DISCLAIMER_HI = (
    "मौसम डेटा Open-Meteo पूर्वानुमान से लिया गया है और केवल निर्णय सहायता के लिए है। "
    "यह गारंटीकृत कृषि भविष्यवाणी नहीं है; बुवाई या छिड़काव से पहले स्थानीय स्थिति की पुष्टि करें।"
)

# Representative Madhya Pradesh district headquarters for Phase 3 quick selection.
MP_LOCATION_PRESETS: list[LocationPreset] = [
    LocationPreset(id="bhopal", name_en="Bhopal", name_hi="भोपाल", state="Madhya Pradesh", latitude=23.2599, longitude=77.4126),
    LocationPreset(id="indore", name_en="Indore", name_hi="इंदौर", state="Madhya Pradesh", latitude=22.7196, longitude=75.8577),
    LocationPreset(id="jabalpur", name_en="Jabalpur", name_hi="जबलपुर", state="Madhya Pradesh", latitude=23.1815, longitude=79.9864),
    LocationPreset(id="gwalior", name_en="Gwalior", name_hi="ग्वालियर", state="Madhya Pradesh", latitude=26.2183, longitude=78.1828),
    LocationPreset(id="ujjain", name_en="Ujjain", name_hi="उज्जैन", state="Madhya Pradesh", latitude=23.1765, longitude=75.7885),
    LocationPreset(id="sagar", name_en="Sagar", name_hi="सागर", state="Madhya Pradesh", latitude=23.8388, longitude=78.7378),
    LocationPreset(id="rewa", name_en="Rewa", name_hi="रीवा", state="Madhya Pradesh", latitude=24.5362, longitude=81.3037),
    LocationPreset(id="narmadapuram", name_en="Narmadapuram", name_hi="नर्मदापुरम", state="Madhya Pradesh", latitude=22.7519, longitude=77.7289),
    LocationPreset(id="chhindwara", name_en="Chhindwara", name_hi="छिंदवाड़ा", state="Madhya Pradesh", latitude=22.0574, longitude=78.9382),
]

# Standard WMO weather interpretation codes mapped to farmer-friendly EN/HI labels.
WMO_CONDITIONS: dict[int, tuple[str, str]] = {
    0: ("Clear sky", "साफ़ आसमान"),
    1: ("Mainly clear", "अधिकतर साफ़"),
    2: ("Partly cloudy", "आंशिक बादल"),
    3: ("Overcast", "घने बादल"),
    45: ("Fog", "कोहरा"),
    48: ("Depositing rime fog", "घना कोहरा"),
    51: ("Light drizzle", "हल्की फुहार"),
    53: ("Moderate drizzle", "मध्यम फुहार"),
    55: ("Dense drizzle", "तेज़ फुहार"),
    61: ("Slight rain", "हल्की बारिश"),
    63: ("Moderate rain", "मध्यम बारिश"),
    65: ("Heavy rain", "भारी बारिश"),
    71: ("Light snow", "हल्की बर्फबारी"),
    73: ("Moderate snow", "मध्यम बर्फबारी"),
    75: ("Heavy snow", "भारी बर्फबारी"),
    80: ("Slight rain showers", "हल्की बौछारें"),
    81: ("Moderate rain showers", "मध्यम बौछारें"),
    82: ("Violent rain showers", "तेज़ बौछारें"),
    95: ("Thunderstorm", "गरज-चमक के साथ तूफ़ान"),
    96: ("Thunderstorm with slight hail", "ओलावृष्टि के साथ हल्का तूफ़ान"),
    99: ("Thunderstorm with heavy hail", "भारी ओलावृष्टि के साथ तूफ़ान"),
}


class WeatherServiceError(Exception):
    """Raised when the upstream weather provider fails or returns invalid data."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


def describe_weather_code(code: int | None) -> tuple[str, str]:
    """Return (condition_en, condition_hi) for a WMO weather code."""
    if code is None:
        return ("Unknown", "अज्ञात")
    return WMO_CONDITIONS.get(code, (f"Weather code {code}", f"मौसम कोड {code}"))


def evaluate_weather_alerts(daily: list[DailyForecastItem]) -> list[WeatherAlert]:
    """Generate transparent, threshold-based advisory alerts from forecast data."""
    alerts: list[WeatherAlert] = []
    if not daily:
        return alerts

    max_rain_day = max(daily, key=lambda d: d.precipitation_sum_mm or 0.0)
    max_rain = max_rain_day.precipitation_sum_mm or 0.0
    total_rain = sum(d.precipitation_sum_mm or 0.0 for d in daily)
    max_temp_day = max(daily, key=lambda d: d.temp_max_c if d.temp_max_c is not None else -999.0)
    max_temp = max_temp_day.temp_max_c
    max_wind_day = max(daily, key=lambda d: d.wind_speed_max_kmh or 0.0)
    max_wind = max_wind_day.wind_speed_max_kmh or 0.0

    if max_rain >= 35.0:
        alerts.append(
            WeatherAlert(
                type=AlertType.HEAVY_RAINFALL,
                severity=AlertSeverity.CRITICAL if max_rain >= 65.0 else AlertSeverity.WARNING,
                title_en="Heavy rainfall expected",
                title_hi="भारी बारिश की संभावना",
                message_en=(
                    f"Around {max_rain:.1f} mm of rainfall is forecast on {max_rain_day.date.isoformat()}. "
                    "Check field drainage channels and delay chemical spraying."
                ),
                message_hi=(
                    f"{max_rain_day.date.isoformat()} को लगभग {max_rain:.1f} मिमी बारिश का अनुमान है। "
                    "खेत की जल निकासी जाँचें और छिड़काव स्थगित करें।"
                ),
                date=max_rain_day.date,
            )
        )
    elif len(daily) >= 5 and total_rain < 5.0:
        alerts.append(
            WeatherAlert(
                type=AlertType.LOW_RAINFALL,
                severity=AlertSeverity.INFO,
                title_en="Low rainfall expected",
                title_hi="कम बारिश की संभावना",
                message_en=(
                    f"Only {total_rain:.1f} mm total rainfall is forecast over the next {len(daily)} days. "
                    "Plan irrigation if soil moisture is low."
                ),
                message_hi=(
                    f"अगले {len(daily)} दिनों में केवल {total_rain:.1f} मिमी बारिश का अनुमान है। "
                    "यदि मिट्टी में नमी कम हो तो सिंचाई की योजना बनाएँ।"
                ),
            )
        )

    if max_temp is not None and max_temp >= 38.0:
        alerts.append(
            WeatherAlert(
                type=AlertType.HIGH_TEMPERATURE,
                severity=AlertSeverity.CRITICAL if max_temp >= 42.0 else AlertSeverity.WARNING,
                title_en="High-temperature conditions",
                title_hi="उच्च तापमान की स्थिति",
                message_en=(
                    f"Daytime temperature may reach {max_temp:.1f}°C on {max_temp_day.date.isoformat()}. "
                    "Avoid midday sowing and monitor young seedlings for heat stress."
                ),
                message_hi=(
                    f"{max_temp_day.date.isoformat()} को अधिकतम तापमान {max_temp:.1f}°C तक पहुँच सकता है। "
                    "दोपहर में बुवाई से बचें और नन्हें पौधों की नमी पर ध्यान दें।"
                ),
                date=max_temp_day.date,
            )
        )

    # Sowing suitability advisory based on extreme rain, wind, or heat in near term.
    near_term = daily[:3]
    unsuitable_day = next(
        (
            d
            for d in near_term
            if (d.precipitation_sum_mm or 0.0) >= 50.0
            or (d.wind_speed_max_kmh or 0.0) >= 35.0
            or (d.temp_max_c is not None and d.temp_max_c >= 40.0)
        ),
        None,
    )
    if unsuitable_day is not None:
        alerts.append(
            WeatherAlert(
                type=AlertType.UNSUITABLE_SOWING,
                severity=AlertSeverity.WARNING,
                title_en="Potentially unsuitable sowing weather",
                title_hi="बुवाई के लिए संभावित प्रतिकूल मौसम",
                message_en=(
                    f"Forecast conditions around {unsuitable_day.date.isoformat()} "
                    f"(rain: {(unsuitable_day.precipitation_sum_mm or 0.0):.1f} mm, "
                    f"wind: {max_wind:.1f} km/h max) may hamper seedbed preparation or germination."
                ),
                message_hi=(
                    f"{unsuitable_day.date.isoformat()} के आसपास मौसम की स्थिति "
                    f"(वर्षा: {(unsuitable_day.precipitation_sum_mm or 0.0):.1f} मिमी) "
                    "बुवाई और अंकुरण को प्रभावित कर सकती है।"
                ),
                date=unsuitable_day.date,
            )
        )

    return alerts


def _parse_open_meteo_payload(
    raw: dict[str, Any],
    requested_days: int,
) -> tuple[str, CurrentWeatherData, list[DailyForecastItem]]:
    """Validate and map the Open-Meteo JSON response into typed schemas."""
    current_raw = raw.get("current")
    daily_raw = raw.get("daily")
    if not isinstance(current_raw, dict) or not isinstance(daily_raw, dict):
        raise WeatherServiceError("Weather provider returned an incomplete payload.", status_code=502)

    dates = daily_raw.get("time") or []
    t_min_list = daily_raw.get("temperature_2m_min") or []
    t_max_list = daily_raw.get("temperature_2m_max") or []
    rain_list = daily_raw.get("precipitation_sum") or []
    wind_list = daily_raw.get("wind_speed_10m_max") or []
    code_list = daily_raw.get("weather_code") or []

    daily_items: list[DailyForecastItem] = []
    for idx, iso_date in enumerate(dates[:requested_days]):
        code = int(code_list[idx]) if idx < len(code_list) and code_list[idx] is not None else None
        cond_en, cond_hi = describe_weather_code(code)
        daily_items.append(
            DailyForecastItem(
                date=date.fromisoformat(str(iso_date)),
                temp_min_c=float(t_min_list[idx]) if idx < len(t_min_list) and t_min_list[idx] is not None else None,
                temp_max_c=float(t_max_list[idx]) if idx < len(t_max_list) and t_max_list[idx] is not None else None,
                precipitation_sum_mm=float(rain_list[idx]) if idx < len(rain_list) and rain_list[idx] is not None else None,
                wind_speed_max_kmh=float(wind_list[idx]) if idx < len(wind_list) and wind_list[idx] is not None else None,
                weather_code=code,
                condition_en=cond_en,
                condition_hi=cond_hi,
            )
        )

    curr_code = int(current_raw["weather_code"]) if current_raw.get("weather_code") is not None else None
    curr_cond_en, curr_cond_hi = describe_weather_code(curr_code)
    today = daily_items[0] if daily_items else None

    current = CurrentWeatherData(
        observed_at=current_raw.get("time"),
        temperature_c=float(current_raw["temperature_2m"]) if current_raw.get("temperature_2m") is not None else None,
        min_temperature_c=today.temp_min_c if today else None,
        max_temperature_c=today.temp_max_c if today else None,
        relative_humidity_pct=(
            float(current_raw["relative_humidity_2m"])
            if current_raw.get("relative_humidity_2m") is not None
            else None
        ),
        precipitation_mm=(
            float(current_raw["precipitation"])
            if current_raw.get("precipitation") is not None
            else None
        ),
        wind_speed_kmh=(
            float(current_raw["wind_speed_10m"])
            if current_raw.get("wind_speed_10m") is not None
            else None
        ),
        weather_code=curr_code,
        condition_en=curr_cond_en,
        condition_hi=curr_cond_hi,
    )

    tz = str(raw.get("timezone") or "auto")
    return tz, current, daily_items


async def _request_open_meteo(
    latitude: float,
    longitude: float,
    days: int,
    settings: Settings,
) -> dict[str, Any]:
    url = f"{settings.open_meteo_base_url.rstrip('/')}/forecast"
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max",
        "forecast_days": days,
        "timezone": "auto",
    }

    try:
        async with httpx.AsyncClient(timeout=settings.weather_request_timeout_seconds) as client:
            response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        raise WeatherServiceError("Open-Meteo weather request timed out.", status_code=504) from exc
    except httpx.HTTPError as exc:
        raise WeatherServiceError(f"Unable to reach Open-Meteo API: {exc}", status_code=502) from exc

    if response.status_code >= 400:
        raise WeatherServiceError(
            f"Open-Meteo returned HTTP {response.status_code}.",
            status_code=502,
        )

    try:
        data = response.json()
    except ValueError as exc:
        raise WeatherServiceError("Open-Meteo returned invalid JSON.", status_code=502) from exc

    if not isinstance(data, dict):
        raise WeatherServiceError("Open-Meteo returned unexpected data format.", status_code=502)
    return data


async def fetch_current_weather(
    latitude: float,
    longitude: float,
    settings: Settings,
) -> WeatherCurrentResponse:
    """Fetch current weather + today's min/max and near-term alerts."""
    raw = await _request_open_meteo(latitude=latitude, longitude=longitude, days=3, settings=settings)
    tz, current, daily = _parse_open_meteo_payload(raw, requested_days=3)
    return WeatherCurrentResponse(
        latitude=latitude,
        longitude=longitude,
        timezone=tz,
        fetched_at_utc=datetime.now(timezone.utc),
        current=current,
        alerts=evaluate_weather_alerts(daily),
        disclaimer_en=DISCLAIMER_EN,
        disclaimer_hi=DISCLAIMER_HI,
    )


async def fetch_weather_forecast(
    latitude: float,
    longitude: float,
    days: int,
    settings: Settings,
) -> WeatherForecastResponse:
    """Fetch current conditions, multi-day forecast, rainfall total, and alerts."""
    raw = await _request_open_meteo(latitude=latitude, longitude=longitude, days=days, settings=settings)
    tz, current, daily = _parse_open_meteo_payload(raw, requested_days=days)
    total_rain = round(sum(d.precipitation_sum_mm or 0.0 for d in daily), 2)
    return WeatherForecastResponse(
        latitude=latitude,
        longitude=longitude,
        timezone=tz,
        days=len(daily),
        fetched_at_utc=datetime.now(timezone.utc),
        current=current,
        daily=daily,
        total_expected_rainfall_mm=total_rain,
        alerts=evaluate_weather_alerts(daily),
        disclaimer_en=DISCLAIMER_EN,
        disclaimer_hi=DISCLAIMER_HI,
    )
