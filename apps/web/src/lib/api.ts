export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  timestamp_utc: string;
  phase: string;
}

export type DataSourceType =
  | "farmer_reported"
  | "questionnaire_estimated"
  | "sensor_measured"
  | "laboratory_measured";

export interface QuestionnaireOption {
  value: string;
  label_en: string;
  label_hi: string;
  hint_en?: string | null;
  hint_hi?: string | null;
}

export interface QuestionnaireStep {
  id: string;
  order: number;
  field: "soil_feel" | "wet_ribbon" | "drainage" | "soil_colour";
  prompt_en: string;
  prompt_hi: string;
  options: QuestionnaireOption[];
  has_ribbon_illustration: boolean;
}

export interface QuestionnaireResponse {
  version: string;
  steps: QuestionnaireStep[];
  scientific_disclaimer_en: string;
  scientific_disclaimer_hi: string;
}

export interface SmartSoilIdentifyRequest {
  soil_feel: string;
  wet_ribbon: string;
  drainage: string;
  soil_colour: string;
}

export interface PropertyObservation {
  value: string;
  source: DataSourceType;
}

export interface SmartSoilIdentifyResponse {
  preliminary_texture_group: "sandy" | "loamy" | "clay_rich" | "silt_rich" | "uncertain";
  texture_source: "questionnaire_estimated";
  confidence_level: "low" | "moderate" | "high";
  confidence_note: string;
  is_laboratory_result: false;
  laboratory_testing_recommended: boolean;
  lab_test_urgency: "standard" | "strongly_recommended";
  reasons: string[];
  observed_drainage: PropertyObservation;
  drainage_note: string | null;
  reported_soil_colour: PropertyObservation;
  soil_colour_note: string;
  soil_feel: PropertyObservation;
  wet_ribbon: PropertyObservation;
  next_steps: string[];
  chemistry_status: {
    nitrogen: null;
    phosphorus: null;
    potassium: null;
    ph: null;
    ec: null;
    values_inferred: false;
    note: string;
  };
  methodology_note: string;
}

export interface LocationPreset {
  id: string;
  name_en: string;
  name_hi: string;
  state: string;
  latitude: number;
  longitude: number;
}

export interface WeatherAlert {
  type: "heavy_rainfall" | "low_rainfall" | "high_temperature" | "unsuitable_sowing";
  severity: "info" | "warning" | "critical";
  title_en: string;
  title_hi: string;
  message_en: string;
  message_hi: string;
  date: string | null;
}

export interface CurrentWeatherData {
  observed_at: string | null;
  temperature_c: number | null;
  min_temperature_c: number | null;
  max_temperature_c: number | null;
  relative_humidity_pct: number | null;
  precipitation_mm: number | null;
  wind_speed_kmh: number | null;
  weather_code: number | null;
  condition_en: string;
  condition_hi: string;
}

export interface DailyForecastItem {
  date: string;
  temp_min_c: number | null;
  temp_max_c: number | null;
  precipitation_sum_mm: number | null;
  wind_speed_max_kmh: number | null;
  weather_code: number | null;
  condition_en: string;
  condition_hi: string;
}

export interface WeatherForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  days: number;
  source: "open_meteo";
  fetched_at_utc: string;
  current: CurrentWeatherData;
  daily: DailyForecastItem[];
  total_expected_rainfall_mm: number;
  alerts: WeatherAlert[];
  disclaimer_en: string;
  disclaimer_hi: string;
}

const DEFAULT_API_BASE_URL = "http://localhost:8000";

export interface AuthUser {
  id: string;
  email: string;
  mobile_number: string | null;
  role: "farmer" | "expert" | "admin";
  is_active: boolean;
  profile: { full_name: string; preferred_language: "en" | "hi"; state?: string | null; district?: string | null; village?: string | null };
}
export interface AuthSession { access_token: string; token_type: string; user: AuthUser; }
export interface Farm {
  id: string;
  owner_id: string;
  name: string;
  area_hectares: number;
  state: string;
  district: string | null;
  village: string | null;
  location: { latitude: number; longitude: number; source: DataSourceType } | null;
  created_at_utc: string;
  updated_at_utc: string;
}
export interface FarmInput {
  name: string;
  area_hectares: number;
  state: string;
  district?: string;
  village?: string;
}
export interface SoilReport {
  id: string;
  farm_id: string;
  report_type: "questionnaire" | "laboratory" | "sensor" | "combined";
  preliminary_texture_group: string | null;
  texture_source: string | null;
  confidence_level: string | null;
  is_laboratory_result: boolean;
  lab_name: string | null;
  notes: string | null;
  created_at_utc: string;
  observations: Array<{ id: string; property_name: string; value_text: string; source: DataSourceType }>;
  measurements: Array<{ id: string; parameter: string; value_numeric: number; unit: string; source: DataSourceType; measured_at_utc: string }>;
}
const AUTH_KEY = "farmgrowth.auth.session";
export function readAuthSession(): AuthSession | null {
  try { const value = sessionStorage.getItem(AUTH_KEY); return value ? JSON.parse(value) as AuthSession : null; }
  catch { return null; }
}
export function storeAuthSession(value: AuthSession | null): void {
  if (value) sessionStorage.setItem(AUTH_KEY, JSON.stringify(value));
  else sessionStorage.removeItem(AUTH_KEY);
}
async function authRequest<T>(path: string, body?: unknown, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1/auth/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error("Could not reach the sign-in service. Check your connection and try again.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof data.detail === "string" ? data.detail : `Request failed (HTTP ${response.status})`;
    throw new Error(detail);
  }
  return data as T;
}
export const loginUser = (email: string, password: string) => authRequest<AuthSession>("login", { email, password });
export const registerUser = (input: { full_name: string; email: string; password: string; mobile_number?: string; preferred_language: "en" | "hi" }) => authRequest<AuthSession>("register", input);
export const fetchCurrentUser = (token: string) => authRequest<AuthUser>("me", undefined, token);
export const logoutUser = (token: string) => authRequest<{ message: string }>("logout", {}, token);
export const requestPasswordReset = (email: string) => authRequest<{ message: string; dev_reset_token?: string | null }>("forgot-password", { email });
export const resetPassword = (token: string, new_password: string) => authRequest<{ message: string }>("reset-password", { token, new_password });
export const updateCurrentUser = (token: string, input: Partial<AuthUser["profile"]> & { mobile_number?: string | null }) =>
  apiRequest<AuthUser>("/auth/me", token, "PUT", input);

async function apiRequest<T>(path: string, token: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1${path}`, {
      method,
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error("Could not reach the FARmgrowth API. Check your connection and try again.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Request failed (HTTP ${response.status})`);
  return data as T;
}

export const fetchFarms = (token: string) => apiRequest<Farm[]>("/farms", token);
export const createFarm = (token: string, input: FarmInput) => apiRequest<Farm>("/farms", token, "POST", input);
export const updateFarm = (token: string, id: string, input: Partial<FarmInput>) => apiRequest<Farm>(`/farms/${id}`, token, "PUT", input);
export const deleteFarm = (token: string, id: string) => apiRequest<void>(`/farms/${id}`, token, "DELETE");
export const fetchSoilReports = (token: string, farmId: string) => apiRequest<SoilReport[]>(`/soil/reports/${farmId}`, token);
export const createSoilReport = (token: string, input: unknown) => apiRequest<SoilReport>("/soil/reports", token, "POST", input);

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured && configured.trim()) return configured.trim().replace(/\/+$/, "");
  if (import.meta.env.DEV) return DEFAULT_API_BASE_URL;
  throw new Error("Backend API URL is not configured. Set VITE_API_BASE_URL to the deployed API address and rebuild the site.");
}

export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Health check failed with HTTP ${response.status}`);
  }
  return (await response.json()) as HealthResponse;
}

export async function fetchSoilQuestionnaire(
  signal?: AbortSignal,
): Promise<QuestionnaireResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/soil/questionnaire`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Could not load SmartSoil questionnaire (HTTP ${response.status})`);
  }
  return (await response.json()) as QuestionnaireResponse;
}

export async function identifySoil(
  payload: SmartSoilIdentifyRequest,
): Promise<SmartSoilIdentifyResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/soil/identify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Soil identification request failed (HTTP ${response.status})`);
  }
  return (await response.json()) as SmartSoilIdentifyResponse;
}

export async function fetchWeatherLocations(signal?: AbortSignal): Promise<LocationPreset[]> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/weather/locations`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Could not load weather locations (HTTP ${response.status})`);
  }
  return (await response.json()) as LocationPreset[];
}

export async function fetchWeatherForecast(
  lat: number,
  lon: number,
  days = 7,
  signal?: AbortSignal,
): Promise<WeatherForecastResponse> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    days: String(days),
  });
  const response = await fetch(`${getApiBaseUrl()}/api/v1/weather/forecast?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Weather forecast request failed (HTTP ${response.status})`);
  }
  return (await response.json()) as WeatherForecastResponse;
}


export type CropSeason = "kharif" | "rabi" | "zaid";
export type CropTexture = "sandy" | "loamy" | "clay_rich" | "silt_rich" | "uncertain";
export type CropWaterAccess = "rainfed" | "limited_irrigation" | "assured_irrigation";
export type RainfallOutlook = "low" | "normal" | "high" | "unknown";
export type CropDrainage =
  | "drains_quickly"
  | "drains_moderately"
  | "stays_wet_long"
  | "collects_on_surface"
  | "not_sure";

export interface CropRecommendationRequest {
  season: CropSeason;
  soil_texture_group: CropTexture;
  water_access: CropWaterAccess;
  drainage: CropDrainage;
  rainfall_outlook: RainfallOutlook;
}

export interface CropRecommendationItem {
  crop_id: string;
  crop_name_en: string;
  crop_name_hi: string;
  scientific_name: string;
  match: "good_match" | "possible_match" | "weak_match";
  reasons: string[];
  cautions: string[];
}

export interface CropRecommendationResponse {
  engine: "rule_based_prototype";
  is_machine_learning: false;
  recommendations: CropRecommendationItem[];
  important_note_en: string;
  important_note_hi: string;
}

export interface SelectedCropPlan {
  crop_id: string;
  crop_name_en: string;
  crop_name_hi: string;
  season: CropSeason;
  soil_texture_group: CropTexture;
  farm_name: string | null;
  farm_district: string | null;
}

const SELECTED_CROP_PLAN_KEY = "farmgrowth.crop.plan";
export function readSelectedCropPlan(): SelectedCropPlan | null {
  try {
    const value = sessionStorage.getItem(SELECTED_CROP_PLAN_KEY);
    return value ? JSON.parse(value) as SelectedCropPlan : null;
  } catch { return null; }
}
export function storeSelectedCropPlan(value: SelectedCropPlan | null): void {
  if (value) sessionStorage.setItem(SELECTED_CROP_PLAN_KEY, JSON.stringify(value));
  else sessionStorage.removeItem(SELECTED_CROP_PLAN_KEY);
}

export async function fetchCropRecommendations(
  payload: CropRecommendationRequest,
): Promise<CropRecommendationResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/recommendations/crops`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Crop recommendation failed with HTTP ${response.status}`);
  }
  return (await response.json()) as CropRecommendationResponse;
}

