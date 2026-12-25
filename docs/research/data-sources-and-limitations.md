# Data Sources & Limitations

## Geographic Focus
- **Initial region:** Madhya Pradesh, India.
- **Target crops (initial):** Wheat, Rice, Soybean, Maize, Chickpea, Lentil, Mustard, Cotton, Sorghum, Pigeon pea.
- **Design goal:** Extensible region/crop catalog for other Indian states in later phases.

## Planned Data Sources
1. **Weather:** Open-Meteo REST API (coordinate-based current weather and forecasts; forecasts are not guaranteed agricultural predictions).
2. **Soil texture screening:** Conservative feel/ribbon/drainage questionnaire (Phase 2). Always labelled `questionnaire_estimated` and never converted into NPK, pH, or EC values.
3. **Soil chemistry:** User-entered laboratory reports (`laboratory_measured`) or calibrated IoT sensor readings (`sensor_measured`).
4. **Crop recommendation datasets (Phase 5):** Publicly verifiable agricultural datasets must be audited for regional relevance, leakage, missing values, and licensing before training.

## Known Limitations (Phase 1)
- No ML model or dataset is loaded yet.
- No live weather integration is active yet.
- No database persistence or authentication is active yet.
