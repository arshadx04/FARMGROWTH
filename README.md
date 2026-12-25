# FARMGROWTH
An application which can suggest farmer crops according to the soil data with the help of weather API

**FARmgrowth** is an AI-powered agricultural decision-support platform for web and Android, starting with **Madhya Pradesh** agricultural conditions and architected to scale across India.

> **Important:** FARmgrowth is an agricultural decision-support tool, not a replacement for agricultural experts or laboratory soil testing.

## Project Status

- **Phase 1 – Foundation:** Completed (monorepo structure, FastAPI foundation, web shell, documentation).
- **Phase 2 – SmartSoil:** Completed (4-step bilingual questionnaire API, conservative classifier, interactive UI with ribbon test SVG illustrations).
- **Phase 3 – Weather Intelligence:** Completed (Open-Meteo current & 1–14 day forecast API, 9 Madhya Pradesh district presets, deterministic alerts, Recharts dashboard UI).
- **Phase 4 – Database, Auth & Farm Management:** Completed (SQLAlchemy 2.0 entities, Alembic initial migration, scrypt password hashing, JWT + logout revocation, role-based access control, ownership-isolated farm CRUD and immutable soil report history).
- **Phase 5 – Crop Recommendation Prototype:** Initial implementation available (season, preliminary soil texture, drainage, water access and farmer-reported rainfall outlook). This is an explainable rule-based prototype, **not a trained AI/ML model** and not a validated agronomic recommendation engine.
- **Backend Automated Tests:** **42/42 passed** in GitHub Actions.
- **Frontend Automated Tests:** **6/6 passed** in GitHub Actions.
- **Frontend Production Build:** `npm run build` passed in GitHub Actions.
- **Still pending:** validated district-level agronomy rules and datasets, trained ML model, full farmer dashboard and crop library, Android Expo app, ESP32/MQTT integration, production deployment and security review.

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
- Copy `apps/web/.env.example` to `apps/web/.env` to configure the API URL, app name, and initial language.
- The sign-in, account creation, session validation, and password reset screens use the FastAPI `/api/v1/auth` endpoints. Keep the backend running and allow the web origin in `CORS_ORIGINS`.
- Run tests: `npm test`
- Production build: `npm run build`


## Deployment Configuration

### Web frontend (Netlify or another static host)
- **Base directory:** `apps/web`
- **Build command:** `npm install && npm run build`
- **Publish directory:** `apps/web/dist`
- **Environment variable:** `VITE_API_BASE_URL` = the public URL of the deployed FastAPI backend (no trailing slash required).
- Optional public settings: `VITE_APP_NAME` changes the sign-in brand label; `VITE_DEFAULT_LANGUAGE` accepts `en` or `hi`.

### Backend (Render or another Python host)
- **Root directory:** `backend`
- **Build command:** `pip install -r requirements.txt && alembic upgrade head`
- **Start command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Required environment variables:**
  - `APP_ENV=production`
  - `DATABASE_URL` = PostgreSQL connection string using the `postgresql+psycopg://` driver
  - `JWT_SECRET_KEY` = a unique, random secret with at least 32 characters
  - `CORS_ORIGINS` = the exact deployed frontend origin(s), comma-separated

Do not put backend secrets or database credentials in frontend `VITE_*` variables. Apply database migrations against the production database before serving traffic. The free/local SQLite configuration is for development and automated tests, not production persistence.

## Current Scope and Limitations

- SmartSoil is a preliminary field texture screen. It does not estimate nitrogen, phosphorus, potassium, pH or electrical conductivity.
- Crop matches are generated by transparent prototype rules. They are not a trained model, have no claimed accuracy score, and must be reviewed with Madhya Pradesh KVK/agriculture department guidance before farmers rely on them.
- Weather forecasts are short-term planning information and are not a substitute for seasonal rainfall history or a crop calendar.
- Android, real sensor ingestion, validated ML training/evaluation and production deployment are not complete yet.
