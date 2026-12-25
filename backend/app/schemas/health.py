"""Health check response schema."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Response payload for GET /api/v1/health."""

    status: Literal["ok"] = "ok"
    service: str = Field(..., description="Service name")
    version: str = Field(..., description="Semantic API version")
    environment: str = Field(..., description="Runtime environment")
    timestamp_utc: datetime = Field(..., description="Current UTC timestamp")
    phase: str = Field(default="phase-1-foundation", description="Current platform phase")
