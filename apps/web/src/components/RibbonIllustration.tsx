import type { Language } from "../lib/i18n";

interface RibbonIllustrationProps {
  language: Language;
  selectedOption?: string;
}

/**
 * Simple visual guide showing how to perform the wet soil ribbon test.
 * No external image dependencies required — renders crisp at any screen width.
 */
export function RibbonIllustration({ language, selectedOption }: RibbonIllustrationProps) {
  const labels =
    language === "hi"
      ? {
          title: "गीली मिट्टी रिबन परीक्षण कैसे करें",
          step1: "1. थोड़ी मिट्टी को नम करें और गोला बनाएँ",
          step2: "2. अंगूठे और तर्जनी के बीच दबाकर पट्टी निकालें",
          none: "रिबन नहीं",
          short: "< 2.5 सेमी",
          medium: "2.5–5 सेमी",
          long: "> 5 सेमी",
        }
      : {
          title: "How to perform the wet soil ribbon test",
          step1: "1. Moisten a small handful & roll into a ball",
          step2: "2. Press gently between thumb and forefinger",
          none: "No ribbon",
          short: "< 2.5 cm",
          medium: "2.5–5 cm",
          long: "> 5 cm",
        };

  const cards = [
    { key: "no_ribbon", label: labels.none, width: 0 },
    { key: "short_ribbon", label: labels.short, width: 28 },
    { key: "medium_ribbon", label: labels.medium, width: 52 },
    { key: "long_ribbon", label: labels.long, width: 78 },
  ];

  return (
    <div className="rounded-xl border border-sand-200 bg-cream/70 p-4 space-y-3">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-earth-700">
          {labels.title}
        </p>
        <p className="text-xs text-forest-900/75">
          {labels.step1} · {labels.step2}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {cards.map((card) => {
          const isSelected = selectedOption === card.key;
          return (
            <div
              key={card.key}
              className={`rounded-lg border p-2.5 text-center transition-colors ${
                isSelected
                  ? "border-agri-600 bg-agri-100/70"
                  : "border-sand-200 bg-warm-white"
              }`}
            >
              <svg
                viewBox="0 0 110 44"
                className="w-full h-11 mx-auto"
                role="img"
                aria-label={card.label}
              >
                {/* Moist soil ball */}
                <circle cx="16" cy="22" r="10" fill="#7f5539" />
                {card.width === 0 ? (
                  <>
                    <circle cx="38" cy="18" r="3" fill="#9c6644" />
                    <circle cx="46" cy="26" r="2.5" fill="#9c6644" />
                    <circle cx="35" cy="29" r="2" fill="#b08968" />
                  </>
                ) : (
                  <rect
                    x="22"
                    y="17"
                    width={card.width}
                    height="10"
                    rx="5"
                    fill="#7f5539"
                  />
                )}
                {/* Ruler ticks underneath */}
                <line x1="22" y1="36" x2="100" y2="36" stroke="#c8bfb0" strokeWidth="1.5" />
                <line x1="22" y1="33" x2="22" y2="39" stroke="#7f5539" strokeWidth="1.5" />
                <line x1="50" y1="33" x2="50" y2="39" stroke="#7f5539" strokeWidth="1" />
                <line x1="76" y1="33" x2="76" y2="39" stroke="#7f5539" strokeWidth="1" />
                <line x1="100" y1="33" x2="100" y2="39" stroke="#7f5539" strokeWidth="1.5" />
              </svg>
              <p className="mt-1 text-[11px] font-medium text-forest-900">{card.label}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
