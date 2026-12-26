import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Droplets,
  FlaskConical,
  Loader2,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  createSoilReport,
  fetchFarms,
  fetchSoilQuestionnaire,
  identifySoil,
  type Farm,
  type QuestionnaireResponse,
  type SmartSoilIdentifyRequest,
  type SmartSoilIdentifyResponse,
} from "../lib/api";
import type { Language } from "../lib/i18n";
import { RibbonIllustration } from "./RibbonIllustration";

const TEXTURE_LABELS: Record<
  SmartSoilIdentifyResponse["preliminary_texture_group"],
  { en: string; hi: string }
> = {
  sandy: { en: "Sandy", hi: "रेतीली (सैंडी)" },
  loamy: { en: "Loamy", hi: "दोमट (लोमी)" },
  clay_rich: { en: "Clay-rich", hi: "चिकनी / क्ले-समृद्ध" },
  silt_rich: { en: "Silt-rich", hi: "गाद / सिल्ट-समृद्ध" },
  uncertain: {
    en: "Uncertain / Insufficient Information",
    hi: "अनिश्चित / अपर्याप्त जानकारी",
  },
};

const CONFIDENCE_LABELS: Record<
  SmartSoilIdentifyResponse["confidence_level"],
  { en: string; hi: string }
> = {
  low: { en: "Low confidence", hi: "कम विश्वास स्तर" },
  moderate: { en: "Moderate confidence", hi: "मध्यम विश्वास स्तर" },
  high: { en: "High consistency (field estimate)", hi: "उच्च सुसंगतता (खेत अनुमान)" },
};

const COLOUR_SWATCHES: Record<string, string> = {
  black: "#2b2a29",
  red: "#a44a3f",
  brown: "#7f5539",
  yellow: "#d4a348",
  light_or_pale: "#dfd3c3",
  not_sure: "#9ca3af",
};

interface SmartSoilViewProps {
  language: Language;
  token?: string;
}

const INITIAL_ANSWERS: SmartSoilIdentifyRequest = {
  soil_feel: "not_sure",
  wet_ribbon: "not_sure",
  drainage: "not_sure",
  soil_colour: "not_sure",
};

type PhotoColour = "black" | "red" | "brown" | "yellow" | "light_or_pale" | "not_sure";

const PHOTO_COLOUR_LABELS: Record<PhotoColour, { en: string; hi: string }> = {
  black: { en: "Dark / black-looking", hi: "गहरा / काली दिखने वाली" },
  red: { en: "Red-looking", hi: "लाल दिखने वाली" },
  brown: { en: "Brown-looking", hi: "भूरी दिखने वाली" },
  yellow: { en: "Yellow / ochre-looking", hi: "पीली / गेरुआ दिखने वाली" },
  light_or_pale: { en: "Light / pale-looking", hi: "हल्की / फीकी दिखने वाली" },
  not_sure: { en: "Mixed or unclear", hi: "मिश्रित या अस्पष्ट" },
};

interface SoilPhotoScreening {
  colour: PhotoColour;
  share: number;
}

function colourFromRgb(red: number, green: number, blue: number): PhotoColour {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const lightness = (high + low) / 2;
  const delta = high - low;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));

  if (lightness < 0.2) return "black";
  if (lightness > 0.79 && saturation < 0.32) return "light_or_pale";
  if (saturation < 0.08) return "not_sure";

  let hue = 0;
  if (delta > 0) {
    if (high === r) hue = 60 * (((g - b) / delta) % 6);
    else if (high === g) hue = 60 * ((b - r) / delta + 2);
    else hue = 60 * ((r - g) / delta + 4);
  }
  if (hue < 0) hue += 360;
  if (saturation > 0.12 && hue >= 32 && hue < 75) return "yellow";
  if (saturation > 0.15 && (hue < 22 || hue >= 345)) return "red";
  return "brown";
}

async function screenSoilPhoto(file: File): Promise<SoilPhotoScreening> {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 320 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Photo analysis is not available in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const left = Math.floor(canvas.width * 0.15);
    const top = Math.floor(canvas.height * 0.15);
    const width = Math.max(1, Math.floor(canvas.width * 0.7));
    const height = Math.max(1, Math.floor(canvas.height * 0.7));
    const pixels = context.getImageData(left, top, width, height).data;
    const counts: Record<PhotoColour, number> = {
      black: 0,
      red: 0,
      brown: 0,
      yellow: 0,
      light_or_pale: 0,
      not_sure: 0,
    };
    let samples = 0;
    for (let index = 0; index < pixels.length; index += 16) {
      const alpha = pixels[index + 3];
      if (alpha < 200) continue;
      const colour = colourFromRgb(pixels[index], pixels[index + 1], pixels[index + 2]);
      counts[colour] += 1;
      samples += 1;
    }
    if (samples < 20) throw new Error("This image is too small to analyze. Try a clearer soil photo.");
    const [colour, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] as [PhotoColour, number];
    const share = count / samples;
    return { colour: share < 0.28 ? "not_sure" : colour, share };
  } finally {
    image.close();
  }
}

export function SmartSoilView({ language, token }: SmartSoilViewProps) {
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<SmartSoilIdentifyRequest>(INITIAL_ANSWERS);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SmartSoilIdentifyResponse | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoScreening, setPhotoScreening] = useState<SoilPhotoScreening | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoAnalyzing, setPhotoAnalyzing] = useState(false);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState("");
  const [savingReport, setSavingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState("");
  const [reportError, setReportError] = useState("");
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  const loadQuestionnaire = async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchSoilQuestionnaire(signal);
      setQuestionnaire(data);
    } catch (err) {
      if (signal?.aborted) return;
      setLoadError(
        err instanceof Error ? err.message : "Unable to reach the SmartSoil backend API.",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadQuestionnaire(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void fetchFarms(token).then((items) => {
      if (active) {
        setFarms(items);
        setSelectedFarmId((current) => current || items[0]?.id || "");
      }
    }).catch((err) => {
      if (active) setReportError(err instanceof Error ? err.message : "Could not load your farms.");
    });
    return () => { active = false; };
  }, [token]);

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Choose a JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setPhotoError("Choose a photo smaller than 12 MB.");
      return;
    }
    setPhotoError(null);
    setPhotoScreening(null);
    setPhotoAnalyzing(true);
    setPhotoUrl(URL.createObjectURL(file));
    try {
      setPhotoScreening(await screenSoilPhoto(file));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Could not read this photo. Try another image.");
    } finally {
      setPhotoAnalyzing(false);
    }
  };

  const handleReset = () => {
    setAnswers(INITIAL_ANSWERS);
    setStepIndex(0);
    setResult(null);
    setSubmitError(null);
    setPhotoScreening(null);
    setPhotoError(null);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await identifySoil(answers);
      setResult(response);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Unable to classify soil right now.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReport = async () => {
    if (!token || !selectedFarmId || !result) return;
    setSavingReport(true);
    setReportError("");
    setReportMessage("");
    try {
      await createSoilReport(token, {
        farm_id: selectedFarmId,
        report_type: "questionnaire",
        preliminary_texture_group: result.preliminary_texture_group,
        texture_source: result.texture_source,
        confidence_level: result.confidence_level,
        is_laboratory_result: false,
        notes: result.methodology_note,
        observations: [
          { property_name: "soil_colour", value_text: result.reported_soil_colour.value, source: result.reported_soil_colour.source },
          { property_name: "drainage", value_text: result.observed_drainage.value, source: result.observed_drainage.source },
          { property_name: "soil_feel", value_text: result.soil_feel.value, source: result.soil_feel.source },
          { property_name: "wet_ribbon", value_text: result.wet_ribbon.value, source: result.wet_ribbon.source },
        ],
      });
      setReportMessage(language === "hi" ? "मिट्टी जाँच खेत की रिपोर्ट में सेव हुई।" : "Soil check saved to this farm’s reports.");
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Could not save this soil check.");
    } finally {
      setSavingReport(false);
    }
  };

  const t =
    language === "hi"
      ? {
          title: "स्मार्टसॉइल — सरल मिट्टी पहचान",
          subtitle:
            "4 आसान सवालों के जवाब दें। तकनीकी मिट्टी शब्दों या सेंसर की आवश्यकता नहीं है।",
          loadingText: "प्रश्नावली लोड हो रही है…",
          retry: "पुनः प्रयास करें",
          stepOf: (curr: number, total: number) => `प्रश्न ${curr} / ${total}`,
          back: "पिछला",
          next: "अगला",
          submit: "परिणाम देखें",
          repeat: "परीक्षण दोहराएँ",
          resultHeading: "प्रारंभिक मिट्टी बनावट समूह",
          notLabBadge: "प्रयोगशाला परिणाम नहीं",
          sourceTag: "स्रोत",
          whyHeading: "यह सुझाव क्यों दिया गया",
          drainageHeading: "देखी गई जल निकासी (अलग दर्ज)",
          colourHeading: "बताया गया मिट्टी का रंग (अलग दर्ज)",
          chemistryHeading: "मिट्टी रसायन मान (NPK, pH, EC)",
          chemistryNotInferred: "अनुमान नहीं लगाया गया — प्रयोगशाला रिपोर्ट आवश्यक",
          nextStepsHeading: "सुझाए गए अगले कदम",
          labStrong: "प्रयोगशाला मिट्टी परीक्षण की दृढ़ता से सलाह दी जाती है।",
          labStandard: "सटीक खाद व फसल निर्णय के लिए प्रयोगशाला परीक्षण की सलाह दी जाती है।",
          photoTitle: "मिट्टी की फ़ोटो से रंग जाँचें",
          photoHint: "फ़ोटो लें या अपलोड करें। जाँच इसी डिवाइस पर होती है। यह केवल दिखाई देने वाला रंग देखता है; बनावट के लिए नीचे के सवाल पूरे करें।",
          takePhoto: "फ़ोटो लें",
          uploadPhoto: "फ़ोटो अपलोड करें",
          photoChecking: "फ़ोटो का रंग जाँचा जा रहा है…",
          photoResult: "फ़ोटो में दिखने वाला प्रमुख रंग",
          photoCaveat: "रोशनी और नमी से रंग बदल सकता है। फ़ोटो अकेले काली या पीली मिट्टी का प्रकार, पोषक तत्व, pH या उर्वरता प्रमाणित नहीं कर सकती।",
          continueQuestions: "मिट्टी के सवालों पर जाएँ",
          manualNoteTitle: "प्रयोगशाला रिपोर्ट और सेंसर",
          manualNoteBody:
            "खेत जाँच को रिपोर्ट में सेव करें और रिपोर्ट पेज पर प्रयोगशाला के वास्तविक मान दर्ज करें। लाइव सेंसर अभी जुड़े नहीं हैं।",
        }
      : {
          title: "SmartSoil — Simple Soil Identification",
          subtitle:
            "Answer 4 simple questions about your soil. No technical jargon or sensors required.",
          loadingText: "Loading questionnaire…",
          retry: "Retry",
          stepOf: (curr: number, total: number) => `Question ${curr} of ${total}`,
          back: "Back",
          next: "Next",
          submit: "See Preliminary Result",
          repeat: "Repeat Test",
          resultHeading: "Preliminary Soil Texture Group",
          notLabBadge: "Not a Laboratory Result",
          sourceTag: "Source",
          whyHeading: "Why this result was suggested",
          drainageHeading: "Observed Drainage (kept separate)",
          colourHeading: "Reported Soil Colour (kept separate)",
          chemistryHeading: "Soil Chemistry (NPK, pH, EC)",
          chemistryNotInferred: "Not inferred — lab report required",
          nextStepsHeading: "Suggested Next Steps",
          labStrong: "Laboratory soil testing is strongly recommended.",
          labStandard: "Laboratory soil testing is recommended for nutrient and pH decisions.",
          photoTitle: "Check visible soil colour from a photo",
          photoHint: "Take a photo or upload one. Analysis stays on this device and screens visible colour only; answer the questions below to estimate texture.",
          takePhoto: "Take photo",
          uploadPhoto: "Upload photo",
          photoChecking: "Checking photo colour…",
          photoResult: "Main visible colour in photo",
          photoCaveat: "Lighting and moisture change appearance. A photo alone cannot confirm soil type, nutrients, pH, or fertility.",
          continueQuestions: "Continue to soil questions",
          manualNoteTitle: "Laboratory reports & sensors",
          manualNoteBody:
            "Save this field check to a farm and enter actual laboratory values on the Reports page. Live sensors are not connected yet.",
        };

  if (loading) {
    return (
      <div className="rounded-2xl bg-warm-white border border-sand-200 p-8 flex items-center gap-3 text-sm text-forest-900">
        <Loader2 className="h-5 w-5 animate-spin text-agri-600" aria-hidden="true" />
        <span>{t.loadingText}</span>
      </div>
    );
  }

  if (loadError || !questionnaire) {
    return (
      <div className="rounded-2xl bg-warm-white border border-earth-700/30 p-6 space-y-4 max-w-xl">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-earth-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-forest-900">{t.title}</h2>
            <p className="text-sm text-earth-700">{loadError}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadQuestionnaire()}
          className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2 text-sm font-medium text-warm-white hover:bg-forest-800"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>{t.retry}</span>
        </button>
      </div>
    );
  }

  if (result) {
    const textureLabel = TEXTURE_LABELS[result.preliminary_texture_group][language];
    const confLabel = CONFIDENCE_LABELS[result.confidence_level][language];
    const colourSwatch = COLOUR_SWATCHES[result.reported_soil_colour.value] ?? "#9ca3af";

    const optionLabel = (field: string, value: string) => {
      const step = questionnaire.steps.find((s) => s.field === field);
      const opt = step?.options.find((o) => o.value === value);
      if (!opt) return value;
      return language === "hi" ? opt.label_hi : opt.label_en;
    };

    return (
      <div className="space-y-5 max-w-3xl">
        <div className="rounded-2xl bg-warm-white border border-sand-200 p-6 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-earth-100 text-earth-700 px-3 py-1 text-xs font-semibold">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                {t.notLabBadge}
              </span>
              <span className="inline-flex items-center rounded-full bg-agri-100 text-forest-900 px-3 py-1 text-xs font-medium">
                {t.sourceTag}: {result.texture_source}
              </span>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-cream"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.repeat}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-forest-900/60">
              {t.resultHeading}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-forest-900">{textureLabel}</h2>
            <p className="text-sm text-forest-900/80">
              <span className="font-semibold">{confLabel}:</span> {result.confidence_note}
            </p>
          </div>

          <div className="rounded-xl bg-cream/80 border border-sand-200 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-forest-900">{t.whyHeading}</h3>
            <ul className="space-y-1.5 text-sm text-forest-900/85">
              {result.reasons.map((reason) => (
                <li key={reason} className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-4 w-4 text-agri-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Drainage & Colour strictly separated from texture */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-sand-200 bg-sky-100/40 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sky-600 font-semibold text-sm">
                <Droplets className="h-4 w-4" aria-hidden="true" />
                <span>{t.drainageHeading}</span>
              </div>
              <p className="text-sm font-medium text-forest-900">
                {optionLabel("drainage", result.observed_drainage.value)}
              </p>
              <p className="text-[11px] text-forest-900/60">
                {t.sourceTag}: {result.observed_drainage.source}
              </p>
              {result.drainage_note && (
                <p className="text-xs text-forest-900/80 pt-1 border-t border-sky-400/30">
                  {result.drainage_note}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-sand-200 bg-earth-100/50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-earth-700 font-semibold text-sm">
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>{t.colourHeading}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className="h-4 w-4 rounded-full border border-forest-950/20 shrink-0"
                  style={{ backgroundColor: colourSwatch }}
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-forest-900">
                  {optionLabel("soil_colour", result.reported_soil_colour.value)}
                </p>
              </div>
              <p className="text-[11px] text-forest-900/60">
                {t.sourceTag}: {result.reported_soil_colour.source}
              </p>
              <p className="text-xs text-forest-900/75 pt-1 border-t border-earth-700/20">
                {result.soil_colour_note}
              </p>
            </div>
          </div>

          {/* Chemistry non-inference guarantee */}
          <div className="rounded-xl border border-earth-700/30 bg-earth-100/60 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-earth-700">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>{t.chemistryHeading}</span>
            </div>
            <p className="text-xs font-semibold text-forest-900">{t.chemistryNotInferred}</p>
            <p className="text-xs text-forest-900/80">{result.chemistry_status.note}</p>
          </div>

          {/* Next steps */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-forest-900">{t.nextStepsHeading}</h3>
            <p
              className={`text-xs font-semibold ${
                result.lab_test_urgency === "strongly_recommended"
                  ? "text-earth-700"
                  : "text-agri-700"
              }`}
            >
              {result.lab_test_urgency === "strongly_recommended" ? t.labStrong : t.labStandard}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-forest-900/80">
              {result.next_steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] text-forest-900/60 pt-3 border-t border-sand-200">
            {result.methodology_note}
          </p>
          {token && (
            <div className="rounded-xl border border-sand-200 bg-cream/70 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-forest-900">{language === "hi" ? "खेत की रिपोर्ट में सेव करें" : "Save to farm reports"}</h3>
              {farms.length === 0 ? (
                <p className="text-xs text-forest-900/70">{language === "hi" ? "पहले मेरे खेत में खेत जोड़ें।" : "Add a farm in My Farms first to save this check."}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <select value={selectedFarmId} onChange={(event) => setSelectedFarmId(event.target.value)} className="min-h-10 min-w-48 rounded-xl border border-sand-300 bg-white px-3 text-sm text-forest-950">
                    {farms.map((farm) => <option key={farm.id} value={farm.id}>{farm.name}</option>)}
                  </select>
                  <button type="button" onClick={() => void handleSaveReport()} disabled={savingReport || !selectedFarmId} className="min-h-10 rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60">
                    {savingReport ? (language === "hi" ? "सेव हो रहा है…" : "Saving…") : (language === "hi" ? "रिपोर्ट सेव करें" : "Save report")}
                  </button>
                </div>
              )}
              {reportMessage && <p role="status" className="text-xs font-medium text-agri-700">{reportMessage}</p>}
              {reportError && <p role="alert" className="text-xs text-earth-700">{reportError}</p>}
            </div>
          )}
        </div>
      </div>
    );
  }

  const totalSteps = questionnaire.steps.length;
  const currentStep = questionnaire.steps[stepIndex];
  const selectedValue = answers[currentStep.field];
  const progressPercent = Math.round(((stepIndex + 1) / totalSteps) * 100);

  return (
    <div className="space-y-5 max-w-3xl">
      <section className="rounded-2xl bg-warm-white border border-sand-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-forest-900">
            <Camera className="h-5 w-5 text-agri-700" aria-hidden="true" />
            <h2 className="text-lg font-bold">{t.photoTitle}</h2>
          </div>
          <p className="text-sm text-forest-900/75">{t.photoHint}</p>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={(event) => void handlePhotoChange(event)}
          className="hidden"
          aria-label={t.takePhoto}
        />
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => void handlePhotoChange(event)}
          className="hidden"
          aria-label={t.uploadPhoto}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-agri-600 px-4 py-2.5 text-sm font-semibold text-warm-white hover:bg-agri-700"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {t.takePhoto}
          </button>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-sand-300 px-4 py-2.5 text-sm font-semibold text-forest-900 hover:bg-cream"
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
            {t.uploadPhoto}
          </button>
        </div>

        {photoUrl && (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:items-center rounded-xl bg-cream/70 border border-sand-200 p-3">
            <img src={photoUrl} alt={language === "hi" ? "अपलोड की गई मिट्टी की फ़ोटो" : "Uploaded soil sample"} className="w-full max-h-56 object-cover rounded-lg" />
            <div aria-live="polite" className="space-y-2">
              {photoAnalyzing ? (
                <p className="flex items-center gap-2 text-sm text-forest-900"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t.photoChecking}</p>
              ) : photoScreening ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wide text-forest-900/60">{t.photoResult}</p>
                  <p className="text-lg font-bold text-forest-900">
                    {PHOTO_COLOUR_LABELS[photoScreening.colour][language]}
                    <span className="ml-2 text-xs font-medium text-forest-900/60">{Math.round(photoScreening.share * 100)}%</span>
                  </p>
                  <p className="text-xs text-forest-900/70">{t.photoCaveat}</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (photoScreening.colour !== "not_sure") {
                        setAnswers((previous) => ({ ...previous, soil_colour: photoScreening.colour }));
                      }
                      setStepIndex(0);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3 py-2 text-xs font-semibold text-warm-white hover:bg-forest-800"
                  >
                    {t.continueQuestions}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
        )}
        {photoError && <p role="alert" className="rounded-lg border border-earth-700/30 bg-earth-100/60 p-3 text-xs text-earth-700">{photoError}</p>}
      </section>

      <div className="rounded-2xl bg-warm-white border border-sand-200 p-6 sm:p-7 shadow-xs space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-forest-900">{t.title}</h2>
          <p className="text-sm text-forest-900/75">{t.subtitle}</p>
        </div>

        {/* Progress indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-forest-900/70">
            <span>{t.stepOf(stepIndex + 1, totalSteps)}</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-cream overflow-hidden">
            <div
              className="h-full rounded-full bg-agri-600 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Current Question */}
        <div className="space-y-4">
          <h3 className="text-base sm:text-lg font-semibold text-forest-900">
            {language === "hi" ? currentStep.prompt_hi : currentStep.prompt_en}
          </h3>

          {currentStep.has_ribbon_illustration && (
            <RibbonIllustration language={language} selectedOption={selectedValue} />
          )}

          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup">
            {currentStep.options.map((opt) => {
              const isSelected = selectedValue === opt.value;
              const label = language === "hi" ? opt.label_hi : opt.label_en;
              const hint = language === "hi" ? opt.hint_hi : opt.hint_en;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() =>
                    setAnswers((prev) => ({ ...prev, [currentStep.field]: opt.value }))
                  }
                  className={`text-left rounded-xl border p-3.5 transition-all space-y-1 ${
                    isSelected
                      ? "border-agri-600 bg-agri-100/70 ring-1 ring-agri-600"
                      : "border-sand-200 bg-warm-white hover:border-agri-600/50 hover:bg-cream/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-forest-900">{label}</span>
                    {currentStep.field === "soil_colour" && (
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-forest-950/20 shrink-0"
                        style={{ backgroundColor: COLOUR_SWATCHES[opt.value] ?? "#9ca3af" }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  {hint && <p className="text-xs text-forest-900/70">{hint}</p>}
                </button>
              );
            })}
          </div>
        </div>

        {submitError && (
          <div className="rounded-xl bg-earth-100 border border-earth-700/30 p-3 text-xs text-earth-700">
            {submitError}
          </div>
        )}

        {/* Navigation buttons */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-sand-200">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 px-4 py-2 text-sm font-medium text-forest-900 hover:bg-cream disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.back}</span>
          </button>

          {stepIndex < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900 px-5 py-2 text-sm font-medium text-warm-white hover:bg-forest-800"
            >
              <span>{t.next}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-2 rounded-xl bg-agri-600 px-5 py-2 text-sm font-semibold text-warm-white hover:bg-agri-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{t.submit}</span>
            </button>
          )}
        </div>

        <p className="text-[11px] text-forest-900/65">
          {language === "hi"
            ? questionnaire.scientific_disclaimer_hi
            : questionnaire.scientific_disclaimer_en}
        </p>
      </div>

      {/* Lab/sensor note */}
      <div className="grid gap-4">
        <div className="rounded-2xl bg-warm-white border border-sand-200 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-forest-900">
            <FlaskConical className="h-4 w-4 text-earth-700" aria-hidden="true" />
            <span>{t.manualNoteTitle}</span>
          </div>
          <p className="text-xs text-forest-900/70">{t.manualNoteBody}</p>
        </div>
      </div>
    </div>
  );
}


