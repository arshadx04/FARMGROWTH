import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, CloudSun, LoaderCircle, Sprout } from "lucide-react";
import {
  fetchCropRecommendations,
  fetchFarms,
  fetchSoilReports,
  type CropDrainage,
  type CropRecommendationItem,
  type CropRecommendationRequest,
  type CropRecommendationResponse,
  type CropTexture,
  type Farm,
  type SelectedCropPlan,
  type SoilReport,
} from "../lib/api";
import type { Language, NavId } from "../lib/i18n";

interface FarmPlanViewProps {
  language: Language;
  token: string;
  onNavigate: (id: NavId) => void;
  onSelectCrop: (plan: SelectedCropPlan) => void;
}
interface SoilOption { key: string; farm: Farm; report: SoilReport; }

const initialInput: CropRecommendationRequest = {
  season: "kharif",
  soil_texture_group: "uncertain",
  water_access: "limited_irrigation",
  drainage: "not_sure",
  rainfall_outlook: "unknown",
};
const TEXTURES: Array<[CropTexture, string, string]> = [
  ["uncertain", "Not sure yet", "अभी पता नहीं"], ["sandy", "Sandy / gritty", "रेतीली / किरकिरी"],
  ["loamy", "Loamy / crumbly", "दोमट / भुरभुरी"], ["clay_rich", "Clay-rich / sticky", "चिकनी / भारी मिट्टी"], ["silt_rich", "Silt-rich / smooth", "गाद वाली / मुलायम"],
];
const DRAINAGE: Array<[CropDrainage, string, string]> = [
  ["not_sure", "Not sure", "पता नहीं"], ["drains_quickly", "Water drains quickly", "पानी जल्दी निकलता है"],
  ["drains_moderately", "Water drains moderately", "पानी सामान्य गति से निकलता है"], ["stays_wet_long", "Soil stays wet for long", "मिट्टी देर तक गीली रहती है"], ["collects_on_surface", "Water collects on the surface", "पानी सतह पर जमा होता है"],
];
const SEASONS = [["kharif", "Kharif · monsoon", "खरीफ · मानसून"], ["rabi", "Rabi · winter", "रबी · सर्दी"], ["zaid", "Zaid · summer", "ज़ायद · गर्मी"]] as const;
const WATER = [["rainfed", "Rainfed only", "केवल बारिश"], ["limited_irrigation", "Limited irrigation", "सीमित सिंचाई"], ["assured_irrigation", "Assured irrigation", "निश्चित सिंचाई"]] as const;
const RAIN = [["unknown", "I do not know", "मुझे पता नहीं"], ["low", "Below normal", "सामान्य से कम"], ["normal", "Normal", "सामान्य"], ["high", "Above normal", "सामान्य से अधिक"]] as const;
const inputClass = "w-full rounded-xl border border-sand-300 bg-white px-3.5 py-3 text-sm text-forest-950 outline-none focus:border-agri-600 focus:ring-4 focus:ring-agri-100";

function asTexture(value: string | null): CropTexture {
  return TEXTURES.some(([item]) => item === value) ? value as CropTexture : "uncertain";
}
function asDrainage(value: string | undefined): CropDrainage {
  return DRAINAGE.some(([item]) => item === value) ? value as CropDrainage : "not_sure";
}
function savedDrainage(report: SoilReport): CropDrainage {
  return asDrainage(report.observations.find((item) => item.property_name === "drainage")?.value_text);
}

export function FarmPlanView({ language, token, onNavigate, onSelectCrop }: FarmPlanViewProps) {
  const hi = language === "hi";
  const [input, setInput] = useState<CropRecommendationRequest>(initialInput);
  const [soilOptions, setSoilOptions] = useState<SoilOption[]>([]);
  const [soilKey, setSoilKey] = useState("manual");
  const [soilLoading, setSoilLoading] = useState(true);
  const [soilError, setSoilError] = useState("");
  const [result, setResult] = useState<CropRecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const chosenSoil = useMemo(() => soilOptions.find((option) => option.key === soilKey) ?? null, [soilOptions, soilKey]);

  useEffect(() => {
    let active = true;
    void fetchFarms(token).then(async (farms) => {
      const histories = await Promise.all(farms.map(async (farm) => ({ farm, reports: await fetchSoilReports(token, farm.id).catch(() => []) })));
      const options = histories.flatMap(({ farm, reports }) => reports
        .filter((report) => report.preliminary_texture_group)
        .map((report) => ({ key: `${farm.id}:${report.id}`, farm, report })))
        .sort((a, b) => b.report.created_at_utc.localeCompare(a.report.created_at_utc));
      if (!active) return;
      setSoilOptions(options);
      if (options[0]) {
        setSoilKey(options[0].key);
        setInput((previous) => ({ ...previous, soil_texture_group: asTexture(options[0].report.preliminary_texture_group), drainage: savedDrainage(options[0].report) }));
      }
    }).catch((reason) => { if (active) setSoilError(reason instanceof Error ? reason.message : "Could not load saved soil reports."); })
      .finally(() => { if (active) setSoilLoading(false); });
    return () => { active = false; };
  }, [token]);

  const update = <K extends keyof CropRecommendationRequest>(key: K, value: CropRecommendationRequest[K]) => {
    setInput((current) => ({ ...current, [key]: value }));
    setResult(null);
    if (key === "soil_texture_group" || key === "drainage") setSoilKey("manual");
  };
  const chooseSoil = (key: string) => {
    setSoilKey(key);
    setResult(null);
    const option = soilOptions.find((item) => item.key === key);
    if (option) setInput((current) => ({ ...current, soil_texture_group: asTexture(option.report.preliminary_texture_group), drainage: savedDrainage(option.report) }));
  };
  const findMatches = async () => {
    setLoading(true); setError("");
    try { setResult(await fetchCropRecommendations(input)); }
    catch (reason) { setResult(null); setError(reason instanceof Error ? reason.message : (hi ? "फसल सुझाव नहीं मिल सके।" : "Could not generate crop matches.")); }
    finally { setLoading(false); }
  };
  const chooseCrop = (crop: CropRecommendationItem) => onSelectCrop({
    crop_id: crop.crop_id, crop_name_en: crop.crop_name_en, crop_name_hi: crop.crop_name_hi,
    season: input.season, soil_texture_group: input.soil_texture_group,
    farm_name: chosenSoil?.farm.name ?? null, farm_district: chosenSoil?.farm.district ?? null,
  });
  const matchLabel = (match: CropRecommendationItem["match"]) => match === "good_match" ? (hi ? "अच्छा मेल" : "Good match") : match === "possible_match" ? (hi ? "संभावित मेल" : "Possible match") : (hi ? "कमज़ोर मेल" : "Weak match");

  return <div className="space-y-5">
    <header className="rounded-3xl bg-[#173c2c] p-6 text-white sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[.16em] text-[#d6e7b8]">FARmgrowth · {hi ? "खेत योजना" : "FIELD PLAN"}</p>
      <h2 className="mt-2 font-display text-3xl font-semibold">{hi ? "मिट्टी से मौसम तक, एक खेत योजना" : "One field plan, from soil to weather"}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-white/75">{hi ? "मिट्टी और मौसम चुनें, फसल मेल देखें, फिर चुनी फसल के लिए अपने क्षेत्र का मौसम जाँचें।" : "Choose your soil and season, review crop matches, then check local weather for the crop you select."}</p>
      <ol className="mt-5 grid gap-2 text-xs sm:grid-cols-4">{(hi ? ["1 · मिट्टी डेटा", "2 · मौसम व पानी", "3 · फसल चुनें", "4 · मौसम जाँचें"] : ["1 · Soil data", "2 · Season & water", "3 · Choose a crop", "4 · Check weather"]).map((step) => <li key={step} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2">{step}</li>)}</ol>
    </header>

    <section className="rounded-3xl border border-sand-200 bg-warm-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-agri-100 text-agri-700"><Sprout className="h-5 w-5"/></span><div><h3 className="text-xl font-semibold text-forest-950">{hi ? "1. मिट्टी डेटा" : "1. Soil data"}</h3><p className="mt-1 text-sm text-forest-900/65">{hi ? "सेव की गई SmartSoil रिपोर्ट चुनें या मिट्टी की बनावट हाथ से चुनें।" : "Choose a saved SmartSoil report or enter the soil texture manually."}</p></div></div>
      {soilOptions.length > 0 && <label className="mb-4 block max-w-2xl space-y-1.5"><span className="text-sm font-semibold text-forest-900">{hi ? "सेव की गई मिट्टी रिपोर्ट" : "Saved soil report"}</span><select value={soilKey} onChange={(event) => chooseSoil(event.target.value)} className={inputClass}><option value="manual">{hi ? "मैन्युअल मिट्टी डेटा" : "Enter soil data manually"}</option>{soilOptions.map((option) => <option key={option.key} value={option.key}>{option.farm.name} · {new Date(option.report.created_at_utc).toLocaleDateString(hi ? "hi-IN" : "en-IN")} · {option.report.preliminary_texture_group?.replaceAll("_", " ")}</option>)}</select></label>}
      {soilLoading && <p className="mb-3 flex items-center gap-2 text-xs text-forest-900/60"><LoaderCircle className="h-3.5 w-3.5 animate-spin"/>{hi ? "सेव की गई मिट्टी रिपोर्ट ढूँढ़ रहे हैं…" : "Looking for saved soil reports…"}</p>}
      {soilError && <p className="mb-3 text-xs text-earth-700">{soilError}</p>}
      {!soilLoading && !soilError && soilOptions.length === 0 && <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-sand-200 bg-cream/60 p-3 text-xs text-forest-900/75"><span>{hi ? "अभी सेव की गई मिट्टी रिपोर्ट नहीं है। पहले SmartSoil जाँच करें या नीचे हाथ से चुनें।" : "No saved soil report yet. Run SmartSoil and save it, or enter the soil manually below."}</span><button type="button" onClick={() => onNavigate("smartsoil")} className="font-semibold text-agri-700 underline">{hi ? "SmartSoil खोलें" : "Open SmartSoil"}</button></div>}
      {chosenSoil && <p className="mb-4 rounded-xl bg-agri-100/60 px-3 py-2 text-xs text-forest-900">{hi ? "इस खेत की सेव की गई शुरुआती मिट्टी बनावट और जल निकासी इस्तेमाल हो रही है:" : `Using the saved preliminary texture and drainage from ${chosenSoil.farm.name}:`} <strong>{chosenSoil.report.preliminary_texture_group?.replaceAll("_", " ")}</strong></p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={hi ? "मिट्टी की बनावट" : "Soil texture"}><select value={input.soil_texture_group} onChange={(event) => update("soil_texture_group", event.target.value as CropTexture)} className={inputClass}>{TEXTURES.map(([value, en, hindi]) => <option key={value} value={value}>{hi ? hindi : en}</option>)}</select></Field>
        <Field label={hi ? "बारिश/सिंचाई के बाद जल निकासी" : "Drainage after rain or irrigation"}><select value={input.drainage} onChange={(event) => update("drainage", event.target.value as CropDrainage)} className={inputClass}>{DRAINAGE.map(([value, en, hindi]) => <option key={value} value={value}>{hi ? hindi : en}</option>)}</select></Field>
        <Field label={hi ? "2. फसल का मौसम" : "2. Growing season"}><select value={input.season} onChange={(event) => update("season", event.target.value as CropRecommendationRequest["season"])} className={inputClass}>{SEASONS.map(([value, en, hindi]) => <option key={value} value={value}>{hi ? hindi : en}</option>)}</select></Field>
        <Field label={hi ? "पानी की उपलब्धता" : "Water availability"}><select value={input.water_access} onChange={(event) => update("water_access", event.target.value as CropRecommendationRequest["water_access"])} className={inputClass}>{WATER.map(([value, en, hindi]) => <option key={value} value={value}>{hi ? hindi : en}</option>)}</select></Field>
        <Field label={hi ? "मौसमी वर्षा का आपका अनुमान" : "Your seasonal rainfall outlook"}><select value={input.rainfall_outlook} onChange={(event) => update("rainfall_outlook", event.target.value as CropRecommendationRequest["rainfall_outlook"])} className={inputClass}>{RAIN.map(([value, en, hindi]) => <option key={value} value={value}>{hi ? hindi : en}</option>)}</select></Field>
      </div>
      <p className="mt-3 text-xs leading-5 text-forest-900/60">{hi ? "7-दिन मौसम पूर्वानुमान मौसमी वर्षा का विकल्प नहीं है। आगे मौसम पेज पर स्थानीय पूर्वानुमान और अलर्ट देखेंगे।" : "A 7-day forecast is not a seasonal rainfall estimate. The next step shows local forecast conditions and alerts."}</p>
      <button type="button" onClick={() => void findMatches()} disabled={loading} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1d593d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#16452f] disabled:opacity-60">{loading ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <Sprout className="h-4 w-4"/>}{loading ? (hi ? "फसल मिलान देख रहे हैं…" : "Finding crop matches…") : (hi ? "इस मिट्टी के लिए फसल सुझाव दें" : "Suggest crops for this soil")}</button>
      {error && <p role="alert" className="mt-3 text-sm text-earth-700">{error}</p>}
    </section>

    {result && <section className="space-y-4">
      <div className="flex items-start gap-3"><CheckCircle2 className="mt-1 h-5 w-5 text-agri-700"/><div><h3 className="text-xl font-semibold text-forest-950">{hi ? "3. मिट्टी और मौसम इनपुट से फसल मेल" : "3. Crop matches from soil and season"}</h3><p className="mt-1 text-sm text-forest-900/65">{hi ? "एक फसल चुनें; अगली स्क्रीन आपके क्षेत्र का मौसम और अलर्ट दिखाएगी।" : "Select a crop to carry it into the local weather and advisory screen."}</p></div></div>
      <div className="grid gap-3 lg:grid-cols-2">{result.recommendations.map((crop, index) => <article key={crop.crop_id} className={`rounded-2xl border bg-warm-white p-5 ${crop.match === "good_match" ? "border-agri-300" : "border-sand-200"}`}>
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-forest-900/55">#{index + 1} · {crop.scientific_name}</p><h4 className="mt-1 text-lg font-bold text-forest-950">{hi ? crop.crop_name_hi : crop.crop_name_en}</h4></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${crop.match === "good_match" ? "bg-agri-100 text-forest-900" : crop.match === "possible_match" ? "bg-sky-100 text-sky-800" : "bg-earth-100 text-earth-800"}`}>{matchLabel(crop.match)}</span></div>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-forest-900/80">{crop.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        {crop.cautions.length > 0 && <div className="mt-3 rounded-xl bg-earth-100/70 p-3"><p className="flex items-center gap-1.5 text-xs font-bold text-earth-700"><AlertTriangle className="h-3.5 w-3.5"/>{hi ? "चुनने से पहले जाँचें" : "Check before choosing"}</p><ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-forest-900/80">{crop.cautions.map((caution) => <li key={caution}>{caution}</li>)}</ul></div>}
        <button type="button" onClick={() => chooseCrop(crop)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800"><CloudSun className="h-4 w-4"/>{hi ? "यह फसल चुनें और मौसम देखें" : "Select crop & check weather"}<ArrowRight className="h-4 w-4"/></button>
      </article>)}</div>
      <p className="rounded-xl border border-sand-200 bg-cream/70 p-4 text-xs leading-relaxed text-forest-900/75">{hi ? result.important_note_hi : result.important_note_en}</p>
    </section>}
  </div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-semibold text-forest-900">{label}</span>{children}</label>;
}

