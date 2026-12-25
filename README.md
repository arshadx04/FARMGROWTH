# FARMGROWTH
An application which can suggest farmer crops according to the soil data with the help of weather API

**FARmgrowth** is an AI-powered agricultural decision-support platform for web and Android, starting with **Madhya Pradesh** agricultural conditions and architected to scale across India.

> **Important:** FARmgrowth is an agricultural decision-support tool, not a replacement for agricultural experts or laboratory soil testing.

## Project Status

- **Phase 1 – Foundation:** Completed (monorepo structure, FastAPI foundation, web shell, documentation).
- **Phase 2 – SmartSoil:** Completed (4-step bilingual questionnaire API, conservative classifier, interactive UI with ribbon test SVG illustrations).
- **Phase 3 – Weather Intelligence:** Completed (Open-Meteo current & 1–14 day forecast API, 9 Madhya Pradesh district presets, deterministic alerts, Recharts dashboard UI).
- **Phase 4 – Database, Auth & Farm Management:** Completed (10 normalized SQLAlchemy 2.0 entities, Alembic initial migration `0bccee910aeb`, scrypt password hashing, JWT + logout revocation, RBAC, ownership-isolated farm CRUD & immutable soil report history).
- **Backend Automated Tests:** **39/39 passed** (`pytest -v`).
- **Pending / Next:** Install Node.js LTS to run web frontend `npm test` / `npm run build`, then continue Phases 5–9 (AI/ML Crop Engine, Full Dashboard & Crop Library, Android Expo App, ESP32/MQTT IoT, Security QA & Deployment).

See [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) for the full roadmap and scientific guardrails.

## Repository Structure

```text
FARMGROWTH/
├── apps/
│   ├── web/              # React + TypeScript + Vite + Tailwind CSS
│   └── mobile/           # React Native + Expo (Phase 7)
├── backend/              # Python + FastAPI + Pydantic
│   ├── app/
│   │   ├── api/v1/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   └── tests/
├── ml/                   # Datasets, preprocessing, training, evaluation (Phase 5)
├── iot/                  # ESP32 firmware & documentation (Phase 8)
├── docs/                 # Architecture, API overview, research notes
├── infrastructure/       # Local Mosquitto config & deployment assets
├── .env.example
├── .gitignore
└── docker-compose.yml
```

## Quick Start (Phase 1)

### 1. Environment Variables
```bash
cp .env.example .env
```
Never commit `.env` or expose secrets/API keys in frontend code.

### 2. Backend (FastAPI)
```bash
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- Health check: `http://localhost:8000/api/v1/health`
- Swagger UI: `http://localhost:8000/docs`
- Run tests: `pytest`

### 3. Web Frontend (React + Vite)
```bash
cd apps/web
npm install
npm run dev
```
- Default dev server: `http://localhost:5173`
- Run tests: `npm test`
- Production build: `npm run build`
