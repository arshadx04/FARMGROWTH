import {
  AlertTriangle,
  CloudRain,
  CloudSun,
  Droplets,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  fetchWeatherForecast,
  fetchWeatherLocations,
  type LocationPreset,
  type SelectedCropPlan,
  type WeatherForecastResponse,
} from "../lib/api";
import type { Language } from "../lib/i18n";

interface WeatherViewProps {
  language: Language;
  selectedCropPlan?: SelectedCropPlan | null;
  onClearCropPlan?: () => void;
}

const DEFAULT_COORDS = { lat: 23.2599, lon: 77.4126 }; // Bhopal, MP

function formatValue(value: number | null | undefined, unit: string): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(1)}${unit}`;
}

export function WeatherView({ language, selectedCropPlan = null, onClearCropPlan }: WeatherViewProps) {
  const [locations, setLocations] = useState<LocationPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("bhopal");
  const [latInput, setLatInput] = useState<string>(String(DEFAULT_COORDS.lat));
  const [lonInput, setLonInput] = useState<string>(String(DEFAULT_COORDS.lon));
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [forecast, setForecast] = useState<WeatherForecastResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchWeatherLocations(controller.signal)
      .then((items) => setLocations(items))
      .catch(() => {
        /* Custom lat/lon entry remains usable even if presets fail to load. */
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedCropPlan?.farm_district || locations.length === 0) return;
    const wanted = selectedCropPlan.farm_district.trim().toLocaleLowerCase();
    const match = locations.find((location) => location.name_en.trim().toLocaleLowerCase() === wanted || location.id.trim().toLocaleLowerCase() === wanted);
    if (match) handlePresetChange(match.id);
  }, [selectedCropPlan, locations]);

  const loadForecast = useCallback(async (lat: number, lon: number, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeatherForecast(lat, lon, 7, signal);
      setForecast(data);
    } catch (err) {
      if (signal?.aborted) return;
      setForecast(null);
      setError(
        err instanceof Error ? err.message : "Unable to retrieve weather forecast right now.",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadForecast(coords.lat, coords.lon, controller.signal);
    return () => controller.abort();
  }, [coords, loadForecast]);

  const handlePresetChange = (id: string) => {
    setSelectedPresetId(id);
    setGeoNotice(null);
    const preset = locations.find((l) => l.id === id);
    if (preset) {
      setLatInput(String(preset.latitude));
      setLonInput(String(preset.longitude));
      setCoords({ lat: preset.latitude, lon: preset.longitude });
    }
  };

  const handleApplyCoords = () => {
    const lat = Number(latInput);
    const lon = Number(lonInput);
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setError(
        language === "hi"
          ? "कृपया सही अक्षांश (-90 से 90) और देशांतर (-180 से 180) दर्ज करें।"
          : "Please enter valid latitude (-90 to 90) and longitude (-180 to 180).",
      );
      return;
    }
    setSelectedPresetId("custom");
    setGeoNotice(null);
    setCoords({ lat, lon });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoNotice(
        language === "hi"
          ? "इस ब्राउज़र में स्थान सुविधा उपलब्ध नहीं है।"
          : "Geolocation is not supported in this browser.",
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setSelectedPresetId("custom");
        setLatInput(String(lat));
        setLonInput(String(lon));
        setGeoNotice(null);
        setCoords({ lat, lon });
      },
      () => {
        setGeoNotice(
          language === "hi"
            ? "स्थान की अनुमति नहीं मिली। कृपया ज़िला चुनें या निर्देशांक दर्ज करें।"
            : "Location permission denied. Choose a district or enter coordinates manually.",
        );
      },
    );
  };

  const t =
    language === "hi"
      ? {
          title: "मौसम बुद्धिमत्ता (Open-Meteo)",
          subtitle: "अपने क्षेत्र के लिए वर्तमान मौसम, 7-दिवसीय पूर्वानुमान और कृषि अलर्ट देखें।",
          districtLabel: "ज़िला (मध्य प्रदेश)",
          customOption: "कस्टम निर्देशांक",
          latLabel: "अक्षांश",
          lonLabel: "देशांतर",
          apply: "अपडेट करें",
          useLocation: "मेरा स्थान",
          loading: "मौसम पूर्वानुमान लोड हो रहा है…",
          retry: "पुनः प्रयास करें",
          currentTemp: "वर्तमान तापमान",
          minMax: "न्यूनतम / अधिकतम",
          humidity: "नमी",
          rainfall: "वर्तमान वर्षा",
          wind: "हवा की गति",
          totalRain: "7-दिन कुल अपेक्षित वर्षा",
          alertsTitle: "मौसम सलाहकार अलर्ट",
          noAlerts: "अगले 7 दिनों में कोई गंभीर मौसम अलर्ट नहीं है।",
          tempTrendTitle: "7-दिवसीय तापमान रुझान (°C)",
          rainTrendTitle: "अपेक्षित दैनिक वर्षा (मिमी)",
          maxLabel: "अधिकतम",
          minLabel: "न्यूनतम",
          rainLabel: "वर्षा (मिमी)",
          sourceLabel: "स्रोत",
        }
      : {
          title: "Weather Intelligence (Open-Meteo)",
          subtitle: "Current conditions, 7-day forecast trends, and advisory alerts for your farm coordinates.",
          districtLabel: "District (Madhya Pradesh)",
          customOption: "Custom coordinates",
          latLabel: "Latitude",
          lonLabel: "Longitude",
          apply: "Update",
          useLocation: "Use My Location",
          loading: "Loading weather forecast…",
          retry: "Retry",
          currentTemp: "Current Temperature",
          minMax: "Min / Max Today",
          humidity: "Humidity",
          rainfall: "Current Rainfall",
          wind: "Wind Speed",
          totalRain: "7-Day Expected Rain",
          alertsTitle: "Advisory Weather Alerts",
          noAlerts: "No significant weather alerts for the next 7 days.",
          tempTrendTitle: "7-Day Temperature Trend (°C)",
          rainTrendTitle: "Expected Daily Rainfall (mm)",
          maxLabel: "Max °C",
          minLabel: "Min °C",
          rainLabel: "Rainfall (mm)",
          sourceLabel: "Source",
        };

  const chartData =
    forecast?.daily.map((d) => ({
      day: d.date.slice(5),
      tempMin: d.temp_min_c,
      tempMax: d.temp_max_c,
      rain: d.precipitation_sum_mm ?? 0,
    })) ?? [];

  return (
    <div className="space-y-6">
      {selectedCropPlan && (
        <section className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-agri-300 bg-agri-100/60 p-4 sm:p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-agri-700">{language === "hi" ? "आपकी चुनी हुई फसल योजना" : "Your selected crop plan"}</p>
            <h2 className="mt-1 text-lg font-bold text-forest-900">{language === "hi" ? selectedCropPlan.crop_name_hi : selectedCropPlan.crop_name_en}</h2>
            <p className="mt-1 text-sm text-forest-900/75">
              {language === "hi" ? `मौसम: ${selectedCropPlan.season} · मिट्टी: ${selectedCropPlan.soil_texture_group.replaceAll("_", " ")}${selectedCropPlan.farm_name ? ` · खेत: ${selectedCropPlan.farm_name}` : ""}` : `Season: ${selectedCropPlan.season} · Soil: ${selectedCropPlan.soil_texture_group.replaceAll("_", " ")}${selectedCropPlan.farm_name ? ` · Farm: ${selectedCropPlan.farm_name}` : ""}`}
            </p>
            <p className="mt-2 text-xs text-forest-900/65">{language === "hi" ? "नीचे का पूर्वानुमान आपके चुने स्थान के सामान्य मौसम को दिखाता है; यह फसल-विशिष्ट उपज या बुवाई की गारंटी नहीं है।" : "The forecast below shows general weather for the chosen location. It is not a crop-specific yield or planting guarantee."}</p>
          </div>
          {onClearCropPlan && <button type="button" onClick={onClearCropPlan} className="rounded-lg border border-agri-700/25 bg-white px-3 py-2 text-xs font-semibold text-forest-900">{language === "hi" ? "योजना हटाएँ" : "Clear plan"}</button>}
        </section>
      )}
      {/* Location controls */}
      <section className="rounded-2xl bg-warm-white border border-sand-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-forest-900">{t.title}</h2>
          <p className="text-sm text-forest-900/75">{t.subtitle}</p>
        </div>

        <div className="grid gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-4 space-y-1">
            <label className="block text-xs font-semibold text-forest-900/80" htmlFor="mp-district">
              {t.districtLabel}
            </label>
            <select
              id="mp-district"
              value={selectedPresetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full rounded-xl border border-sand-200 bg-cream/60 px-3 py-2 text-sm text-forest-900"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {language === "hi" ? loc.name_hi : loc.name_en} ({loc.state})
                </option>
              ))}
              <option value="custom">{t.customOption}</option>
            </select>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-semibold text-forest-900/80" htmlFor="lat-input">
              {t.latLabel}
            </label>
            <input
              id="lat-input"
              type="number"
              step="0.0001"
              value={latInput}
              onChange={(e) => setLatInput(e.target.value)}
              className="w-full rounded-xl border border-sand-200 bg-warm-white px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block text-xs font-semibold text-forest-900/80" htmlFor="lon-input">
              {t.lonLabel}
            </label>
            <input
              id="lon-input"
              type="number"
              step="0.0001"
              value={lonInput}
              onChange={(e) => setLonInput(e.target.value)}
              className="w-full rounded-xl border border-sand-200 bg-warm-white px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleApplyCoords}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-4 py-2 text-sm font-medium text-warm-white hover:bg-forest-800"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t.apply}</span>
            </button>
            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-warm-white px-3.5 py-2 text-sm font-medium text-forest-900 hover:bg-cream"
            >
              <MapPin className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>{t.useLocation}</span>
            </button>
          </div>
        </div>

        {geoNotice && <p className="text-xs text-earth-700">{geoNotice}</p>}
      </section>

      {loading && (
        <div className="rounded-2xl bg-warm-white border border-sand-200 p-8 flex items-center gap-3 text-sm text-forest-900">
          <Loader2 className="h-5 w-5 animate-spin text-sky-600" aria-hidden="true" />
          <span>{t.loading}</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl bg-warm-white border border-earth-700/30 p-6 space-y-3">
          <div className="flex items-start gap-2.5 text-earth-700">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadForecast(coords.lat, coords.lon)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-4 py-2 text-sm font-medium text-warm-white hover:bg-forest-800"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t.retry}</span>
          </button>
        </div>
      )}

      {!loading && forecast && (
        <>
          {/* Current condition cards */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl bg-sky-100/70 border border-sky-400/30 p-5 space-y-1">
              <div className="flex items-center justify-between text-sky-600">
                <span className="text-xs font-semibold">{t.currentTemp}</span>
                <Thermometer className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="text-3xl font-bold text-forest-900">
                {formatValue(forecast.current.temperature_c, "°C")}
              </p>
              <p className="text-xs text-forest-900/75">
                {language === "hi"
                  ? forecast.current.condition_hi
                  : forecast.current.condition_en}
              </p>
            </div>

            <div className="rounded-2xl bg-warm-white border border-sand-200 p-5 space-y-1">
              <div className="flex items-center justify-between text-earth-700">
                <span className="text-xs font-semibold">{t.minMax}</span>
                <CloudSun className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-forest-900">
                {formatValue(forecast.current.min_temperature_c, "°")} /{" "}
                {formatValue(forecast.current.max_temperature_c, "°C")}
              </p>
              <p className="text-xs text-forest-900/65">{forecast.timezone}</p>
            </div>

            <div className="rounded-2xl bg-warm-white border border-sand-200 p-5 space-y-1">
              <div className="flex items-center justify-between text-sky-600">
                <span className="text-xs font-semibold">{t.humidity}</span>
                <Droplets className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-forest-900">
                {formatValue(forecast.current.relative_humidity_pct, "%")}
              </p>
              <p className="text-xs text-forest-900/65">
                {t.rainfall}: {formatValue(forecast.current.precipitation_mm, " mm")}
              </p>
            </div>

            <div className="rounded-2xl bg-warm-white border border-sand-200 p-5 space-y-1">
              <div className="flex items-center justify-between text-agri-700">
                <span className="text-xs font-semibold">{t.wind}</span>
                <Wind className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-forest-900">
                {formatValue(forecast.current.wind_speed_kmh, " km/h")}
              </p>
            </div>

            <div className="rounded-2xl bg-warm-white border border-sand-200 p-5 space-y-1 sm:col-span-2">
              <div className="flex items-center justify-between text-sky-600">
                <span className="text-xs font-semibold">{t.totalRain}</span>
                <CloudRain className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="text-2xl font-bold text-forest-900">
                {forecast.total_expected_rainfall_mm.toFixed(1)} mm
              </p>
              <p className="text-xs text-forest-900/65">
                {t.sourceLabel}: Open-Meteo ({forecast.latitude.toFixed(2)},{" "}
                {forecast.longitude.toFixed(2)})
              </p>
            </div>
          </section>

          {/* Weather Alerts */}
          <section className="rounded-2xl bg-warm-white border border-sand-200 p-5 sm:p-6 space-y-3">
            <h3 className="text-base font-semibold text-forest-900">{t.alertsTitle}</h3>
            {forecast.alerts.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-agri-100/70 p-3 text-sm text-forest-900">
                <Info className="h-4 w-4 text-agri-700 shrink-0" aria-hidden="true" />
                <span>{t.noAlerts}</span>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {forecast.alerts.map((alert) => (
                  <div
                    key={`${alert.type}-${alert.date ?? "range"}`}
                    className={`rounded-xl border p-4 space-y-1 ${
                      alert.severity === "critical"
                        ? "border-red-300 bg-red-50 text-red-950"
                        : alert.severity === "warning"
                          ? "border-earth-700/30 bg-earth-100/70 text-forest-950"
                          : "border-sky-400/40 bg-sky-100/60 text-forest-950"
                    }`}
                  >
                    <p className="text-sm font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{language === "hi" ? alert.title_hi : alert.title_en}</span>
                    </p>
                    <p className="text-xs leading-relaxed opacity-90">
                      {language === "hi" ? alert.message_hi : alert.message_en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Forecast Charts */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl bg-warm-white border border-sand-200 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-forest-900">{t.tempTrendTitle}</h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="tempMax"
                      name={t.maxLabel}
                      stroke="#7f5539"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="tempMin"
                      name={t.minLabel}
                      stroke="#2e7da8"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-warm-white border border-sand-200 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-forest-900">{t.rainTrendTitle}</h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar
                      dataKey="rain"
                      name={t.rainLabel}
                      fill="#5fa8d3"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <p className="text-xs text-forest-900/70">
            {language === "hi" ? forecast.disclaimer_hi : forecast.disclaimer_en}
          </p>
        </>
      )}
    </div>
  );
}
