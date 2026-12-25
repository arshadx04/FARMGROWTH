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
import { useEffect, useState, type ChangeEvent } from "react";
import {
  fetchSoilQuestionnaire,
  identifySoil,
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
}

const INITIAL_ANSWERS: SmartSoilIdentifyRequest = {
  soil_feel: "not_sure",
  wet_ribbon: "not_sure",
  drainage: "not_sure",
  soil_colour: "not_sure",
};

export function SmartSoilView({ language }: SmartSoilViewProps) {
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<SmartSoilIdentifyRequest>(INITIAL_ANSWERS);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SmartSoilIdentifyResponse | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);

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

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPhotoName(file ? file.name : null);
  };

  const handleReset = () => {
    setAnswers(INITIAL_ANSWERS);
    setStepIndex(0);
    setResult(null);
    setSubmitError(null);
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
          photoTitle: "वैकल्पिक मिट्टी फ़ोटो (भविष्य में छवि विश्लेषण)",
          photoHint:
            "अभी केवल संदर्भ के लिए फ़ाइल नाम सहेजा जाता है। छवि से नकली मिट्टी पहचान नहीं की जाती।",
          manualNoteTitle: "मैनुअल प्रयोगशाला रिपोर्ट और सेंसर डेटा",
          manualNoteBody:
            "प्रयोगशाला मान (N, P, K, pH, EC) दर्ज करने और खेत से जोड़ने की सुविधा चरण 4 में जोड़ी जाएगी।",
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
          photoTitle: "Optional Soil Photograph (future image analysis)",
          photoHint:
            "File selection is kept as a placeholder reference only. No fake image classification is performed.",
          manualNoteTitle: "Manual Lab Report & Sensor Data",
          manualNoteBody:
            "Saving laboratory measurements (N, P, K, pH, EC) to your farm profile arrives in Phase 4, and ESP32 sensor integration in Phase 8.",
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

      {/* Optional photo placeholder & lab/sensor note */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-warm-white border border-sand-200 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-forest-900">
            <Camera className="h-4 w-4 text-agri-700" aria-hidden="true" />
            <span>{t.photoTitle}</span>
          </div>
          <p className="text-xs text-forest-900/70">{t.photoHint}</p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            className="block w-full text-xs text-forest-900 file:mr-3 file:rounded-lg file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-forest-900 hover:file:bg-sand-200"
          />
          {photoName && <p className="text-[11px] text-agri-700">Selected: {photoName}</p>}
        </div>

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
