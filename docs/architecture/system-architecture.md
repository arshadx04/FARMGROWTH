# System Architecture

FARmgrowth is an AI-powered agricultural decision-support platform designed for web and Android, starting with **Madhya Pradesh** agricultural conditions and architected to scale to additional Indian states.

> **Disclaimer:** FARmgrowth is a decision-support tool, not a replacement for agricultural experts or laboratory soil testing.

## High-Level Architecture

```mermaid
flowchart LR
    Web["Web App (React + TS + Vite)"] --> API["FastAPI Backend (/api/v1)"]
    Mobile["Android App (Expo + RN, Phase 7)"] --> API
    ESP32["ESP32 Sensors (Phase 8)"] --> MQTT["Mosquitto MQTT Broker"]
    MQTT --> API
    API --> DB["PostgreSQL + Alembic (Phase 4)"]
    API --> Weather["Open-Meteo API (Phase 3)"]
    API --> ML["Crop Engine (Phase 5)"]
```

## Non-Negotiable Scientific & Data Guardrails

1. **No fabricated soil chemistry:** Never infer NPK, pH, or EC values from soil colour or a questionnaire.
2. **Separate soil attributes:** Soil colour, drainage, and preliminary texture stay distinct fields.
3. **Explicit source provenance:** Every soil measurement records one of:
   - `farmer_reported`
   - `questionnaire_estimated`
   - `sensor_measured`
   - `laboratory_measured`
4. **Honest uncertainty:** Preliminary SmartSoil results show confidence levels and recommend lab testing where appropriate.
5. **No fake ML claims:** Never invent accuracy or yield metrics. Missing measurements are never silently replaced with fabricated defaults.
6. **Manual-first usability:** All core farmer workflows operate without IoT hardware.

## Phased Delivery Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| Phase 1 | Foundation (monorepo, FastAPI shell, web shell, docs, tests) | **Completed** (frontend build awaits Node.js) |
| Phase 2 | SmartSoil interactive questionnaire & identification API | **Completed** (frontend build awaits Node.js) |
| Phase 3 | Open-Meteo weather intelligence & charts | **Completed** (frontend build awaits Node.js) |
| Phase 4 | PostgreSQL, Alembic, authentication & farm management | **Completed** (verified with isolated SQLite test DB; Postgres via Docker ready) |
| Phase 5 | AI/ML crop recommendation engine (MP focus) | Pending |
| Phase 6 | Full farmer dashboard, crop library & reports | Pending |
| Phase 7 | Android mobile app (React Native + Expo) | Pending |
| Phase 8 | IoT integration (ESP32 + MQTT) | Pending |
| Phase 9 | Full QA, security hardening & deployment | Pending |
