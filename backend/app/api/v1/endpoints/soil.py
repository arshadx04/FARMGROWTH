"""SmartSoil & Saved Soil Report API endpoints (Modules 2 & 8)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, record_audit_event
from app.database.base import utcnow
from app.database.session import get_db
from app.models.entities import Farm, SoilMeasurement, SoilObservation, SoilReport, User
from app.schemas.auth import UserRole
from app.schemas.common import DataSourceType
from app.schemas.farm import (
    SoilMeasurementResponse,
    SoilObservationResponse,
    SoilReportCreateRequest,
    SoilReportResponse,
)
from app.schemas.soil import (
    QuestionnaireResponse,
    SmartSoilIdentifyRequest,
    SmartSoilIdentifyResponse,
)
from app.services.smartsoil import get_questionnaire_definition, identify_soil

router = APIRouter(prefix="/soil", tags=["SmartSoil"])


def _serialize_report(report: SoilReport) -> SoilReportResponse:
    return SoilReportResponse(
        id=report.id,
        farm_id=report.farm_id,
        report_type=report.report_type,
        preliminary_texture_group=report.preliminary_texture_group,
        texture_source=report.texture_source,
        confidence_level=report.confidence_level,
        is_laboratory_result=report.is_laboratory_result,
        lab_name=report.lab_name,
        notes=report.notes,
        created_at_utc=report.created_at_utc,
        observations=[
            SoilObservationResponse(
                id=obs.id,
                property_name=obs.property_name,
                value_text=obs.value_text,
                source=DataSourceType(obs.source),
            )
            for obs in report.observations
        ],
        measurements=[
            SoilMeasurementResponse(
                id=m.id,
                parameter=m.parameter,
                value_numeric=m.value_numeric,
                unit=m.unit,
                source=DataSourceType(m.source),
                measured_at_utc=m.measured_at_utc,
            )
            for m in report.measurements
        ],
    )


def _ensure_farm_access(farm_id: str, user: User, db: Session) -> Farm:
    farm = db.get(Farm, farm_id)
    if farm is None:
        raise HTTPException(status_code=404, detail="Farm not found.")
    if farm.owner_id != user.id and user.role != UserRole.ADMIN.value:
        raise HTTPException(status_code=403, detail="You do not have access to this farm.")
    return farm


@router.get(
    "/questionnaire",
    response_model=QuestionnaireResponse,
    summary="Get SmartSoil 4-step bilingual questionnaire",
)
def read_questionnaire() -> QuestionnaireResponse:
    """Return canonical farmer-friendly SmartSoil questions and options (EN/HI)."""
    return get_questionnaire_definition()


@router.post(
    "/identify",
    response_model=SmartSoilIdentifyResponse,
    summary="Identify preliminary soil texture group",
)
def identify_soil_endpoint(payload: SmartSoilIdentifyRequest) -> SmartSoilIdentifyResponse:
    """Run conservative preliminary texture screening from questionnaire answers."""
    return identify_soil(payload)


@router.post(
    "/reports",
    response_model=SoilReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a historical soil report for a farm",
)
def create_soil_report(
    payload: SoilReportCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SoilReportResponse:
    """Persist an immutable historical soil report with explicit source provenance."""
    _ensure_farm_access(payload.farm_id, user, db)

    if payload.report_type == "questionnaire" and payload.is_laboratory_result:
        raise HTTPException(
            status_code=422,
            detail="A questionnaire-based soil report cannot be marked as a laboratory result.",
        )

    report = SoilReport(
        farm_id=payload.farm_id,
        report_type=payload.report_type,
        preliminary_texture_group=payload.preliminary_texture_group,
        texture_source=payload.texture_source.value if payload.texture_source else None,
        confidence_level=payload.confidence_level,
        is_laboratory_result=payload.is_laboratory_result,
        lab_name=payload.lab_name,
        notes=payload.notes,
    )
    for obs in payload.observations:
        report.observations.append(
            SoilObservation(
                property_name=obs.property_name,
                value_text=obs.value_text,
                source=obs.source.value,
            )
        )
    for meas in payload.measurements:
        report.measurements.append(
            SoilMeasurement(
                parameter=meas.parameter,
                value_numeric=meas.value_numeric,
                unit=meas.unit,
                source=meas.source.value,
                measured_at_utc=meas.measured_at_utc or utcnow(),
            )
        )

    db.add(report)
    db.flush()
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="soil_report_created",
        entity_type="soil_report",
        entity_id=report.id,
        details=f"farm_id={report.farm_id};type={report.report_type}",
    )
    db.commit()
    db.refresh(report)
    return _serialize_report(report)


@router.get(
    "/reports/{farm_id}",
    response_model=list[SoilReportResponse],
    summary="List historical soil reports for a farm",
)
def list_soil_reports(
    farm_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SoilReportResponse]:
    """Return preserved historical soil reports ordered newest first."""
    _ensure_farm_access(farm_id, user, db)
    reports = db.scalars(
        select(SoilReport)
        .where(SoilReport.farm_id == farm_id)
        .order_by(SoilReport.created_at_utc.desc())
    ).all()
    return [_serialize_report(r) for r in reports]
