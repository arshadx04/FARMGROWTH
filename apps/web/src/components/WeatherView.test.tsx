import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WeatherView } from "./WeatherView";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("WeatherView", () => {
  it("renders forecast metrics and advisory alerts from backend API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url.includes("/weather/locations")) {
          return Promise.resolve({
            ok: true,
            json: async () => [
              {
                id: "bhopal",
                name_en: "Bhopal",
                name_hi: "भोपाल",
                state: "Madhya Pradesh",
                latitude: 23.2599,
                longitude: 77.4126,
              },
            ],
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            latitude: 23.2599,
            longitude: 77.4126,
            timezone: "Asia/Kolkata",
            days: 2,
            source: "open_meteo",
            fetched_at_utc: "2026-12-25T12:00:00Z",
            total_expected_rainfall_mm: 42.5,
            current: {
              observed_at: "2026-12-25T12:00",
              temperature_c: 27.5,
              min_temperature_c: 18.0,
              max_temperature_c: 31.0,
              relative_humidity_pct: 64,
              precipitation_mm: 1.5,
              wind_speed_kmh: 12.0,
              weather_code: 61,
              condition_en: "Slight rain",
              condition_hi: "हल्की बारिश",
            },
            daily: [
              {
                date: "2026-12-25",
                temp_min_c: 18.0,
                temp_max_c: 31.0,
                precipitation_sum_mm: 42.5,
                wind_speed_max_kmh: 20.0,
                weather_code: 63,
                condition_en: "Moderate rain",
                condition_hi: "मध्यम बारिश",
              },
            ],
            alerts: [
              {
                type: "heavy_rainfall",
                severity: "warning",
                title_en: "Heavy rainfall expected",
                title_hi: "भारी बारिश की संभावना",
                message_en: "Check field drainage channels.",
                message_hi: "खेत की जल निकासी जाँचें।",
                date: "2026-12-25",
              },
            ],
            disclaimer_en: "Forecasts are not guaranteed agricultural predictions.",
            disclaimer_hi: "यह गारंटीकृत कृषि भविष्यवाणी नहीं है।",
          }),
        });
      }),
    );

    render(<WeatherView language="en" />);
    await waitFor(() => expect(screen.getByText("27.5°C")).toBeInTheDocument());
    expect(screen.getByText("Heavy rainfall expected")).toBeInTheDocument();
    expect(screen.getByText("42.5 mm")).toBeInTheDocument();
  });

  it("shows honest error state when weather API fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Weather API down")));
    render(<WeatherView language="en" />);
    await waitFor(() => expect(screen.getByText("Weather API down")).toBeInTheDocument());
  });
});
