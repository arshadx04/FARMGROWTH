import { useCallback, useEffect, useState } from "react";
import { AuthView } from "./components/AuthView";
import { Layout, type ApiStatus } from "./components/Layout";
import { FarmPlanView } from "./components/FarmPlanView";
import { CropLibraryView, DashboardView, FarmsView, IotView, ProfileView, ReportsView, SettingsView } from "./components/ManageViews";
import { SmartSoilView } from "./components/SmartSoilView";
import { HomeView, PlannedModuleView } from "./components/StatusView";
import { WeatherView } from "./components/WeatherView";
import { MODULE_ITEMS } from "./data/modules";
import { fetchApiHealth, fetchCurrentUser, logoutUser, readAuthSession, readSelectedCropPlan, storeAuthSession, storeSelectedCropPlan, type AuthSession, type AuthUser, type HealthResponse, type SelectedCropPlan } from "./lib/api";
import { TRANSLATIONS, type Language, type NavId } from "./lib/i18n";

export function App() {
  const [activeNav, setActiveNav] = useState<NavId>("home");
  const [language, setLanguage] = useState<Language>(() => import.meta.env.VITE_DEFAULT_LANGUAGE === "hi" ? "hi" : "en");
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [apiHealth, setApiHealth] = useState<HealthResponse | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => readAuthSession());
  const [selectedCropPlan, setSelectedCropPlan] = useState<SelectedCropPlan | null>(() => readSelectedCropPlan());
  const [authReady, setAuthReady] = useState(false);
  const [guestSoilCheck, setGuestSoilCheck] = useState(false);

  useEffect(() => {
    const saved = readAuthSession();
    if (!saved) { setAuthReady(true); return; }
    let active = true;
    void fetchCurrentUser(saved.access_token).then((user: AuthUser) => {
      if (active) { setSession({ ...saved, user }); setLanguage(user.profile.preferred_language); }
    }).catch(() => { if (active) { storeAuthSession(null); setSession(null); } })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  const checkHealth = useCallback(async (signal?: AbortSignal) => {
    setApiStatus("checking");
    try {
      const data = await fetchApiHealth(signal);
      setApiHealth(data);
      setApiStatus("connected");
    } catch {
      if (signal?.aborted) return;
      setApiHealth(null);
      setApiStatus("unavailable");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const t = TRANSLATIONS[language];
  const selectedModule = MODULE_ITEMS.find((item) => item.id === activeNav) ?? MODULE_ITEMS[0];

  if (!authReady) return <div className="grid min-h-screen place-items-center bg-[#f6f5ef] text-forest-900"><p className="animate-pulse">FARmgrowth</p></div>;
  if (!session && guestSoilCheck) return (
    <main className="min-h-screen bg-[#f6f5ef] px-4 py-5 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex items-center justify-between gap-3">
          <a href="#home" onClick={(event) => { event.preventDefault(); setGuestSoilCheck(false); }} className="font-bold text-forest-900">FARmgrowth</a>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setLanguage((previous) => previous === "en" ? "hi" : "en")} className="rounded-full border border-[#d8dfd5] bg-white px-3 py-2 text-xs font-semibold text-forest-800">{language === "en" ? "हिंदी" : "English"}</button>
            <button type="button" onClick={() => setGuestSoilCheck(false)} className="rounded-full border border-[#d8dfd5] bg-white px-3 py-2 text-xs font-semibold text-forest-800">{language === "en" ? "Back to sign in" : "साइन इन पर लौटें"}</button>
          </div>
        </header>
        <SmartSoilView language={language} />
      </div>
    </main>
  );
  if (!session) return <AuthView language={language} onLanguage={() => setLanguage((prev) => prev === "en" ? "hi" : "en")} onTrySoil={() => setGuestSoilCheck(true)} onAuthenticated={(next) => { storeAuthSession(next); setLanguage(next.user.profile.preferred_language ?? language); setSession(next); }} />;
  const handleLogout = async () => {
    try { await logoutUser(session.access_token); } catch { /* Clear the local session even when the API is offline. */ }
    storeAuthSession(null); setSession(null);
  };

  return (
    <Layout
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      language={language}
      onToggleLanguage={() => setLanguage((prev) => (prev === "en" ? "hi" : "en"))}
      t={t}
      apiStatus={apiStatus}
      apiHealth={apiHealth}
      onRetryHealth={() => void checkHealth()}
      userName={session.user.profile.full_name}
      onLogout={() => void handleLogout()}
    >
      {activeNav === "home" ? (
        <HomeView language={language} t={t} onSelectNav={setActiveNav} />
      ) : activeNav === "dashboard" ? (
        <DashboardView token={session.access_token} language={language} user={session.user} onNavigate={setActiveNav} />
      ) : activeNav === "farms" ? (
        <FarmsView token={session.access_token} language={language} />
      ) : activeNav === "smartsoil" ? (
        <SmartSoilView language={language} token={session.access_token} />
      ) : activeNav === "weather" ? (
        <WeatherView language={language} selectedCropPlan={selectedCropPlan} onClearCropPlan={() => { storeSelectedCropPlan(null); setSelectedCropPlan(null); }} />
      ) : activeNav === "recommendations" ? (
        <FarmPlanView language={language} token={session.access_token} onNavigate={setActiveNav} onSelectCrop={(plan) => { storeSelectedCropPlan(plan); setSelectedCropPlan(plan); setActiveNav("weather"); }} />
      ) : activeNav === "crops" ? (
        <CropLibraryView language={language} />
      ) : activeNav === "iot" ? (
        <IotView token={session.access_token} language={language} />
      ) : activeNav === "reports" ? (
        <ReportsView token={session.access_token} language={language} />
      ) : activeNav === "profile" ? (
        <ProfileView token={session.access_token} user={session.user} language={language} onSaved={(user) => { const next = { ...session, user }; storeAuthSession(next); setSession(next); setLanguage(user.profile.preferred_language); }} />
      ) : activeNav === "settings" ? (
        <SettingsView token={session.access_token} language={language} user={session.user} onSaved={(user) => { const next = { ...session, user }; storeAuthSession(next); setSession(next); setLanguage(user.profile.preferred_language); }} />
      ) : (
        <PlannedModuleView moduleItem={selectedModule} language={language} t={t} />
      )}
    </Layout>
  );
}

export default App;


