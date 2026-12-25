import { useCallback, useEffect, useState } from "react";
import { Layout, type ApiStatus } from "./components/Layout";
import { CropRecommendationView } from "./components/CropRecommendationView";
import { SmartSoilView } from "./components/SmartSoilView";
import { HomeView, PlannedModuleView } from "./components/StatusView";
import { WeatherView } from "./components/WeatherView";
import { MODULE_ITEMS } from "./data/modules";
import { fetchApiHealth, type HealthResponse } from "./lib/api";
import { TRANSLATIONS, type Language, type NavId } from "./lib/i18n";

export function App() {
  const [activeNav, setActiveNav] = useState<NavId>("home");
  const [language, setLanguage] = useState<Language>("en");
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");
  const [apiHealth, setApiHealth] = useState<HealthResponse | null>(null);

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
