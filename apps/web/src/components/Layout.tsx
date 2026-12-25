import {
  BookOpen,
  CloudSun,
  Cpu,
  FileText,
  Home,
  LayoutDashboard,
  Layers,
  MapPin,
  Menu,
  RefreshCw,
  Settings,
  Sprout,
  User,
  X,
  Globe,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { HealthResponse } from "../lib/api";
import type { Language, NavId, Translations } from "../lib/i18n";

const NAV_ICONS: Record<NavId, typeof Home> = {
  home: Home,
  dashboard: LayoutDashboard,
  farms: MapPin,
  smartsoil: Layers,
  weather: CloudSun,
  recommendations: Sprout,
  crops: BookOpen,
  iot: Cpu,
  reports: FileText,
  profile: User,
  settings: Settings,
};

export type ApiStatus = "checking" | "connected" | "unavailable";

interface LayoutProps {
  activeNav: NavId;
  onSelectNav: (nav: NavId) => void;
  language: Language;
  onToggleLanguage: () => void;
  t: Translations;
  apiStatus: ApiStatus;
  apiHealth: HealthResponse | null;
  onRetryHealth: () => void;
  userName: string;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ORDER: NavId[] = [
  "home",
  "dashboard",
  "farms",
  "smartsoil",
  "weather",
  "recommendations",
  "crops",
  "iot",
  "reports",
  "profile",
  "settings",
];

export function Layout({
  activeNav,
  onSelectNav,
  language,
  onToggleLanguage,
  t,
  apiStatus,
  apiHealth,
  onRetryHealth,
  userName,
  onLogout,
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelect = (id: NavId) => {
    onSelectNav(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f5f4ed] text-forest-950 lg:flex">
      {drawerOpen && (
        <button
          type="button"
          aria-label={language === "en" ? "Close navigation menu" : "नेविगेशन मेन्यू बंद करें"}
          className="fixed inset-0 z-30 bg-forest-950/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(19rem,88vw)] flex-col border-r border-white/5 bg-[#173c2c] text-white shadow-2xl shadow-forest-950/10 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-[17rem] lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 pb-5 pt-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleSelect("home")}
              className="flex items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c9e2aa]"
              aria-label="FarmGrowth home"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#d6e7b8] text-[#244f36] shadow-lg shadow-black/10">
                <Sprout className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[17px] font-bold tracking-[-.03em]">FarmGrowth</span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[.16em] text-[#c9d9c5]/65">
                  Farmer field guide
                </span>
              </span>
            </button>
            <button
              type="button"
              aria-label={language === "en" ? "Close menu" : "मेन्यू बंद करें"}
              className="rounded-xl p-2 text-white/65 transition hover:bg-white/10 hover:text-white lg:hidden"
              onClick={() => setDrawerOpen(false)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mx-4 border-t border-white/10" />
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.17em] text-white/40">
            {language === "en" ? "Your field" : "आपका खेत"}
          </p>
          {NAV_ORDER.map((id) => {
            const Icon = NAV_ICONS[id];
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                aria-current={isActive ? "page" : undefined}
                className={`group flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-left text-[13px] font-medium transition ${
                  isActive
                    ? "bg-[#d6e7b8] text-[#1a432d] shadow-sm"
                    : "text-[#e5ecdf]/75 hover:bg-white/[.07] hover:text-white"
                }`}
              >
                <Icon className={`h-[17px] w-[17px] shrink-0 ${isActive ? "text-[#2d6a43]" : "text-white/55 group-hover:text-white/85"}`} aria-hidden="true" />
                <span className="flex-1 truncate">{t.nav[id]}</span>
                {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#468458]" />}
              </button>
            );
          })}
        </nav>

        <div className="p-4">
          <div className="rounded-2xl border border-white/10 bg-white/[.055] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#dce8cf]">
              <ShieldCheck className="h-4 w-4 text-[#c3d99e]" aria-hidden="true" />
              {language === "en" ? "Grounded in real data" : "वास्तविक जानकारी पर आधारित"}
            </div>
            <p className="mt-1.5 pl-6 text-[11px] leading-5 text-white/55">{t.regionValue}</p>
          </div>
          <p className="px-2 pb-1 pt-4 text-[10px] text-white/35">© 2026 FarmGrowth</p>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-[4.5rem] items-center justify-between gap-3 border-b border-[#e9e6dc] bg-[#faf9f5]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label={language === "en" ? "Open navigation menu" : "नेविगेशन मेन्यू खोलें"}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sand-200 bg-warm-white text-forest-900 transition hover:bg-cream lg:hidden"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-forest-950 sm:text-base">{t.nav[activeNav]}</h1>
              <p className="hidden truncate text-[11px] text-forest-900/50 sm:block">{t.appTagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className={`inline-flex min-h-9 items-center gap-2 rounded-xl border px-2.5 text-[11px] font-semibold ${
                apiStatus === "connected"
                  ? "border-agri-600/15 bg-agri-100/80 text-forest-900"
                  : apiStatus === "unavailable"
                    ? "border-earth-700/15 bg-earth-100 text-earth-700"
                    : "border-sky-400/20 bg-sky-100 text-sky-600"
              }`}
              title={apiHealth ? `${apiHealth.service} v${apiHealth.version}` : undefined}
              role="status"
              aria-live="polite"
            >
              {apiStatus === "connected" ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : apiStatus === "unavailable" ? (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {apiStatus === "connected" ? t.apiConnected : apiStatus === "unavailable" ? t.apiUnavailable : t.apiChecking}
              </span>
              {apiStatus === "unavailable" && (
                <button type="button" onClick={onRetryHealth} className="underline decoration-current/40 underline-offset-2 hover:decoration-current">
                  {t.retryCheck}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              data-testid="language-toggle"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-sand-200 bg-warm-white px-2.5 text-xs font-semibold text-forest-900 transition hover:border-agri-600/30 hover:bg-white sm:px-3"
              aria-label={language === "en" ? "Switch language to Hindi" : "हिंदी से अंग्रेज़ी में बदलें"}
            >
              <Globe className="h-3.5 w-3.5 text-agri-700" aria-hidden="true" />
              <span>{t.languageLabel}</span>
            </button>
            <button type="button" onClick={onLogout} title={language === "en" ? `Sign out ${userName}` : `${userName} साइन आउट`} aria-label={language === "en" ? `Sign out ${userName}` : `${userName} साइन आउट`} className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-sand-200 bg-warm-white px-2.5 text-xs font-semibold text-forest-900 transition hover:border-agri-600/30 hover:bg-white sm:px-3">
              <User className="h-3.5 w-3.5 text-agri-700" aria-hidden="true" /> <span className="hidden max-w-28 truncate sm:inline">{userName}</span> <span className="text-forest-900/45">{language === "en" ? "Sign out" : "साइन आउट"}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">
          {children}
        </main>

        <footer className="border-t border-[#e9e6dc] px-4 py-4 sm:px-7 lg:px-10">
          <p className="mx-auto max-w-[1440px] text-[11px] leading-5 text-forest-900/55">{t.disclaimer}</p>
        </footer>
      </div>
    </div>
  );
}
