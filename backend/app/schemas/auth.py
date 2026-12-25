"""Pydantic schemas for Module 1: Authentication and User Profiles."""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, Field


class UserRole(StrEnum):
    FARMER = "farmer"
    EXPERT = "expert"
    ADMIN = "admin"


class RegisterRequest(BaseModel):
    """Minimal friction registration (no unnecessary fields required)."""

    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    mobile_number: str | None = Field(default=None, max_length=20)
    preferred_language: str = Field(default="en", pattern="^(en|hi)$")


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)


class UserProfileResponse(BaseModel):
    full_name: str
    state: str | None = None
    district: str | None = None
    village: str | None = None
    preferred_language: str
    farm_name: str | None = None
    farm_area: float | None = None


class UserProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    mobile_number: str | None = Field(default=None, max_length=20)
    state: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    village: str | None = Field(default=None, max_length=150)
    preferred_language: str | None = Field(default=None, pattern="^(en|hi)$")
    farm_name: str | None = Field(default=None, max_length=150)
    farm_area: float | None = Field(default=None, gt=0)


class UserResponse(BaseModel):
    id: str
    email: str
    mobile_number: str | None = None
    role: UserRole
    is_active: bool
    created_at_utc: datetime
    profile: UserProfileResponse


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at_utc: datetime
    user: UserResponse


class MessageResponse(BaseModel):
    message: str
    # Only populated in non-production environments when email delivery is not configured.
    dev_reset_token: str | None = None
