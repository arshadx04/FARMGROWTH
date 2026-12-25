import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  CloudSun,
  Droplets,
  Leaf,
  MapPin,
  ShieldCheck,
  Sprout,
  SunMedium,
  Waves,
} from "lucide-react";
import { MODULE_ITEMS, type ModuleItem } from "../data/modules";
import type { ReactNode } from "react";
import type { Language, NavId, Translations } from "../lib/i18n";

interface HomeViewProps {
  language: Language;
  t: Translations;
  onSelectNav: (nav: NavId) => void;
}

const COPY = {
  en: {
    eyebrow: "FIELD NOTES · MADHYA PRADESH",
    title: `Make your next
farm decision with confidence.`,
    intro: "Practical guidance for the choices that shape every season. Start with your soil, check the weather, and compare crops that suit your field.",
    soil: "Understand your soil",
    soilText: "A simple, guided field check to understand texture and drainage.",
    weather: "Plan around the weather",
    weatherText: "See current conditions and the forecast before you sow.",
    crops: "Explore suitable crops",
    cropsText: "Compare early crop matches using the details you know.",
    start: "Get started",
    quickStart: "A good place to begin",
    quickIntro: "Choose the question you want to answer today.",
    trust: "Guidance you can trust",
    trustIntro: "Clear about what we know, what we estimate, and what needs a lab test.",
    region: "Starting in Madhya Pradesh, India",
    regionText: "Local context first. More regions can be added as verified data becomes available.",
    principles: [
      "No nutrient values are guessed from colour or a field questionnaire.",
      "Farmer observations are clearly separated from sensor and laboratory measurements.",
      "Recommendations are decision support; local expertise still matters.",
    ],
    more: "Explore the platform",
    moreIntro: "See what is available today and what is being built.",
    open: "Open",
    available: "Available",
  },
  hi: {
    eyebrow: "खेत की जानकारी · मध्य प्रदेश",
    title: `अगला कृषि निर्णय
भरोसे के साथ लें।`,
    intro: "हर मौसम के अहम फैसलों के लिए व्यावहारिक मार्गदर्शन। मिट्टी से शुरुआत करें, मौसम देखें और अपने खेत के अनुकूल फसलों की तुलना करें।",
    soil: "अपनी मिट्टी समझें",
    soilText: "बनावट और जल निकासी समझने के लिए आसान चरणबद्ध जाँच।",
    weather: "मौसम के अनुसार योजना बनाएँ",
    weatherText: "बुवाई से पहले वर्तमान स्थिति और पूर्वानुमान देखें।",
    crops: "उपयुक्त फसलें देखें",
    cropsText: "अपने खेत की जानकारी से शुरुआती फसल विकल्पों की तुलना करें।",
    start: "शुरू करें",
    quickStart: "शुरुआत यहाँ से करें",
    quickIntro: "आज जिस सवाल का जवाब चाहिए, उसे चुनें।",
    trust: "भरोसेमंद मार्गदर्शन",
    trustIntro: "क्या ज्ञात है, क्या अनुमान है और किसके लिए प्रयोगशाला जाँच चाहिए—यह स्पष्ट।",
    region: "मध्य प्रदेश, भारत से शुरुआत",
    regionText: "पहले स्थानीय संदर्भ। सत्यापित जानकारी मिलने पर अन्य क्षेत्रों को जोड़ा जा सकता है।",
    principles: [
      "रंग या खेत की प्रश्नावली से पोषक मानों का अनुमान नहीं लगाया जाता।",
      "किसान के अवलोकन, सेंसर और प्रयोगशाला माप अलग-अलग दिखाए जाते हैं।",
      "सुझाव निर्णय में मदद करते हैं; स्थानीय विशेषज्ञ की सलाह भी महत्वपूर्ण है।",
    ],
    more: "प्लेटफ़ॉर्म देखें",
    moreIntro: "आज उपलब्ध सुविधाएँ और आगे बन रही सुविधाएँ देखें।",
    open: "खोलें",
    available: "उपलब्ध",
  },
} as const;

function FieldIllustration() {
  return (
    <div className="relative mx-auto aspect-[1.12/1] w-full max-w-[440px]" aria-hidden="true">
      <div className="absolute inset-[5%] rounded-[2.25rem] bg-[#dfe9c5]" />
      <div className="absolute right-[14%] top-[12%] grid h-16 w-16 place-items-center rounded-full bg-[#f6cd77] shadow-[0_0_0_14px_rgba(246,205,119,.16)] sm:h-20 sm:w-20">
        <SunMedium className="h-9 w-9 text-[#9c6a26] sm:h-10 sm:w-10" strokeWidth={1.5} />
      </div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 440 390" fill="none">
        <path d="M20 202c58-48 112-54 163-32 49 21 73 20 123-5 43-22 77-20 114 2v206H20V202Z" fill="#8eae6b" />
        <path d="M20 237c65-33 112-25 161-4 49 21 79 18 125-5 39-20 79-16 114 4v141H20V237Z" fill="#5f8752" />
        <path d="M20 271c57-20 106-12 152 7 54 22 89 22 139 1 41-17 77-13 109 5v89H20v-102Z" fill="#315e42" />
        <path d="M-2 320c66-21 116-16 171 4 54 20 95 20 149-1 45-17 89-13 129 7" stroke="#d4c28d" strokeWidth="3" strokeLinecap="round" />
        <path d="M-2 343c66-21 116-16 171 4 54 20 95 20 149-1 45-17 89-13 129 7" stroke="#d4c28d" strokeWidth="3" strokeLinecap="round" />
        <path d="M-2 366c66-21 116-16 171 4 54 20 95 20 149-1 45-17 89-13 129 7" stroke="#d4c28d" strokeWidth="3" strokeLinecap="round" />
        <path d="m97 199 5-16m-5 16-9-11m9 11 11-9m37-9 4-14m-4 14-8-9m8 9 9-8m161-9 5-17m-5 17-9-10m9 10 10-9" stroke="#315e42" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="absolute bottom-[14%] left-[7%] flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white/90 px-3.5 py-3 shadow-lg shadow-forest-950/10 backdrop-blur sm:left-0 sm:px-4">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-agri-100 text-agri-700">
          <Sprout className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-[10px] font-bold uppercase tracking-[.15em] text-forest-900/55">FarmGrowth</span>
          <span className="block text-xs font-semibold text-forest-900 sm:text-sm">Rooted in your field</span>
        </span>
      </div>
      <div className="absolute right-[4%] top-[39%] rounded-xl border border-white/70 bg-white/90 p-3 shadow-lg shadow-forest-950/10 backdrop-blur sm:right-0">
        <Waves className="h-5 w-5 text-sky-600" />
      </div>
    </div>
  );
}

export function HomeView({ language, t, onSelectNav }: HomeViewProps) {
  const copy = COPY[language];

  return (
    <div className="space-y-10 pb-6">
      <section className="relative isolate overflow-hidden rounded-[2rem] border border-[#dce6ce] bg-[#eef2e5] px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
        <div className="absolute -left-20 -top-28 -z-10 h-72 w-72 rounded-full bg-white/55 blur-3xl" />
        <div className="grid items-center gap-5 lg:grid-cols-[1.02fr_.98fr]">
          <div className="relative z-10 max-w-xl py-2">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-agri-700/15 bg-white/75 px-3.5 py-2 text-[11px] font-bold tracking-[.13em] text-agri-700">
              <span className="h-2 w-2 rounded-full bg-agri-600" />
              {copy.eyebrow}
            </div>
            <h2 className="font-display whitespace-pre-line text-4xl font-semibold leading-[1.08] tracking-[-.045em] text-forest-950 sm:text-5xl lg:text-[3.55rem]">
              {copy.title}
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-forest-900/75 sm:text-base">
              {copy.intro}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectNav("smartsoil")}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-forest-900 px-5 text-sm font-semibold text-white shadow-lg shadow-forest-900/15 transition hover:-translate-y-0.5 hover:bg-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-900"
              >
                <Sprout className="h-4 w-4" aria-hidden="true" />
                {copy.start}
                <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-2 px-2 text-xs font-medium text-forest-900/65">
                <MapPin className="h-4 w-4 text-agri-700" aria-hidden="true" />
                {copy.region}
              </span>
            </div>
          </div>
          <FieldIllustration />
        </div>
      </section>

      <section aria-labelledby="quick-start-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[.16em] text-agri-700">{copy.start}</p>
            <h3 id="quick-start-heading" className="font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl">
              {copy.quickStart}
            </h3>
            <p className="mt-1.5 text-sm text-forest-900/65">{copy.quickIntro}</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <QuickAction
            icon={<Leaf className="h-5 w-5" aria-hidden="true" />}
            number="01"
            title={copy.soil}
            description={copy.soilText}
            tone="green"
            onClick={() => onSelectNav("smartsoil")}
            action={copy.open}
          />
          <QuickAction
            icon={<CloudSun className="h-5 w-5" aria-hidden="true" />}
            number="02"
            title={copy.weather}
            description={copy.weatherText}
            tone="blue"
            onClick={() => onSelectNav("weather")}
            action={copy.open}
          />
          <QuickAction
            icon={<Sprout className="h-5 w-5" aria-hidden="true" />}
            number="03"
            title={copy.crops}
            description={copy.cropsText}
            tone="gold"
            onClick={() => onSelectNav("recommendations")}
            action={copy.open}
          />
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.12fr_.88fr]">
        <div className="rounded-[1.5rem] border border-sand-200 bg-warm-white p-6 sm:p-7">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-agri-100 text-agri-700">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-xl font-semibold text-forest-950">{copy.trust}</h3>
              <p className="mt-1 text-sm leading-6 text-forest-900/65">{copy.trustIntro}</p>
            </div>
          </div>
          <ul className="space-y-3">
            {copy.principles.map((principle) => (
              <li key={principle} className="flex gap-3 text-sm leading-6 text-forest-900/80">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-agri-600" aria-hidden="true" />
                <span>{principle}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative overflow-hidden rounded-[1.5rem] bg-forest-900 p-6 text-white sm:p-7">
          <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/10" />
          <div className="absolute -right-6 -top-10 h-36 w-36 rounded-full border border-white/10" />
          <div className="relative">
            <span className="mb-5 grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#dce8bb]">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="font-display text-xl font-semibold">{copy.region}</h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-white/70">{copy.regionText}</p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white/80">
              <Droplets className="h-4 w-4 text-[#bdd89b]" aria-hidden="true" />
              {language === "hi" ? "मिट्टी · मौसम · फसल" : "Soil · weather · crops"}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="platform-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="platform-heading" className="font-display text-2xl font-semibold tracking-tight text-forest-950">{copy.more}</h3>
            <p className="mt-1 text-sm text-forest-900/65">{copy.moreIntro}</p>
          </div>
          <span className="text-xs font-medium text-forest-900/55">{t.phaseBadge}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {MODULE_ITEMS.filter((item) => item.id !== "home").map((item) => {
            const ready = item.status === "active";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className="group flex min-h-28 items-start gap-3 rounded-2xl border border-sand-200 bg-warm-white p-4 text-left transition hover:-translate-y-0.5 hover:border-agri-600/40 hover:shadow-md hover:shadow-forest-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-agri-700"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream text-agri-700">
                  {ready ? <Sprout className="h-5 w-5" aria-hidden="true" /> : <BookOpen className="h-5 w-5" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-forest-950">{t.nav[item.id]}</span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${ready ? "bg-agri-100 text-agri-700" : "bg-cream text-earth-700"}`}>
                      {ready ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <Clock3 className="h-3 w-3" aria-hidden="true" />}
                      {ready ? copy.available : item.phase}
                    </span>
                  </span>
                  <span className="mt-1.5 block text-xs leading-5 text-forest-900/65">
                    {language === "en" ? item.descriptionEn : item.descriptionHi}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex items-start gap-3 rounded-2xl border border-sand-200/80 bg-[#faf8f1] px-4 py-4 text-xs leading-5 text-forest-900/65 sm:px-5">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-agri-700" aria-hidden="true" />
        <p>{t.disclaimer}</p>
      </section>
    </div>
  );
}

interface QuickActionProps {
  icon: ReactNode;
  number: string;
  title: string;
  description: string;
  tone: "green" | "blue" | "gold";
  action: string;
  onClick: () => void;
}

function QuickAction({ icon, number, title, description, tone, action, onClick }: QuickActionProps) {
  const toneClass = {
    green: "bg-agri-100 text-agri-700",
    blue: "bg-sky-100 text-sky-600",
    gold: "bg-[#f6eed9] text-[#916c25]",
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-2xl border border-sand-200 bg-warm-white p-5 text-left transition hover:-translate-y-1 hover:border-agri-600/40 hover:shadow-xl hover:shadow-forest-950/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-agri-700"
    >
      <span className="flex items-center justify-between">
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${toneClass}`}>{icon}</span>
        <span className="text-xs font-semibold tracking-[.12em] text-forest-900/35">{number}</span>
      </span>
      <span className="mt-5 block text-base font-semibold tracking-tight text-forest-950">{title}</span>
      <span className="mt-2 block min-h-12 text-sm leading-6 text-forest-900/65">{description}</span>
      <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-agri-700">
        {action}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </button>
  );
}

interface PlannedModuleViewProps {
  moduleItem: ModuleItem;
  language: Language;
  t: Translations;
}

export function PlannedModuleView({ moduleItem, language, t }: PlannedModuleViewProps) {
  return (
    <section className="mx-auto max-w-2xl rounded-3xl border border-sand-200 bg-warm-white p-6 shadow-sm sm:p-9">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-earth-100 px-3 py-1.5 text-xs font-semibold text-earth-700">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          {t.plannedBadge}
        </span>
        <span className="rounded-full bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-600">
          {t.phaseLabel}: {moduleItem.phase}
        </span>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-forest-950">{t.nav[moduleItem.id]}</h2>
        <p className="text-sm font-medium text-forest-900/80">{t.plannedHeading}</p>
        <p className="text-sm leading-7 text-forest-900/70">
          {language === "en" ? moduleItem.descriptionEn : moduleItem.descriptionHi}
        </p>
      </div>

      <div className="mt-7 rounded-2xl border border-sand-200 bg-cream/70 p-4 text-sm leading-6 text-forest-900/75">
        <p>{t.plannedNotice}</p>
        <p className="mt-2 font-medium text-earth-700">{t.noFakeDataNote}</p>
      </div>
    </section>
  );
}
