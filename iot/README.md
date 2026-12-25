# FARmgrowth IoT Integration

This directory houses firmware and wiring/calibration documentation for optional physical soil monitoring (**Phase 8**).

## Architecture
`ESP32 -> MQTT (Mosquitto) -> FastAPI Backend -> PostgreSQL -> FARmgrowth Dashboard`

## Structure
- `esp32/` — ESP32 firmware (soil moisture, soil temperature, optional calibrated pH/EC/NPK sensors).
- `documentation/` — Wiring guides, calibration procedures, payload schemas, and sensor quality tiers.

## Guardrails
- Unverified low-cost sensor readings are never labelled as laboratory-grade.
- Manual mode works cleanly with no IoT hardware connected.

Status: **Planned (Phase 8)**. Not yet implemented.
