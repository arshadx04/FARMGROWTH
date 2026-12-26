import type { NavId } from "../lib/i18n";

export interface ModuleItem {
  id: NavId;
  phase: string;
  status: "active" | "planned";
  descriptionEn: string;
  descriptionHi: string;
}

export const MODULE_ITEMS: ModuleItem[] = [
  {
    id: "home",
    phase: "Phase 1",
    status: "active",
    descriptionEn: "Platform overview, scientific guardrails, and live API connectivity check.",
    descriptionHi: "प्लेटफ़ॉर्म का परिचय, वैज्ञानिक सिद्धांत और लाइव API स्थिति।",
  },
  {
    id: "dashboard",
    phase: "Phase 6",
    status: "active",
    descriptionEn: "Account overview with saved farms, recent soil reports, and quick actions.",
    descriptionHi: "सेव किए गए खेत, हाल की मिट्टी रिपोर्ट और त्वरित काम वाला खाता डैशबोर्ड।",
  },
  {
    id: "farms",
    phase: "Phase 4",
    status: "active",
    descriptionEn: "Create, edit, and remove farm records with area and location details.",
    descriptionHi: "क्षेत्रफल और स्थान विवरण सहित खेत रिकॉर्ड जोड़ें, बदलें और हटाएँ।",
  },
  {
    id: "smartsoil",
    phase: "Phase 2",
    status: "active",
    descriptionEn:
      "Step-by-step farmer soil questionnaire (feel, ribbon, drainage, colour) with confidence levels.",
    descriptionHi:
      "सरल प्रश्नावली (स्पर्श, रिबन, जल निकासी, रंग) द्वारा प्रारंभिक मिट्टी पहचान।",
  },
  {
    id: "weather",
    phase: "Phase 3",
    status: "active",
    descriptionEn: "Open-Meteo live conditions, rainfall forecast charts, and sowing alerts.",
    descriptionHi: "Open-Meteo से वर्तमान मौसम, वर्षा पूर्वानुमान चार्ट और बुवाई अलर्ट।",
  },
  {
    id: "recommendations",
    phase: "Phase 5",
    status: "active",
    descriptionEn: "Guided soil report and season based crop matches, followed by local 7-day weather and advisories for the selected crop. Rule-based guidance, not a yield prediction.",
    descriptionHi: "मिट्टी रिपोर्ट और मौसम के आधार पर फसल मेल, फिर चुनी फसल के लिए स्थानीय 7-दिवसीय मौसम और सलाह। नियम-आधारित मार्गदर्शन, उपज की भविष्यवाणी नहीं।"
  },
  {
    id: "crops",
    phase: "Phase 6",
    status: "active",
    descriptionEn: "Browse general crop, season, water, and soil guidance for Madhya Pradesh.",
    descriptionHi: "मध्य प्रदेश के लिए फसल, मौसम, पानी और मिट्टी की सामान्य जानकारी देखें।",
  },
  {
    id: "iot",
    phase: "Phase 8",
    status: "active",
    descriptionEn: "Record manual readings as farmer reported. Live sensor devices are not connected.",
    descriptionHi: "मैन्युअल रीडिंग किसान द्वारा बताई गई के रूप में दर्ज करें। लाइव सेंसर नहीं जुड़ा है।",
  },
  {
    id: "reports",
    phase: "Phase 6",
    status: "active",
    descriptionEn: "Review saved questionnaire results and farmer reported field readings.",
    descriptionHi: "सेव किए गए प्रश्नावली परिणाम और किसान द्वारा बताई गई खेत रीडिंग देखें।",
  },
  {
    id: "profile",
    phase: "Phase 4",
    status: "active",
    descriptionEn: "Edit your name, contact details, location, and preferred language.",
    descriptionHi: "अपना नाम, संपर्क विवरण, स्थान और पसंदीदा भाषा बदलें।",
  },
  {
    id: "settings",
    phase: "Phase 4",
    status: "active",
    descriptionEn: "Change language and this browser’s local notification preference.",
    descriptionHi: "भाषा और इस ब्राउज़र की स्थानीय सूचना प्राथमिकता बदलें।",
  },
];

