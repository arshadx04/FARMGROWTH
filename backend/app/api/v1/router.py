"""Top-level router for API v1."""

from fastapi import APIRouter

from app.api.v1.endpoints import auth, farms, health, recommendations, soil, weather

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(farms.router)
api_router.include_router(soil.router)
api_router.include_router(weather.router)
api_router.include_router(recommendations.router)
