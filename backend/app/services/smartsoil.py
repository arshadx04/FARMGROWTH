"""Conservative, explainable SmartSoil preliminary texture classification service.

Scientific guardrails enforced here:
- Never infer N, P, K, pH, or EC from soil colour or questionnaire answers.
- Soil colour is NEVER used to determine soil texture.
- Drainage is kept separate from texture and only adds a consistency note.
- Results are explicitly marked as `questionnaire_estimated` and NOT laboratory results.
- Methodology is adapted conservatively from qualitative feel/ribbon screening
  (USDA-NRCS / FAO field hand-texture guidance) and shows uncertainty openly.
"""

from app.schemas.common import DataSourceType
from app.schemas.soil import (
    ConfidenceLevel,
    DrainageOption,
    PreliminaryTextureGroup,
    PropertyObservation,
    QuestionnaireOption,
    QuestionnaireResponse,
    QuestionnaireStep,
    SmartSoilChemistryStatus,
    SmartSoilIdentifyRequest,
    SmartSoilIdentifyResponse,
    SoilColourOption,
    SoilFeelOption,
    WetRibbonOption,
)

METHODOLOGY_NOTE = (
    "Preliminary texture screening uses only dry feel and wet ribbon responses, "
    "adapted conservatively from qualitative hand-texture field guides (USDA-NRCS / FAO). "
    "It cannot replace laboratory particle-size analysis (hydrometer/sieve) or chemical soil testing."
)

CHEMISTRY_NOTE = (
    "Nitrogen (N), Phosphorus (P), Potassium (K), soil pH, and Electrical Conductivity (EC) "
    "cannot be determined from soil colour or this questionnaire and are left blank. "
    "Enter values from a laboratory Soil Health Card report or calibrated sensor if available."
)

COLOUR_NOTE = (
    "Soil colour is recorded separately as a farmer-reported observation and is never used "
    "to classify texture or estimate soil nutrients, pH, or fertility."
)


def _classify_texture(
    soil_feel: SoilFeelOption,
    wet_ribbon: WetRibbonOption,
) -> tuple[PreliminaryTextureGroup, ConfidenceLevel, list[str], bool]:
    """Return (texture_group, confidence, reasons, is_conflicting_or_insufficient).

    Only `soil_feel` and `wet_ribbon` participate in texture screening.
    `drainage` and `soil_colour` are intentionally NOT parameters here.
    """
    if soil_feel == SoilFeelOption.NOT_SURE and wet_ribbon == WetRibbonOption.NOT_SURE:
        return (
            PreliminaryTextureGroup.UNCERTAIN,
            ConfidenceLevel.LOW,
            [
                "Both dry soil feel and wet ribbon test answers were marked 'Not sure', "
                "so there is not enough information for even a preliminary texture group."
            ],
            True,
        )

    # Strong physical contradictions -> remain honest and return uncertain.
    if (
        soil_feel == SoilFeelOption.GRITTY_OR_SANDY
        and wet_ribbon == WetRibbonOption.LONG_RIBBON
    ):
        return (
            PreliminaryTextureGroup.UNCERTAIN,
            ConfidenceLevel.LOW,
            [
                "Your answers point in opposite directions: gritty/sandy dry soil normally "
                "cannot hold a long wet ribbon over 5 cm.",
                "This can happen with mixed topsoil/subsoil samples, incomplete moistening, "
                "or coarse sand mixed with sticky clay.",
            ],
            True,
        )

    if (
        soil_feel == SoilFeelOption.STICKY
        and wet_ribbon == WetRibbonOption.NO_RIBBON
    ):
        return (
            PreliminaryTextureGroup.UNCERTAIN,
            ConfidenceLevel.LOW,
            [
                "Sticky soil usually forms at least a short ribbon when properly moistened, "
                "so 'sticky' combined with 'no ribbon' needs re-checking.",
                "The soil sample may have been too dry or too wet during the ribbon test.",
            ],
            True,
        )

    # Only wet_ribbon provided.
    if soil_feel == SoilFeelOption.NOT_SURE:
        if wet_ribbon == WetRibbonOption.NO_RIBBON:
            return (
                PreliminaryTextureGroup.SANDY,
                ConfidenceLevel.LOW,
                [
                    "Moist soil that forms no ribbon is often sandy, though very dry or "
                    "silty samples can also break apart without a ribbon.",
                    "Adding the dry feel test will help distinguish sandy from silt-rich or loamy soil.",
                ],
                False,
            )
        if wet_ribbon == WetRibbonOption.SHORT_RIBBON:
            return (
                PreliminaryTextureGroup.LOAMY,
                ConfidenceLevel.LOW,
                [
                    "A short ribbon under 2.5 cm commonly suggests balanced loamy soil "
                    "(such as sandy loam, loam, or silt loam).",
                    "Dry feel was not provided, so silt-rich or sandy loam soil remains possible.",
                ],
                False,
            )
        if wet_ribbon == WetRibbonOption.MEDIUM_RIBBON:
            return (
                PreliminaryTextureGroup.LOAMY,
                ConfidenceLevel.LOW,
                [
                    "A medium ribbon (2.5–5 cm) sits in the clay loam / heavier loam range.",
                    "Adding the dry feel test helps check whether it leans silt-rich, clay-rich, or loamy.",
                ],
                False,
            )
        return (
            PreliminaryTextureGroup.CLAY_RICH,
            ConfidenceLevel.MODERATE,
            [
                "A long wet ribbon over 5 cm is a common field indicator of higher clay content.",
                "Dry feel was marked 'Not sure', so laboratory confirmation is still recommended.",
            ],
            False,
        )

    # Only soil_feel provided.
    if wet_ribbon == WetRibbonOption.NOT_SURE:
        mapping = {
            SoilFeelOption.GRITTY_OR_SANDY: (
                PreliminaryTextureGroup.SANDY,
                "Gritty dry soil suggests larger sand particles, but the wet ribbon test is "
                "needed to check how much clay or silt is also present.",
            ),
            SoilFeelOption.SMOOTH_OR_POWDERY: (
                PreliminaryTextureGroup.SILT_RICH,
                "Smooth or powdery dry soil can indicate higher silt content, though fine clay "
                "aggregates can sometimes feel similar. Try the wet ribbon test to refine this.",
            ),
            SoilFeelOption.STICKY: (
                PreliminaryTextureGroup.CLAY_RICH,
                "Sticky feel suggests clay particles may be significant, but a wet ribbon test "
                "helps separate clay-rich soil from clay loam.",
            ),
            SoilFeelOption.CRUMBLY: (
                PreliminaryTextureGroup.LOAMY,
                "Crumbly soil often points toward a balanced loamy feel, though organic matter "
                "and moisture also affect how dry soil crumbles.",
            ),
        }
        group, reason = mapping[soil_feel]
        return group, ConfidenceLevel.LOW, [reason], False

    # Both soil_feel and wet_ribbon provided (matrix of consistent / boundary pairs).
    matrix: dict[
        tuple[SoilFeelOption, WetRibbonOption],
        tuple[PreliminaryTextureGroup, ConfidenceLevel, list[str]],
    ] = {
        (SoilFeelOption.GRITTY_OR_SANDY, WetRibbonOption.NO_RIBBON): (
            PreliminaryTextureGroup.SANDY,
            ConfidenceLevel.HIGH,
            [
                "Dry soil feels gritty/sandy and moist soil forms no ribbon.",
                "Together, these field observations consistently indicate a preliminary sandy texture group.",
            ],
        ),
        (SoilFeelOption.GRITTY_OR_SANDY, WetRibbonOption.SHORT_RIBBON): (
            PreliminaryTextureGroup.LOAMY,
            ConfidenceLevel.MODERATE,
            [
                "Gritty feel with a short ribbon (< 2.5 cm) typically falls near sandy loam "
                "(light loamy group).",
                "It holds slightly more fine particles than pure sandy soil.",
            ],
        ),
        (SoilFeelOption.GRITTY_OR_SANDY, WetRibbonOption.MEDIUM_RIBBON): (
            PreliminaryTextureGroup.LOAMY,
            ConfidenceLevel.LOW,
            [
                "Gritty feel combined with a medium ribbon (2.5–5 cm) sits near the sandy clay loam boundary.",
                "Repeating the test carefully or getting a lab texture check is helpful here.",
            ],
        ),
        (SoilFeelOption.SMOOTH_OR_POWDERY, WetRibbonOption.NO_RIBBON): (
            PreliminaryTextureGroup.SILT_RICH,
            ConfidenceLevel.MODERATE,
            [
                "Smooth, powdery dry soil that forms no ribbon commonly suggests a silt-rich texture.",
                "Silty soils feel soft when dry but lack enough clay to hold a ribbon.",
            ],
        ),
        (SoilFeelOption.SMOOTH_OR_POWDERY, WetRibbonOption.SHORT_RIBBON): (
            PreliminaryTextureGroup.SILT_RICH,
            ConfidenceLevel.MODERATE,
            [
                "Smooth, powdery dry feel with a short ribbon (< 2.5 cm) points toward silt loam "
                "(silt-rich group).",
            ],
        ),
        (SoilFeelOption.SMOOTH_OR_POWDERY, WetRibbonOption.MEDIUM_RIBBON): (
            PreliminaryTextureGroup.SILT_RICH,
            ConfidenceLevel.LOW,
            [
                "Smooth dry feel with a medium ribbon (2.5–5 cm) sits near silty clay loam, "
                "between silt-rich and clay-rich soil.",
            ],
        ),
        (SoilFeelOption.SMOOTH_OR_POWDERY, WetRibbonOption.LONG_RIBBON): (
            PreliminaryTextureGroup.CLAY_RICH,
            ConfidenceLevel.MODERATE,
            [
                "A long wet ribbon (> 5 cm) is a strong field sign of higher clay content, "
                "even when dry soil feels smooth or powdery (common with fine clay or silty clay).",
            ],
        ),
        (SoilFeelOption.CRUMBLY, WetRibbonOption.NO_RIBBON): (
            PreliminaryTextureGroup.LOAMY,
            ConfidenceLevel.LOW,
            [
                "Crumbly soil that forms no ribbon may be a light loam or sandy loam with good structure.",
                "Confirm that the soil ball was moist enough before pressing the ribbon.",
            ],
        ),
        (SoilFeelOption.CRUMBLY, WetRibbonOption.SHORT_RIBBON): (
            PreliminaryTextureGroup.LOAMY,
            ConfidenceLevel.HIGH,
            [
                "Crumbly dry soil combined with a short wet ribbon (< 2.5 cm) consistently "
                "points toward a preliminary loamy texture group.",
            ],
        ),
        (SoilFeelOption.CRUMBLY, WetRibbonOption.MEDIUM_RIBBON): (
            PreliminaryTextureGroup.LOAMY,
            ConfidenceLevel.MODERATE,
            [
                "Crumbly soil forming a medium ribbon (2.5–5 cm) suggests a heavier loam or clay loam.",
                "This sits between classic loamy and clay-rich textures.",
            ],
        ),
        (SoilFeelOption.CRUMBLY, WetRibbonOption.LONG_RIBBON): (
            PreliminaryTextureGroup.CLAY_RICH,
            ConfidenceLevel.MODERATE,
            [
                "A long wet ribbon (> 5 cm) indicates higher clay content, even if the dry surface "
                "crumbles into small aggregates.",
            ],
        ),
        (SoilFeelOption.STICKY, WetRibbonOption.SHORT_RIBBON): (
            PreliminaryTextureGroup.CLAY_RICH,
            ConfidenceLevel.LOW,
            [
                "Sticky feel with only a short ribbon (< 2.5 cm) sits on the clay loam boundary.",
                "Try repeating the ribbon test with evenly moist (not muddy) soil.",
            ],
        ),
        (SoilFeelOption.STICKY, WetRibbonOption.MEDIUM_RIBBON): (
            PreliminaryTextureGroup.CLAY_RICH,
            ConfidenceLevel.MODERATE,
            [
                "Sticky feel with a medium ribbon (2.5–5 cm) commonly points toward clay loam "
                "or moderately clay-rich soil.",
            ],
        ),
        (SoilFeelOption.STICKY, WetRibbonOption.LONG_RIBBON): (
            PreliminaryTextureGroup.CLAY_RICH,
            ConfidenceLevel.HIGH,
            [
                "Sticky soil that forms a long wet ribbon (> 5 cm) consistently indicates a "
                "preliminary clay-rich texture group.",
            ],
        ),
    }

    group, confidence, reasons = matrix[(soil_feel, wet_ribbon)]
    return group, confidence, reasons, False


def _drainage_note(
    texture_group: PreliminaryTextureGroup,
    drainage: DrainageOption,
) -> str | None:
    """Keep drainage separate from texture, adding only a practical consistency note."""
    if drainage == DrainageOption.NOT_SURE:
        return (
            "Drainage was marked 'Not sure'. After the next rain or watering, observe how long "
            "surface water takes to soak in — this helps with irrigation planning."
        )

    if texture_group == PreliminaryTextureGroup.SANDY and drainage in {
        DrainageOption.STAYS_WET_LONG,
        DrainageOption.COLLECTS_ON_SURFACE,
    }:
        return (
            "Note: Sandy soil usually drains quickly, yet slow drainage or surface ponding "
            "was reported. This may indicate a low-lying spot, a compacted hardpan layer, "
            "high water table, or that the soil sample differs from deeper layers."
        )

    if (
        texture_group == PreliminaryTextureGroup.CLAY_RICH
        and drainage == DrainageOption.DRAINS_QUICKLY
    ):
        return (
            "Note: Clay-rich soil typically holds water longer, yet quick drainage was reported. "
            "This can occur on sloped land, when dry black/clay soils have cracks or crumb structure, "
            "or if surface soil differs from subsoil."
        )

    if drainage == DrainageOption.COLLECTS_ON_SURFACE:
        return (
            "Surface water collection was reported separately from texture. Consider checking "
            "field slope, drainage channels, and compaction before sowing water-sensitive crops."
        )

    return None


def _build_next_steps(
    texture_group: PreliminaryTextureGroup,
    confidence: ConfidenceLevel,
    is_conflicting_or_insufficient: bool,
) -> list[str]:
    steps: list[str] = []
    if is_conflicting_or_insufficient or confidence == ConfidenceLevel.LOW:
        steps.append(
            "Repeat the questionnaire using a representative moist sample from 15 cm depth "
            "(mix soil from 3–4 spots in the same field)."
        )
    if texture_group == PreliminaryTextureGroup.UNCERTAIN:
        steps.append(
            "Consult a local agricultural extension officer or Krishi Vigyan Kendra (KVK) "
            "for a guided texture check."
        )
    steps.append(
        "Submit a composite soil sample to an accredited lab or use your Soil Health Card "
        "to obtain actual Nitrogen (N), Phosphorus (P), Potassium (K), pH, and EC values."
    )
    steps.append(
        "Proceed to the Weather and Crop Recommendation modules once available — "
        "you can enter manual lab values anytime without IoT sensors."
    )
    return steps


def identify_soil(payload: SmartSoilIdentifyRequest) -> SmartSoilIdentifyResponse:
    """Classify preliminary soil texture conservatively from questionnaire responses."""
    texture_group, confidence, reasons, needs_recheck = _classify_texture(
        soil_feel=payload.soil_feel,
        wet_ribbon=payload.wet_ribbon,
    )

    confidence_notes = {
        ConfidenceLevel.HIGH: (
            "High consistency between your dry feel and wet ribbon answers — "
            "still a preliminary field estimate, not a laboratory measurement."
        ),
        ConfidenceLevel.MODERATE: (
            "Moderate consistency — answers narrow the texture group, though nearby groups "
            "are still possible without laboratory analysis."
        ),
        ConfidenceLevel.LOW: (
            "Low confidence — answers were incomplete, borderline, or conflicting. "
            "Please consider repeating the test or using a laboratory check."
        ),
    }

    urgency = (
        "strongly_recommended"
        if needs_recheck or confidence == ConfidenceLevel.LOW
        else "standard"
    )

    return SmartSoilIdentifyResponse(
        preliminary_texture_group=texture_group,
        confidence_level=confidence,
        confidence_note=confidence_notes[confidence],
        laboratory_testing_recommended=True,
        lab_test_urgency=urgency,
        reasons=reasons,
        observed_drainage=PropertyObservation(
            value=payload.drainage.value,
            source=DataSourceType.FARMER_REPORTED,
        ),
        drainage_note=_drainage_note(texture_group, payload.drainage),
        reported_soil_colour=PropertyObservation(
            value=payload.soil_colour.value,
            source=DataSourceType.FARMER_REPORTED,
        ),
        soil_colour_note=COLOUR_NOTE,
        soil_feel=PropertyObservation(
            value=payload.soil_feel.value,
            source=DataSourceType.FARMER_REPORTED,
        ),
        wet_ribbon=PropertyObservation(
            value=payload.wet_ribbon.value,
            source=DataSourceType.FARMER_REPORTED,
        ),
        next_steps=_build_next_steps(texture_group, confidence, needs_recheck),
        chemistry_status=SmartSoilChemistryStatus(note=CHEMISTRY_NOTE),
        methodology_note=METHODOLOGY_NOTE,
    )


def get_questionnaire_definition() -> QuestionnaireResponse:
    """Return the canonical bilingual SmartSoil 4-step questionnaire."""
    return QuestionnaireResponse(
        version="1.0.0",
        steps=[
            QuestionnaireStep(
                id="soil_feel",
                order=1,
                field="soil_feel",
                prompt_en="When you rub dry soil between your fingers, how does it feel?",
                prompt_hi="जब आप सूखी मिट्टी को उंगलियों के बीच रगड़ते हैं, तो वह कैसी लगती है?",
                options=[
                    QuestionnaireOption(
                        value=SoilFeelOption.GRITTY_OR_SANDY.value,
                        label_en="Gritty or sandy",
                        label_hi="खुरदुरी या रेतीली",
                        hint_en="Feels rough like tiny grains of sand.",
                        hint_hi="छोटे रेत के कणों जैसी खुरदुरी।",
                    ),
                    QuestionnaireOption(
                        value=SoilFeelOption.SMOOTH_OR_POWDERY.value,
                        label_en="Smooth or powdery",
                        label_hi="चिकनी या पाउडर जैसी",
                        hint_en="Feels soft like flour or talc when dry.",
                        hint_hi="सूखने पर आटे या पाउडर जैसी मुलायम।",
                    ),
                    QuestionnaireOption(
                        value=SoilFeelOption.STICKY.value,
                        label_en="Sticky",
                        label_hi="चिपचिपी",
                        hint_en="Sticks firmly to fingers when slightly damp; hard clods when dry.",
                        hint_hi="हल्की नमी में उंगलियों से चिपकती है; सूखने पर कठोर ढेले बनते हैं।",
                    ),
                    QuestionnaireOption(
                        value=SoilFeelOption.CRUMBLY.value,
                        label_en="Crumbly",
                        label_hi="भुरभुरी",
                        hint_en="Breaks easily into soft, small crumbs.",
                        hint_hi="आसानी से छोटे और नरम दानों में टूट जाती है।",
                    ),
                    QuestionnaireOption(
                        value=SoilFeelOption.NOT_SURE.value,
                        label_en="Not sure",
                        label_hi="पता नहीं",
                    ),
                ],
            ),
            QuestionnaireStep(
                id="wet_ribbon",
                order=2,
                field="wet_ribbon",
                prompt_en=(
                    "When you make wet soil into a small ball and press it between your fingers, "
                    "does it form a ribbon?"
                ),
                prompt_hi=(
                    "जब आप गीली मिट्टी का छोटा गोला बनाकर उंगलियों के बीच दबाते हैं, "
                    "तो क्या उसका रिबन (पट्टी) बनता है?"
                ),
                has_ribbon_illustration=True,
                options=[
                    QuestionnaireOption(
                        value=WetRibbonOption.NO_RIBBON.value,
                        label_en="No ribbon",
                        label_hi="कोई रिबन नहीं बनता",
                        hint_en="Breaks apart immediately when pressed.",
                        hint_hi="दबाते ही तुरंत टूट जाता है।",
                    ),
                    QuestionnaireOption(
                        value=WetRibbonOption.SHORT_RIBBON.value,
                        label_en="Short ribbon (less than 2.5 cm)",
                        label_hi="छोटा रिबन (2.5 सेमी से कम)",
                        hint_en="Holds together briefly, then breaks under 2.5 cm.",
                        hint_hi="थोड़ा जुड़ता है और 2.5 सेमी से पहले टूट जाता है।",
                    ),
                    QuestionnaireOption(
                        value=WetRibbonOption.MEDIUM_RIBBON.value,
                        label_en="Medium ribbon (2.5–5 cm)",
                        label_hi="मध्यम रिबन (2.5–5 सेमी)",
                        hint_en="Forms a ribbon roughly the width of 2–3 fingers.",
                        hint_hi="लगभग 2–3 उंगलियों की चौड़ाई जितना रिबन।",
                    ),
                    QuestionnaireOption(
                        value=WetRibbonOption.LONG_RIBBON.value,
                        label_en="Long ribbon (more than 5 cm)",
                        label_hi="लंबा रिबन (5 सेमी से अधिक)",
                        hint_en="Stays together easily past 5 cm without breaking.",
                        hint_hi="5 सेमी से आगे भी बिना टूटे आसानी से जुड़ा रहता है।",
                    ),
                    QuestionnaireOption(
                        value=WetRibbonOption.NOT_SURE.value,
                        label_en="Not sure",
                        label_hi="पता नहीं",
                    ),
                ],
            ),
            QuestionnaireStep(
                id="drainage",
                order=3,
                field="drainage",
                prompt_en="After rainfall or watering, what happens to your soil?",
                prompt_hi="बारिश या सिंचाई के बाद आपकी मिट्टी में पानी का क्या होता है?",
                options=[
                    QuestionnaireOption(
                        value=DrainageOption.DRAINS_QUICKLY.value,
                        label_en="Water drains quickly",
                        label_hi="पानी जल्दी निकल जाता है",
                    ),
                    QuestionnaireOption(
                        value=DrainageOption.DRAINS_MODERATELY.value,
                        label_en="Water drains moderately",
                        label_hi="पानी मध्यम गति से निकलता है",
                    ),
                    QuestionnaireOption(
                        value=DrainageOption.STAYS_WET_LONG.value,
                        label_en="Soil stays wet for a long time",
                        label_hi="मिट्टी लंबे समय तक गीली रहती है",
                    ),
                    QuestionnaireOption(
                        value=DrainageOption.COLLECTS_ON_SURFACE.value,
                        label_en="Water collects on the surface",
                        label_hi="पानी सतह पर जमा हो जाता है",
                    ),
                    QuestionnaireOption(
                        value=DrainageOption.NOT_SURE.value,
                        label_en="Not sure",
                        label_hi="पता नहीं",
                    ),
                ],
            ),
            QuestionnaireStep(
                id="soil_colour",
                order=4,
                field="soil_colour",
                prompt_en="What is the usual colour of your soil?",
                prompt_hi="आपकी मिट्टी का सामान्य रंग क्या है?",
                options=[
                    QuestionnaireOption(
                        value=SoilColourOption.BLACK.value,
                        label_en="Black",
                        label_hi="काली",
                    ),
                    QuestionnaireOption(
                        value=SoilColourOption.RED.value,
                        label_en="Red",
                        label_hi="लाल",
                    ),
                    QuestionnaireOption(
                        value=SoilColourOption.BROWN.value,
                        label_en="Brown",
                        label_hi="भूरी",
                    ),
                    QuestionnaireOption(
                        value=SoilColourOption.YELLOW.value,
                        label_en="Yellow",
                        label_hi="पीली",
                    ),
                    QuestionnaireOption(
                        value=SoilColourOption.LIGHT_OR_PALE.value,
                        label_en="Light or pale",
                        label_hi="हल्की या फीकी",
                    ),
                    QuestionnaireOption(
                        value=SoilColourOption.NOT_SURE.value,
                        label_en="Not sure",
                        label_hi="पता नहीं",
                    ),
                ],
            ),
        ],
        scientific_disclaimer_en=(
            "This questionnaire gives a preliminary field texture estimate only. "
            "It never infers N, P, K, pH, or EC values and does not replace laboratory soil testing."
        ),
        scientific_disclaimer_hi=(
            "यह प्रश्नावली केवल प्रारंभिक मिट्टी बनावट का अनुमान देती है। "
            "इससे NPK, pH या EC मान नहीं निकाले जाते और यह प्रयोगशाला परीक्षण का विकल्प नहीं है।"
        ),
    )
