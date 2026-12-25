"""Farm Management CRUD API endpoints (Module 8) with strict ownership enforcement."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, record_audit_event
from app.database.session import get_db
from app.models.entities import Farm, FarmLocation, User
from app.schemas.auth import UserRole
from app.schemas.common import DataSourceType
from app.schemas.farm import (
    FarmCreateRequest,
    FarmLocationPayload,
    FarmResponse,
    FarmUpdateRequest,
)

router = APIRouter(prefix="/farms", tags=["Farms"])


def _serialize_farm(farm: Farm) -> FarmResponse:
    loc = farm.location
    return FarmResponse(
        id=farm.id,
        owner_id=farm.owner_id,
        name=farm.name,
        area_hectares=farm.area_hectares,
        state=farm.state,
        district=farm.district,
        village=farm.village,
        location=(
            FarmLocationPayload(
                latitude=loc.latitude,
                longitude=loc.longitude,
                source=DataSourceType(loc.source),
            )
            if loc
            else None
        ),
        created_at_utc=farm.created_at_utc,
        updated_at_utc=farm.updated_at_utc,
    )


def _get_accessible_farm(farm_id: str, user: User, db: Session) -> Farm:
    farm = db.get(Farm, farm_id)
    if farm is None:
        raise HTTPException(status_code=404, detail="Farm not found.")
    if farm.owner_id != user.id and user.role != UserRole.ADMIN.value:
        # Return 404/403 without exposing farm details of another farmer.
        raise HTTPException(status_code=403, detail="You do not have access to this farm.")
    return farm


@router.get("", response_model=list[FarmResponse], summary="List farms owned by current user")
def list_farms(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[FarmResponse]:
    stmt = select(Farm).order_by(Farm.created_at_utc.desc())
    if user.role != UserRole.ADMIN.value:
        stmt = stmt.where(Farm.owner_id == user.id)
    farms = db.scalars(stmt).all()
    return [_serialize_farm(f) for f in farms]


@router.post(
    "",
    response_model=FarmResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new farm",
)
def create_farm(
    payload: FarmCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FarmResponse:
    farm = Farm(
        owner_id=user.id,
        name=payload.name.strip(),
        area_hectares=payload.area_hectares,
        state=payload.state.strip(),
        district=payload.district.strip() if payload.district else None,
        village=payload.village.strip() if payload.village else None,
    )
    if payload.location is not None:
        farm.location = FarmLocation(
            latitude=payload.location.latitude,
            longitude=payload.location.longitude,
            source=payload.location.source.value,
        )
    db.add(farm)
    db.flush()
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="farm_created",
        entity_type="farm",
        entity_id=farm.id,
    )
    db.commit()
    db.refresh(farm)
    return _serialize_farm(farm)


@router.get("/{farm_id}", response_model=FarmResponse, summary="Get a farm by ID")
def read_farm(
    farm_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FarmResponse:
    return _serialize_farm(_get_accessible_farm(farm_id, user, db))


@router.put("/{farm_id}", response_model=FarmResponse, summary="Update a farm")
def update_farm(
    farm_id: str,
    payload: FarmUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FarmResponse:
    farm = _get_accessible_farm(farm_id, user, db)
    for field in ("name", "area_hectares", "state", "district", "village"):
        value = getattr(payload, field)
        if value is not None:
            setattr(farm, field, value.strip() if isinstance(value, str) else value)

    if payload.location is not None:
        if farm.location is None:
            farm.location = FarmLocation(
                farm_id=farm.id,
                latitude=payload.location.latitude,
                longitude=payload.location.longitude,
                source=payload.location.source.value,
            )
        else:
            farm.location.latitude = payload.location.latitude
            farm.location.longitude = payload.location.longitude
            farm.location.source = payload.location.source.value

    record_audit_event(
        db,
        actor_user_id=user.id,
        action="farm_updated",
        entity_type="farm",
        entity_id=farm.id,
    )
    db.commit()
    db.refresh(farm)
    return _serialize_farm(farm)


@router.delete(
    "/{farm_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a farm",
)
def delete_farm(
    farm_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    farm = _get_accessible_farm(farm_id, user, db)
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="farm_deleted",
        entity_type="farm",
        entity_id=farm.id,
    )
    db.delete(farm)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
