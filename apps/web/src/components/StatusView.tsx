import { CheckCircle2, Clock, ShieldCheck, Sprout } from "lucide-react";
import { MODULE_ITEMS, type ModuleItem } from "../data/modules";
import type { Language, NavId, Translations } from "../lib/i18n";

interface HomeViewProps {
  language: Language;
  t: Translations;
  onSelectNav: (nav: NavId) => void;
}

export function HomeView({ language, t, onSelectNav }: HomeViewProps) {
  return (
    <div className="space-y-6">
      {/* Hero section */}
      <section className="rounded-2xl bg-forest-900 text-warm-white p-6 sm:p-8 shadow-sm border border-forest-800">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-600/30 border border-agri-100/25 px-3 py-1 text-xs font-medium text-agri-100">
            <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
            {t.phaseBadge}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
            {t.heroTitle}
          </h2>
          <p className="text-sm sm:text-base text-agri-100/90 leading-relaxed">{t.heroSubtitle}</p>
          <div className="pt-2 flex flex-wrap gap-3 text-xs">
            <span className="rounded-lg bg-forest-800 px-3 py-1.5 text-agri-100">
              {t.regionLabel}: <strong>{t.regionValue}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Scientific guardrails */}
      <section className="rounded-2xl bg-warm-white border border-sand-200 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="rounded-lg bg-agri-100 p-2 text-agri-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-forest-900">
            {t.guardrailsTitle}
          </h3>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {t.guardrails.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl bg-cream/70 border border-sand-200 p-3.5 text-sm text-forest-900/90"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-agri-600 mt-0.5" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Module roadmap cards */}
      <section className="space-y-4">
        <h3 className="text-base sm:text-lg font-semibold text-forest-900">
          {t.statusSectionTitle}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULE_ITEMS.filter((item) => item.id !== "home").map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNav(item.id)}
              className="text-left rounded-2xl bg-warm-white border border-sand-200 p-5 hover:border-agri-600/60 hover:shadow-sm transition-all flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-semibold text-forest-900 text-sm">{t.nav[item.id]}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    item.status === "active"
                      ? "bg-agri-100 text-forest-900"
                      : "bg-earth-100 text-earth-700"
                  }`}
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {item.phase}
                </span>
              </div>
              <p className="text-xs text-forest-900/75 leading-relaxed">
                {language === "en" ? item.descriptionEn : item.descriptionHi}
              </p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

interface PlannedModuleViewProps {
  moduleItem: ModuleItem;
  language: Language;
  t: Translations;
}

export function PlannedModuleView({ moduleItem, language, t }: PlannedModuleViewProps) {
  return (
    <section className="rounded-2xl bg-warm-white border border-sand-200 p-6 sm:p-8 shadow-xs space-y-5 max-w-2xl">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-earth-100 text-earth-700 px-3 py-1 text-xs font-semibold">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {t.plannedBadge}
        </span>
        <span className="inline-flex items-center rounded-full bg-sky-100 text-sky-600 px-3 py-1 text-xs font-semibold">
          {t.phaseLabel}: {moduleItem.phase}
        </span>
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold text-forest-900">{t.nav[moduleItem.id]}</h2>
        <p className="text-sm font-medium text-forest-900/80">{t.plannedHeading}</p>
        <p className="text-sm text-forest-900/75 leading-relaxed">
          {language === "en" ? moduleItem.descriptionEn : moduleItem.descriptionHi}
        </p>
      </div>

      <div className="rounded-xl bg-cream border border-sand-200 p-4 text-xs text-forest-900/80 space-y-1.5">
        <p>{t.plannedNotice}</p>
        <p className="font-medium text-earth-700">{t.noFakeDataNote}</p>
      </div>
    </section>
  );
}
