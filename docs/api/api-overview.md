# API Overview (`/api/v1`)

Interactive OpenAPI / Swagger documentation is served automatically by FastAPI at:
- `/docs` (Swagger UI)
- `/redoc` (ReDoc)
- `/openapi.json` (OpenAPI 3.1 schema)

## Implemented Endpoints

| Method | Endpoint | Phase | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Phase 1 | Service liveness, version, environment, and UTC timestamp |
| `GET` | `/api/v1/soil/questionnaire` | Phase 2 | Canonical 4-step bilingual SmartSoil questionnaire definition |
| `POST` | `/api/v1/soil/identify` | Phase 2 | Conservative preliminary soil texture screening (no NPK/pH/EC inference) |
| `GET` | `/api/v1/weather/locations` | Phase 3 | Reference Madhya Pradesh district coordinates |
| `GET` | `/api/v1/weather/current` | Phase 3 | Current weather snapshot and advisory alerts (Open-Meteo) |
| `GET` | `/api/v1/weather/forecast` | Phase 3 | Multi-day weather forecast (1–14 days), rainfall total, and alerts |
| `POST` | `/api/v1/auth/register` | Phase 4 | Register farmer account & receive JWT |
| `POST` | `/api/v1/auth/login` | Phase 4 | Sign in with email & password |
| `POST` | `/api/v1/auth/logout` | Phase 4 | Revoke active JWT immediately |
| `POST` | `/api/v1/auth/forgot-password` | Phase 4 | Request one-time password reset token |
| `POST` | `/api/v1/auth/reset-password` | Phase 4 | Reset password with one-time token |
| `GET` / `PUT` | `/api/v1/auth/me` | Phase 4 | Read or update authenticated user profile |
| `GET` / `POST` | `/api/v1/farms` | Phase 4 | List or create farms owned by current user |
| `GET` / `PUT` / `DELETE` | `/api/v1/farms/{farm_id}` | Phase 4 | Read, update, or delete farm (owner/admin only) |
| `POST` | `/api/v1/soil/reports` | Phase 4 | Persist immutable historical soil report with provenance & units |
| `GET` | `/api/v1/soil/reports/{farm_id}` | Phase 4 | List historical soil reports for farm (owner/admin only) |

## Planned Endpoints (Phases 5–8)

### Authentication (Phase 4)
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/forgot-password`

### Farms (Phase 4)
- `GET /api/v1/farms`
- `POST /api/v1/farms`
- `GET /api/v1/farms/{farm_id}`
- `PUT /api/v1/farms/{farm_id}`
- `DELETE /api/v1/farms/{farm_id}`

### SmartSoil & Reports (Phase 2 & 4)
- `POST /api/v1/soil/identify`
- `POST /api/v1/soil/reports`
- `GET /api/v1/soil/reports/{farm_id}`

### Weather (Phase 3)
- `GET /api/v1/weather/current`
- `GET /api/v1/weather/forecast`

### Recommendations & Crops (Phase 5 & 6)
- `POST /api/v1/recommendations`
- `GET /api/v1/recommendations/{recommendation_id}`
- `GET /api/v1/crops`
- `GET /api/v1/crops/{crop_id}`

### IoT (Phase 8)
- `POST /api/v1/iot/devices`
- `GET /api/v1/iot/devices`
- `POST /api/v1/iot/readings`
- `GET /api/v1/iot/readings/{device_id}`

### Reports (Phase 6)
- `GET /api/v1/reports/{farm_id}`
