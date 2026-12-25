import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Sprout } from "lucide-react";
import {
  fetchCropRecommendations,
  type CropRecommendationResponse,
  type CropRecommendationRequest,
} from "../lib/api";
import type { Language } from "../lib/i18n";

interface CropRecommendationViewProps {
  language: Language;
}

const initialInput: CropRecommendationRequest = {
  season: "kharif",
  soil_texture_group: "uncertain",
  water_access: "limited_irrigation",
  drainage: "not_sure",
  rainfall_outlook: "unknown",
};

const labels = {
  en: {
    title: "Crop Recommendation",
    subtitle: "Answer a few simple questions to see transparent crop matches for your field.",
    season: "Growing season",
    texture: "Soil texture",
    water: "Water availability",
    drainage: "What happens after rain or irrigation?",
    rainfall: "Seasonal rainfall outlook",
    submit: "Find suitable crop matches",
    loading: "Checking crop matches…",
    good: "Good match",
    possible: "Possible match",
    weak: "Weak match",
    reasons: "Why it appears",
    cautions: "Check before choosing",
    seasonOptions: [["kharif", "Kharif (monsoon)"], ["rabi", "Rabi (winter)"], ["zaid", "Zaid (summer)"]],
    textureOptions: [["uncertain", "I am not sure"], ["sandy", "Sandy / gritty"], ["loamy", "Loamy / crumbly"], ["clay_rich", "Clay-rich / sticky"], ["silt_rich", "Silt-rich / smooth"]],
    waterOptions: [["rainfed", "Rainfed only"], ["limited_irrigation", "Limited irrigation"], ["assured_irrigation", "Assured irrigation"]],
    drainageOptions: [["not_sure", "I am not sure"], ["drains_quickly", "Water drains quickly"], ["drains_moderately", "Water drains moderately"], ["stays_wet_long", "Soil stays wet for long"], ["collects_on_surface", "Water collects on surface"]],
    rainfallOptions: [["unknown", "I do not know"], ["low", "Below normal"], ["normal", "Normal"], ["high", "Above normal"]],
    error: "Could not generate crop matches. Check that the backend is online and try again.",
    disclaimer: "This is an early rule-based prototype, not a trained AI/ML model or a yield prediction. Confirm local variety, sowing dates, crop rotation, water, market and KVK guidance before planting. Soil texture from SmartSoil is preliminary; this tool does not infer NPK, pH or EC.",
  },
  hi: {
    title: "फसल सुझाव",
    subtitle: "अपने खेत के लिए पारदर्शी फसल सुझाव देखने हेतु कुछ सरल प्रश्नों के उत्तर दें।",
    season: "फसल का मौसम",
    texture: "मिट्टी की बनावट",
    water: "पानी की उपलब्धता",
    drainage: "बारिश या सिंचाई के बाद क्या होता है?",
    rainfall: "मौसमी वर्षा का अनुमान",
    submit: "फसल सुझाव देखें",
    loading: "फसल विकल्प जाँचे जा रहे हैं…",
    good: "अच्छा मेल",
    possible: "संभावित मेल",
    weak: "कमज़ोर मेल",
    reasons: "यह सुझाव क्यों आया",
    cautions: "चुनने से पहले जाँचें",
    seasonOptions: [["kharif", "खरीफ (मानसून)"], ["rabi", "रबी (सर्दी)"], ["zaid", "ज़ायद (गर्मी)"]],
    textureOptions: [["uncertain", "मुझे पता नहीं"], ["sandy", "रेतीली / किरकिरी"], ["loamy", "दोमट / भुरभुरी"], ["clay_rich", "चिकनी / भारी मिट्टी"], ["silt_rich", "गाद वाली / मुलायम"]],
    waterOptions: [["rainfed", "केवल बारिश पर निर्भर"], ["limited_irrigation", "सीमित सिंचाई"], ["assured_irrigation", "निश्चित सिंचाई"]],
    drainageOptions: [["not_sure", "मुझे पता नहीं"], ["drains_quickly", "पानी जल्दी निकलता है"], ["drains_moderately", "पानी सामान्य गति से निकलता है"], ["stays_wet_long", "मिट्टी देर तक गीली रहती है"], ["collects_on_surface", "पानी सतह पर जमा होता है"]],
    rainfallOptions: [["unknown", "मुझे पता नहीं"], ["low", "सामान्य से कम"], ["normal", "सामान्य"], ["high", "सामान्य से अधिक"]],
    error: "फसल सुझाव नहीं मिल सके। बैकएंड की स्थिति जाँचकर दोबारा प्रयास करें।",
    disclaimer: "यह शुरुआती नियम-आधारित प्रोटोटाइप है, प्रशिक्षित AI/ML मॉडल या उपज का अनुमान नहीं। बुवाई से पहले स्थानीय किस्म, बुवाई समय, फसल चक्र, पानी, बाजार और कृषि विज्ञान केंद्र की सलाह की पुष्टि करें। SmartSoil की बनावट प्रारंभिक अनुमान है; इससे NPK, pH या EC नहीं निकाले जाते।",
  },
} as const;

export function CropRecommendationView({ language }: CropRecommendationViewProps) {
  const t = labels[language];
  const [input, setInput] = useState<CropRecommendationRequest>(initialInput);
  const [result, setResult] = useState<CropRecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof CropRecommendationRequest>(
    key: K,
    value: CropRecommendationRequest[K],
  ) => setInput((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await fetchCropRecommendations(input));
    } catch {
      setResult(null);
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: "season", label: t.season, options: t.seasonOptions },
    { key: "soil_texture_group", label: t.texture, options: t.textureOptions },
    { key: "water_access", label: t.water, options: t.waterOptions },
    { key: "drainage", label: t.drainage, options: t.drainageOptions },
    { key: "rainfall_outlook", label: t.rainfall, options: t.rainfallOptions },
  ] as const;

  const matchLabel = (match: string) =>
    match === "good_match" ? t.good : match === "possible_match" ? t.possible : t.weak;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-forest-900 text-warm-white p-6 sm:p-7 space-y-2">
        <div className="flex items-center gap-2 text-agri-100">
          <Sprout className="h-5 w-5" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wide">FARmgrowth · Phase 5 prototype</span>
        </div>
        <h2 className="text-2xl font-bold">{t.title}</h2>
        <p className="max-w-2xl text-sm text-agri-100/90">{t.subtitle}</p>
      </section>

      <section className="rounded-2xl bg-warm-white border border-sand-200 p-5 sm:p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className="block space-y-1.5">
              <span className="text-sm font-semibold text-forest-900">{field.label}</span>
              <select
                value={input[field.key]}
                onChange={(event) => update(field.key, event.target.value as never)}
                className="w-full rounded-xl border border-sand-200 bg-cream/60 px-3 py-3 text-sm text-forest-900"
              >
                {field.options.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void submit()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-agri-700 px-5 py-3 text-sm font-semibold text-white hover:bg-agri-600 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sprout className="h-4 w-4" />}
          {loading ? t.loading : t.submit}
        </button>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </section>

      {result && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-agri-700" />
            <h3 className="text-lg font-bold text-forest-900">
              {language === "hi" ? "आपके खेत के लिए संभावित फसलें" : "Potential crops for your field"}
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {result.recommendations.map((crop, index) => (
              <article key={crop.crop_id} className="rounded-2xl border border-sand-200 bg-warm-white p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-forest-900/55">#{index + 1} · {crop.scientific_name}</p>
                    <h4 className="text-lg font-bold text-forest-900">
                      {language === "hi" ? crop.crop_name_hi : crop.crop_name_en}
                    </h4>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    crop.match === "good_match" ? "bg-agri-100 text-forest-900" :
                    crop.match === "possible_match" ? "bg-sky-100 text-sky-800" :
                    "bg-earth-100 text-earth-800"
                  }`}>{matchLabel(crop.match)}</span>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-agri-700">{t.reasons}</p>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-forest-900/80">
                    {crop.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                </div>
                {crop.cautions.length > 0 && (
                  <div className="rounded-xl bg-earth-100/70 p-3 space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-earth-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> {t.cautions}
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-forest-900/80">
                      {crop.cautions.map((caution) => <li key={caution}>{caution}</li>)}
                    </ul>
                  </div>
                )}
              </article>
            ))}
          </div>
          <p className="rounded-xl border border-sand-200 bg-cream/70 p-4 text-xs leading-relaxed text-forest-900/80">
            {language === "hi" ? result.important_note_hi : result.important_note_en}
          </p>
        </section>
      )}

      {!result && !error && (
        <p className="rounded-xl border border-sand-200 bg-warm-white p-4 text-xs leading-relaxed text-forest-900/75">
          {t.disclaimer}
        </p>
      )}
    </div>
  );
}
