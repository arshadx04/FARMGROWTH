import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SmartSoilView } from "./SmartSoilView";

const MOCK_QUESTIONNAIRE = {
  version: "1.0.0",
  scientific_disclaimer_en: "Preliminary estimate only.",
  scientific_disclaimer_hi: "केवल प्रारंभिक अनुमान।",
  steps: [
    {
      id: "soil_feel",
      order: 1,
      field: "soil_feel",
      prompt_en: "When you rub dry soil between your fingers, how does it feel?",
      prompt_hi: "सूखी मिट्टी कैसी लगती है?",
      has_ribbon_illustration: false,
      options: [
        { value: "crumbly", label_en: "Crumbly", label_hi: "भुरभुरी" },
        { value: "not_sure", label_en: "Not sure", label_hi: "पता नहीं" },
      ],
    },
    {
      id: "wet_ribbon",
      order: 2,
      field: "wet_ribbon",
      prompt_en: "Does wet soil form a ribbon?",
      prompt_hi: "क्या गीली मिट्टी का रिबन बनता है?",
      has_ribbon_illustration: true,
      options: [
        { value: "short_ribbon", label_en: "Short ribbon", label_hi: "छोटा रिबन" },
        { value: "not_sure", label_en: "Not sure", label_hi: "पता नहीं" },
      ],
    },
    {
      id: "drainage",
      order: 3,
      field: "drainage",
      prompt_en: "What happens after rain?",
      prompt_hi: "बारिश के बाद क्या होता है?",
      has_ribbon_illustration: false,
      options: [
        { value: "drains_moderately", label_en: "Drains moderately", label_hi: "मध्यम निकासी" },
      ],
    },
    {
      id: "soil_colour",
      order: 4,
      field: "soil_colour",
      prompt_en: "What is the usual colour?",
      prompt_hi: "मिट्टी का रंग क्या है?",
      has_ribbon_illustration: false,
      options: [{ value: "black", label_en: "Black", label_hi: "काली" }],
    },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SmartSoilView", () => {
  it("completes the 4-step wizard and shows non-lab provenance labels", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url.includes("/soil/questionnaire")) {
          return Promise.resolve({ ok: true, json: async () => MOCK_QUESTIONNAIRE });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            preliminary_texture_group: "loamy",
            texture_source: "questionnaire_estimated",
            confidence_level: "high",
            confidence_note: "Preliminary estimate only.",
            is_laboratory_result: false,
            laboratory_testing_recommended: true,
            lab_test_urgency: "standard",
            reasons: ["Crumbly soil with short ribbon suggests loamy texture."],
            observed_drainage: { value: "drains_moderately", source: "farmer_reported" },
            drainage_note: null,
            reported_soil_colour: { value: "black", source: "farmer_reported" },
            soil_colour_note: "Colour is kept separate from texture.",
            soil_feel: { value: "crumbly", source: "farmer_reported" },
            wet_ribbon: { value: "short_ribbon", source: "farmer_reported" },
            next_steps: ["Submit a sample for Soil Health Card testing."],
            chemistry_status: {
              nitrogen: null,
              phosphorus: null,
              potassium: null,
              ph: null,
              ec: null,
              values_inferred: false,
              note: "NPK, pH, and EC are not inferred.",
            },
            methodology_note: "Conservative field screening.",
          }),
        });
      }),
    );

    render(<SmartSoilView language="en" />);
    await waitFor(() => expect(screen.getByText("Crumbly")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Crumbly"));
    fireEvent.click(screen.getByText("Next"));
    expect(screen.getByText("How to perform the wet soil ribbon test")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Short ribbon"));
    fireEvent.click(screen.getByText("Next"));
    fireEvent.click(screen.getByText("Drains moderately"));
    fireEvent.click(screen.getByText("Next"));
    fireEvent.click(screen.getByText("Black"));
    fireEvent.click(screen.getByText("See Preliminary Result"));

    await waitFor(() => expect(screen.getByText("Loamy")).toBeInTheDocument());
    expect(screen.getByText("Not a Laboratory Result")).toBeInTheDocument();
    expect(screen.getByText("Not inferred — lab report required")).toBeInTheDocument();
  });
});
