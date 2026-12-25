import { useCallback, useEffect, useState } from "react";
import { AuthView } from "./components/AuthView";
import { Layout, type ApiStatus } from "./components/Layout";
import { CropRecommendationView } from "./components/CropRecommendationView";
import { SmartSoilView } from "./components/SmartSoilView";
import { HomeView, PlannedModuleView } from "./components/StatusView";
import { WeatherView } from "./components/WeatherView";
import { MODULE_ITEMS } from "./data/modules";
import { fetchApiHealth, fetchCurrentUser, logoutUser, readAuthSession, storeAuthSession, type AuthSession, type AuthUser, type HealthResponse } from "./lib/api";
import { TRANSLATIONS, type Language, type NavId } from "./lib/i18n";

export function App() {
  const [activeNav, setActiveNav] = useState<NavId>("home");
  const [language, setLanguage] = useState<Language>(() => import.meta.env.VITE_DEFAULT_LANGUAGE === "hi" ? "hi" : "en");
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [apiHealth, setApiHealth] = useState<HealthResponse | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => readAuthSession());
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const saved = readAuthSession();
    if (!saved) { setAuthReady(true); return; }
    let active = true;
    void fetchCurrentUser(saved.access_token).then((user: AuthUser) => {
      if (active) setSession({ ...saved, user });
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
  if (!session) return <AuthView language={language} onLanguage={() => setLanguage((prev) => prev === "en" ? "hi" : "en")} onAuthenticated={(next) => { storeAuthSession(next); setLanguage(next.user.profile.preferred_language ?? language); setSession(next); }} />;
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
      ) : activeNav === "smartsoil" ? (
        <SmartSoilView language={language} />
      ) : activeNav === "weather" ? (
        <WeatherView language={language} />
      ) : activeNav === "recommendations" ? (
        <CropRecommendationView language={language} />
      ) : (
        <PlannedModuleView moduleItem={selectedModule} language={language} t={t} />
      )}
    </Layout>
  );
}

export default App;
