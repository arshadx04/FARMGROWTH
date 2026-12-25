"""Application settings loaded from environment variables or a local .env file."""

from functools import lru_cache
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_JWT_PLACEHOLDER = "dev-only-change-jwt-secret-key-before-deployment"


class Settings(BaseSettings):
    """Typed runtime configuration for the FARmgrowth backend."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "FARmgrowth API"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    app_version: str = "0.1.0"
    debug: bool = False
    log_level: str = "INFO"
    api_v1_prefix: str = "/api/v1"

    # Stored as comma-separated string in .env so it works cleanly with env vars.
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database (PostgreSQL in production/Docker; SQLite allowed for local dev/tests)
    database_url: str = "sqlite:///./farmgrowth_dev.db"

    # JWT authentication settings
    jwt_secret_key: str = _DEV_JWT_PLACEHOLDER
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Weather settings (Open-Meteo, Phase 3)
    open_meteo_base_url: str = "https://api.open-meteo.com/v1"
    weather_request_timeout_seconds: float = 10.0

    @field_validator("api_v1_prefix")
    @classmethod
    def normalize_prefix(cls, value: str) -> str:
        cleaned = value.strip().rstrip("/")
        if not cleaned.startswith("/"):
            cleaned = f"/{cleaned}"
        return cleaned or "/api/v1"

    @field_validator("log_level")
    @classmethod
    def normalize_log_level(cls, value: str) -> str:
        level = value.strip().upper()
        valid = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        if level not in valid:
            raise ValueError(f"log_level must be one of {sorted(valid)}")
        return level

    def validate_production_secrets(self) -> None:
        """Fail fast in production if the default placeholder JWT key is still set."""
        if self.app_env == "production" and (
            self.jwt_secret_key == _DEV_JWT_PLACEHOLDER or len(self.jwt_secret_key) < 32
        ):
            raise ValueError(
                "JWT_SECRET_KEY must be set to a strong secret (>= 32 chars) in production."
            )

    @property
    def cors_origin_list(self) -> list[str]:
        """Return validated, trimmed CORS origins without empty entries."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    settings = Settings()
    settings.validate_production_secrets()
    return settings
