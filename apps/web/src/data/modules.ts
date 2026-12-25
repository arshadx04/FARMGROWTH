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
    status: "planned",
    descriptionEn: "Farmer overview with weather summary, soil reports, alerts, and quick actions.",
    descriptionHi: "मौसम, मिट्टी रिपोर्ट, अलर्ट और त्वरित कार्यों वाला किसान डैशबोर्ड।",
  },
  {
    id: "farms",
    phase: "Phase 4",
    status: "planned",
    descriptionEn: "Multi-farm management with map location selection, area, and report history.",
    descriptionHi: "मानचित्र स्थान, क्षेत्रफल और मिट्टी रिपोर्ट इतिहास के साथ खेत प्रबंधन।",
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
    descriptionEn: "Early rule-based crop matches using season, preliminary soil texture, drainage, water access and farmer-reported rainfall outlook. Not an ML prediction.",
    descriptionHi: "मौसम, प्रारंभिक मिट्टी बनावट, जल निकासी, पानी और किसान द्वारा बताए गए वर्षा अनुमान से शुरुआती नियम-आधारित फसल सुझाव। यह ML भविष्यवाणी नहीं है।"
  },
  {
    id: "crops",
    phase: "Phase 6",
    status: "planned",
    descriptionEn: "Crop library covering sowing, irrigation, nutrients, pests, and harvesting.",
    descriptionHi: "बुवाई, सिंचाई, पोषण, कीट और कटाई की जानकारी वाला फसल ज्ञानकोश।",
  },
  {
    id: "iot",
    phase: "Phase 8",
    status: "planned",
    descriptionEn: "Optional ESP32 + MQTT soil monitoring with calibration and offline detection.",
    descriptionHi: "वैकल्पिक ESP32 और MQTT मिट्टी सेंसर निगरानी और अलर्ट।",
  },
  {
    id: "reports",
    phase: "Phase 6",
    status: "planned",
    descriptionEn: "Historical soil observations, lab entries, and recommendation comparisons.",
    descriptionHi: "पिछली मिट्टी रिपोर्ट, प्रयोगशाला मान और फसल सुझावों की तुलना।",
  },
  {
    id: "profile",
    phase: "Phase 4",
    status: "planned",
    descriptionEn: "Farmer, agricultural expert, and administrator profile management.",
    descriptionHi: "किसान, कृषि विशेषज्ञ और व्यवस्थापक प्रोफ़ाइल प्रबंधन।",
  },
  {
    id: "settings",
    phase: "Phase 4",
    status: "planned",
    descriptionEn: "Language, notification preferences, and account privacy controls.",
    descriptionHi: "भाषा, सूचना प्राथमिकताएँ और खाता गोपनीयता सेटिंग्स।",
  },
];
