export type Language = "en" | "hi";

export type NavId =
  | "home"
  | "dashboard"
  | "farms"
  | "smartsoil"
  | "weather"
  | "recommendations"
  | "crops"
  | "iot"
  | "reports"
  | "profile"
  | "settings";

export interface Translations {
  appTagline: string;
  phaseBadge: string;
  disclaimer: string;
  apiConnected: string;
  apiUnavailable: string;
  apiChecking: string;
  retryCheck: string;
  languageLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  statusSectionTitle: string;
  guardrailsTitle: string;
  guardrails: string[];
  plannedBadge: string;
  activeBadge: string;
  plannedHeading: string;
  plannedNotice: string;
  phaseLabel: string;
  noFakeDataNote: string;
  regionLabel: string;
  regionValue: string;
  nav: Record<NavId, string>;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appTagline: "Smart Agriculture & Soil Intelligence",
    phaseBadge: "Phase 1 · Foundation",
    disclaimer:
      "FARmgrowth is an agricultural decision-support tool, not a replacement for agricultural experts or laboratory soil testing.",
    apiConnected: "Backend API Connected",
    apiUnavailable: "Backend API Offline",
    apiChecking: "Checking API…",
    retryCheck: "Recheck",
    languageLabel: "हिंदी",
    heroTitle: "Understand your soil. Plan crops with confidence.",
    heroSubtitle:
      "Built for Indian farmers starting with Madhya Pradesh. No technical soil jargon required — combine simple observations, verified weather data, and transparent AI assistance.",
    statusSectionTitle: "Platform Module Roadmap",
    guardrailsTitle: "Scientific & Data Transparency Principles",
    guardrails: [
      "We never invent NPK, pH, or EC values from soil colour or a questionnaire.",
      "Soil colour, drainage, and preliminary texture are tracked separately.",
      "Every measurement labels its source: farmer-reported, questionnaire-estimated, sensor-measured, or laboratory-measured.",
      "Manual workflows work even without IoT hardware connected.",
    ],
    plannedBadge: "Planned",
    activeBadge: "Foundation Ready",
    plannedHeading: "Module scheduled in an upcoming phase",
    plannedNotice:
      "This screen is part of the verified Phase 1 navigation shell. Live functionality will be connected once its backend service and tests are completed.",
    phaseLabel: "Target Phase",
    noFakeDataNote:
      "No placeholder sensor readings, weather forecasts, or mock crop scores are displayed as live data.",
    regionLabel: "Initial Region Focus",
    regionValue: "Madhya Pradesh, India",
    nav: {
      home: "Home",
      dashboard: "Dashboard",
      farms: "My Farms",
      smartsoil: "SmartSoil",
      weather: "Weather",
      recommendations: "Crop Recommendation",
      crops: "Crop Library",
      iot: "IoT Devices",
      reports: "Reports",
      profile: "Profile",
      settings: "Settings",
    },
  },
  hi: {
    appTagline: "स्मार्ट कृषि और मिट्टी बुद्धिमत्ता",
    phaseBadge: "चरण 1 · आधार संरचना",
    disclaimer:
      "FARmgrowth एक कृषि निर्णय-सहायता मंच है। यह कृषि विशेषज्ञों या प्रयोगशाला मिट्टी परीक्षण का विकल्प नहीं है।",
    apiConnected: "बैकएंड API जुड़ा है",
    apiUnavailable: "बैकएंड API ऑफ़लाइन है",
    apiChecking: "API जाँच हो रही है…",
    retryCheck: "पुनः जाँचें",
    languageLabel: "English",
    heroTitle: "अपनी मिट्टी को समझें। भरोसे के साथ फसल चुनें।",
    heroSubtitle:
      "मध्य प्रदेश से शुरुआत करते हुए भारतीय किसानों के लिए निर्मित। बिना कठिन तकनीकी शब्दों के सरल जानकारी, मौसम डेटा और पारदर्शी AI सहायता।",
    statusSectionTitle: "प्लेटफ़ॉर्म मॉड्यूल रोडमैप",
    guardrailsTitle: "वैज्ञानिक और डेटा पारदर्शिता सिद्धांत",
    guardrails: [
      "मिट्टी के रंग या प्रश्नावली से कभी भी NPK, pH या EC मान नहीं गढ़े जाते।",
      "मिट्टी का रंग, जल निकासी और प्रारंभिक बनावट अलग-अलग दर्ज किए जाते हैं।",
      "प्रत्येक मान का स्रोत स्पष्ट रहता है: किसान-रिपोर्टेड, प्रश्नावली-अनुमानित, सेंसर-मापा या प्रयोगशाला-मापा।",
      "IoT हार्डवेयर के बिना भी सभी मुख्य सुविधाएँ उपयोग की जा सकती हैं।",
    ],
    plannedBadge: "आगामी",
    activeBadge: "आधार तैयार",
    plannedHeading: "यह मॉड्यूल अगले चरण में जोड़ा जाएगा",
    plannedNotice:
      "यह स्क्रीन चरण 1 नेविगेशन संरचना का हिस्सा है। इसका बैकएंड और परीक्षण पूरा होने के बाद लाइव सुविधा जोड़ी जाएगी।",
    phaseLabel: "लक्षित चरण",
    noFakeDataNote:
      "यहाँ कोई नकली सेंसर रीडिंग, मौसम पूर्वानुमान या काल्पनिक फसल स्कोर नहीं दिखाया गया है।",
    regionLabel: "प्रारंभिक क्षेत्र",
    regionValue: "मध्य प्रदेश, भारत",
    nav: {
      home: "होम",
      dashboard: "डैशबोर्ड",
      farms: "मेरे खेत",
      smartsoil: "स्मार्टसॉइल",
      weather: "मौसम",
      recommendations: "फसल सुझाव",
      crops: "फसल ज्ञानकोश",
      iot: "IoT उपकरण",
      reports: "रिपोर्ट",
      profile: "प्रोफ़ाइल",
      settings: "सेटिंग्स",
    },
  },
};
