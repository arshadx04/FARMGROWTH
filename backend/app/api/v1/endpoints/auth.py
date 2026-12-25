"""Authentication and profile endpoints (Module 1)."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_token_payload, get_current_user, record_audit_event
from app.core.config import Settings, get_settings
from app.core.security import (
    create_access_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.database.base import utcnow
from app.database.session import get_db
from app.models.entities import PasswordResetToken, RevokedToken, User, UserProfile
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserProfileResponse,
    UserProfileUpdateRequest,
    UserResponse,
    UserRole,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _serialize_user(user: User) -> UserResponse:
    profile = user.profile
    return UserResponse(
        id=user.id,
        email=user.email,
        mobile_number=user.mobile_number,
        role=UserRole(user.role),
        is_active=user.is_active,
        created_at_utc=user.created_at_utc,
        profile=UserProfileResponse(
            full_name=profile.full_name if profile else "",
            state=profile.state if profile else None,
            district=profile.district if profile else None,
            village=profile.village if profile else None,
            preferred_language=profile.preferred_language if profile else "en",
            farm_name=profile.farm_name if profile else None,
            farm_area=profile.farm_area if profile else None,
        ),
    )


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new farmer account",
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    """Create a farmer account (elevated roles must be assigned by an administrator)."""
    normalized_email = payload.email.strip().lower()
    if "@" not in normalized_email:
        raise HTTPException(status_code=422, detail="A valid email address is required.")

    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        mobile_number=payload.mobile_number,
        hashed_password=hash_password(payload.password),
        role=UserRole.FARMER.value,
    )
    user.profile = UserProfile(
        full_name=payload.full_name.strip(),
        preferred_language=payload.preferred_language,
    )
    db.add(user)
    db.flush()
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="user_registered",
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
    db.refresh(user)

    token, _, expires_at = create_access_token(user.id, user.role, settings)
    return TokenResponse(
        access_token=token,
        expires_at_utc=expires_at,
        user=_serialize_user(user),
    )


@router.post("/login", response_model=TokenResponse, summary="Sign in with email and password")
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated.",
        )

    token, _, expires_at = create_access_token(user.id, user.role, settings)
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="user_logged_in",
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
    return TokenResponse(
        access_token=token,
        expires_at_utc=expires_at,
        user=_serialize_user(user),
    )


@router.post("/logout", response_model=MessageResponse, summary="Revoke current access token")
def logout(
    payload: dict[str, object] = Depends(get_current_token_payload),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    jti = str(payload["jti"])
    exp_ts = int(payload["exp"])  # type: ignore[arg-type]
    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)
    if db.get(RevokedToken, jti) is None:
        db.add(RevokedToken(jti=jti, user_id=user.id, expires_at_utc=expires_at))
        record_audit_event(
            db,
            actor_user_id=user.id,
            action="user_logged_out",
            entity_type="user",
            entity_id=user.id,
        )
        db.commit()
    return MessageResponse(message="Logged out successfully.")


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Request a one-time password reset token",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    normalized_email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized_email))
    dev_token: str | None = None

    if user is not None:
        raw_token, token_hash = generate_reset_token()
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=token_hash,
                expires_at_utc=utcnow() + timedelta(minutes=30),
            )
        )
        record_audit_event(
            db,
            actor_user_id=user.id,
            action="password_reset_requested",
            entity_type="user",
            entity_id=user.id,
        )
        db.commit()
        if settings.app_env != "production":
            dev_token = raw_token

    # Always return generic message to avoid user enumeration.
    return MessageResponse(
        message="If an account exists for that email, reset instructions have been prepared.",
        dev_reset_token=dev_token,
    )


@router.post("/reset-password", response_model=MessageResponse, summary="Reset password with token")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> MessageResponse:
    token_hash = hash_reset_token(payload.token)
    reset_record = db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
    )
    now = utcnow()
    if reset_record is None or reset_record.used_at_utc is not None:
        raise HTTPException(status_code=400, detail="Invalid or already used reset token.")

    exp = reset_record.expires_at_utc
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now:
        raise HTTPException(status_code=400, detail="Reset token has expired.")

    user = db.get(User, reset_record.user_id)
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid reset token.")

    user.hashed_password = hash_password(payload.new_password)
    reset_record.used_at_utc = now
    record_audit_event(
        db,
        actor_user_id=user.id,
        action="password_reset_completed",
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
    return MessageResponse(message="Password updated successfully.")


@router.get("/me", response_model=UserResponse, summary="Get current authenticated user profile")
def read_me(user: User = Depends(get_current_user)) -> UserResponse:
    return _serialize_user(user)


@router.put("/me", response_model=UserResponse, summary="Update current user profile")
def update_me(
    payload: UserProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    if user.profile is None:
        user.profile = UserProfile(user_id=user.id, full_name=payload.full_name or "")

    if payload.mobile_number is not None:
        user.mobile_number = payload.mobile_number
    for field in ("full_name", "state", "district", "village", "preferred_language", "farm_name", "farm_area"):
        value = getattr(payload, field)
        if value is not None:
            setattr(user.profile, field, value)

    record_audit_event(
        db,
        actor_user_id=user.id,
        action="profile_updated",
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
    db.refresh(user)
    return _serialize_user(user)
