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
  children,
}: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelect = (id: NavId) => {
    onSelectNav(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-cream text-forest-950 flex flex-col lg:flex-row">
      {/* Mobile overlay */}
      {drawerOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-forest-950/40 lg:hidden"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 transform bg-forest-900 text-warm-white transition-transform duration-200 lg:static lg:translate-x-0 flex flex-col ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-forest-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-600 text-warm-white shadow-sm">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight">FARmgrowth</p>
              <p className="text-xs text-agri-100/80">{t.phaseBadge}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-agri-100 hover:bg-forest-800 lg:hidden"
            onClick={() => setDrawerOpen(false)}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ORDER.map((id) => {
            const Icon = NAV_ICONS[id];
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors text-left ${
                  isActive
                    ? "bg-agri-600 text-warm-white shadow-sm"
                    : "text-agri-100/90 hover:bg-forest-800 hover:text-warm-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.nav[id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-forest-800">
          <div className="rounded-xl bg-forest-800/80 p-3 text-xs text-agri-100/90 leading-relaxed flex gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-agri-100 mt-0.5" aria-hidden="true" />
            <span>{t.regionValue}</span>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-sand-200 bg-warm-white/95 backdrop-blur px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              className="rounded-lg border border-sand-200 p-2 text-forest-900 hover:bg-cream lg:hidden"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-forest-900 truncate">
                {t.nav[activeNav]}
              </h1>
              <p className="hidden sm:block text-xs text-forest-900/65 truncate">{t.appTagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Honest live API health pill */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border ${
                apiStatus === "connected"
                  ? "bg-agri-100 border-agri-600/30 text-forest-900"
                  : apiStatus === "unavailable"
                    ? "bg-earth-100 border-earth-700/30 text-earth-700"
                    : "bg-sky-100 border-sky-400/40 text-sky-600"
              }`}
              title={apiHealth ? `${apiHealth.service} v${apiHealth.version}` : undefined}
            >
              {apiStatus === "connected" ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : apiStatus === "unavailable" ? (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span className="hidden md:inline">
                {apiStatus === "connected"
                  ? t.apiConnected
                  : apiStatus === "unavailable"
                    ? t.apiUnavailable
                    : t.apiChecking}
              </span>
              {apiStatus === "unavailable" && (
                <button
                  type="button"
                  onClick={onRetryHealth}
                  className="ml-1 underline font-semibold hover:opacity-80"
                >
                  {t.retryCheck}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              data-testid="language-toggle"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand-200 bg-warm-white px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-cream transition-colors"
              aria-label={language === "en" ? "Switch language to Hindi" : "Switch language to English"}
            >
              <Globe className="h-3.5 w-3.5 text-agri-700" aria-hidden="true" />
              <span>{t.languageLabel}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-6xl w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-sand-200 bg-warm-white px-4 sm:px-6 py-4 text-xs text-forest-900/75">
          <p className="max-w-6xl mx-auto">{t.disclaimer}</p>
        </footer>
      </div>
    </div>
  );
}
