"""Normalized SQLAlchemy 2.0 ORM entities for FARmgrowth (Phase 4).

Designed for PostgreSQL (production) and compatible with SQLite (isolated tests).
All timestamps are stored in UTC. Historical soil reports, observations, and
measurements preserve explicit provenance (`source`) and units.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, utcnow


def _uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    mobile_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="farmer", index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    updated_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    profile: Mapped["UserProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    farms: Mapped[list["Farm"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True, default="Madhya Pradesh")
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    village: Mapped[str | None] = mapped_column(String(150), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en")
    farm_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    farm_area: Mapped[float | None] = mapped_column(Float, nullable=True)

    user: Mapped[User] = relationship(back_populates="profile")


class RevokedToken(Base):
    """Tracks logged-out JWT JTIs so logout revokes tokens immediately."""

    __tablename__ = "revoked_tokens"

    jti: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    expires_at_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )


class PasswordResetToken(Base):
    """Stores SHA-256 hashes of one-time password reset tokens."""

    __tablename__ = "password_reset_tokens"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    expires_at_utc: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at_utc: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Farm(Base):
    __tablename__ = "farms"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    owner_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    area_hectares: Mapped[float] = mapped_column(Float, nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False, default="Madhya Pradesh")
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    village: Mapped[str | None] = mapped_column(String(150), nullable=True)
    created_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    updated_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    owner: Mapped[User] = relationship(back_populates="farms")
    location: Mapped["FarmLocation | None"] = relationship(
        back_populates="farm", uselist=False, cascade="all, delete-orphan"
    )
    soil_reports: Mapped[list["SoilReport"]] = relationship(
        back_populates="farm", cascade="all, delete-orphan"
    )


class FarmLocation(Base):
    __tablename__ = "farm_locations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    farm_id: Mapped[str] = mapped_column(
        ForeignKey("farms.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    source: Mapped[str] = mapped_column(String(40), nullable=False, default="farmer_reported")

    farm: Mapped[Farm] = relationship(back_populates="location")


class SoilReport(Base):
    """Historical soil report header (questionnaire, lab, or combined)."""

    __tablename__ = "soil_reports"
    __table_args__ = (Index("ix_soil_reports_farm_created", "farm_id", "created_at_utc"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    farm_id: Mapped[str] = mapped_column(
        ForeignKey("farms.id", ondelete="CASCADE"), index=True, nullable=False
    )
    report_type: Mapped[str] = mapped_column(String(40), nullable=False)
    preliminary_texture_group: Mapped[str | None] = mapped_column(String(40), nullable=True)
    texture_source: Mapped[str | None] = mapped_column(String(40), nullable=True)
    confidence_level: Mapped[str | None] = mapped_column(String(24), nullable=True)
    is_laboratory_result: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    lab_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    farm: Mapped[Farm] = relationship(back_populates="soil_reports")
    observations: Mapped[list["SoilObservation"]] = relationship(
        back_populates="soil_report", cascade="all, delete-orphan"
    )
    measurements: Mapped[list["SoilMeasurement"]] = relationship(
        back_populates="soil_report", cascade="all, delete-orphan"
    )


class SoilObservation(Base):
    """Qualitative soil attributes (feel, ribbon, drainage, colour) with provenance."""

    __tablename__ = "soil_observations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    soil_report_id: Mapped[str] = mapped_column(
        ForeignKey("soil_reports.id", ondelete="CASCADE"), index=True, nullable=False
    )
    property_name: Mapped[str] = mapped_column(String(64), nullable=False)
    value_text: Mapped[str] = mapped_column(String(120), nullable=False)
    source: Mapped[str] = mapped_column(String(40), nullable=False)

    soil_report: Mapped[SoilReport] = relationship(back_populates="observations")


class SoilMeasurement(Base):
    """Numeric soil chemistry/physical readings with explicit unit and provenance."""

    __tablename__ = "soil_measurements"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    soil_report_id: Mapped[str] = mapped_column(
        ForeignKey("soil_reports.id", ondelete="CASCADE"), index=True, nullable=False
    )
    parameter: Mapped[str] = mapped_column(String(64), nullable=False)
    value_numeric: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(32), nullable=False)
    source: Mapped[str] = mapped_column(String(40), nullable=False)
    measured_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    soil_report: Mapped[SoilReport] = relationship(back_populates="measurements")


class AuditLog(Base):
    """Append-only audit trail for important security and data changes."""

    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    actor_user_id: Mapped[str | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    action: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    entity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at_utc: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
