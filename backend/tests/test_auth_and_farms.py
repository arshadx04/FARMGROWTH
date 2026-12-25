"""Integration tests for Module 1 (Auth/RBAC), Module 8 (Farms), and Soil Reports."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.database.base import Base
from app.database.session import build_engine, get_db
from app.main import create_app
from app.models.entities import AuditLog


@pytest.fixture()
def api_client(tmp_path: Path) -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
    """Spin up an isolated temporary SQLite database per test."""
    db_file = tmp_path / "test_farmgrowth.db"
    engine = build_engine(f"sqlite:///{db_file}")
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client, TestingSessionLocal
    engine.dispose()


def _register_user(
    client: TestClient,
    email: str = "farmer.a@example.com",
    password: str = "StrongPass123!",
    full_name: str = "Asha Patel",
) -> dict[str, object]:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "password": password,
            "preferred_language": "hi",
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_auth_register_login_profile_and_logout_revocation(
    api_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, session_factory = api_client

    reg = _register_user(client)
    token = str(reg["access_token"])
    assert reg["user"]["role"] == "farmer"  # type: ignore[index]

    # Duplicate registration rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={"full_name": "Duplicate", "email": "farmer.a@example.com", "password": "Password123!"},
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "farmer.a@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    headers = {"Authorization": f"Bearer {token}"}
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["profile"]["full_name"] == "Asha Patel"

    updated = client.put(
        "/api/v1/auth/me",
        headers=headers,
        json={"district": "Bhopal", "village": "Kolar", "farm_area": 3.5},
    )
    assert updated.status_code == 200
    assert updated.json()["profile"]["district"] == "Bhopal"

    # Logout revokes JWT immediately
    logout = client.post("/api/v1/auth/logout", headers=headers)
    assert logout.status_code == 200
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401

    with session_factory() as db:
        actions = set(db.scalars(select(AuditLog.action)).all())
        assert {"user_registered", "profile_updated", "user_logged_out"}.issubset(actions)


def test_forgot_and_reset_password_flow(
    api_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _ = api_client
    _register_user(client, email="reset@example.com", password="OldPassword123!")

    forgot = client.post("/api/v1/auth/forgot-password", json={"email": "reset@example.com"})
    assert forgot.status_code == 200
    reset_token = forgot.json()["dev_reset_token"]
    assert reset_token

    reset = client.post(
        "/api/v1/auth/reset-password",
        json={"token": reset_token, "new_password": "NewPassword456!"},
    )
    assert reset.status_code == 200

    # Reuse rejected
    assert (
        client.post(
            "/api/v1/auth/reset-password",
            json={"token": reset_token, "new_password": "AnotherPassword789!"},
        ).status_code
        == 400
    )

    # Old password fails, new password works
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "reset@example.com", "password": "OldPassword123!"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": "reset@example.com", "password": "NewPassword456!"},
        ).status_code
        == 200
    )


def test_farm_crud_ownership_isolation_and_soil_reports(
    api_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _ = api_client

    # Unauthenticated access rejected
    assert client.get("/api/v1/farms").status_code == 401

    farmer_a = _register_user(client, email="owner@example.com", full_name="Owner Farmer")
    farmer_b = _register_user(client, email="other@example.com", full_name="Other Farmer")
    headers_a = {"Authorization": f"Bearer {farmer_a['access_token']}"}
    headers_b = {"Authorization": f"Bearer {farmer_b['access_token']}"}

    created = client.post(
        "/api/v1/farms",
        headers=headers_a,
        json={
            "name": "North Black Soil Plot",
            "area_hectares": 2.4,
            "state": "Madhya Pradesh",
            "district": "Indore",
            "location": {"latitude": 22.7196, "longitude": 75.8577, "source": "farmer_reported"},
        },
    )
    assert created.status_code == 201
    farm_id = created.json()["id"]

    # Farmer B must NOT access or modify Farmer A's farm
    assert client.get(f"/api/v1/farms/{farm_id}", headers=headers_b).status_code == 403
    assert (
        client.put(f"/api/v1/farms/{farm_id}", headers=headers_b, json={"name": "Hijacked"}).status_code
        == 403
    )
    assert client.delete(f"/api/v1/farms/{farm_id}", headers=headers_b).status_code == 403
    assert client.get(f"/api/v1/soil/reports/{farm_id}", headers=headers_b).status_code == 403

    # Reject falsely marking a questionnaire report as laboratory-grade
    bad_report = client.post(
        "/api/v1/soil/reports",
        headers=headers_a,
        json={
            "farm_id": farm_id,
            "report_type": "questionnaire",
            "is_laboratory_result": True,
        },
    )
    assert bad_report.status_code == 422

    # Save valid questionnaire report + lab report preserving provenance & units
    q_report = client.post(
        "/api/v1/soil/reports",
        headers=headers_a,
        json={
            "farm_id": farm_id,
            "report_type": "questionnaire",
            "preliminary_texture_group": "loamy",
            "texture_source": "questionnaire_estimated",
            "confidence_level": "high",
            "is_laboratory_result": False,
            "observations": [
                {"property_name": "soil_colour", "value_text": "black", "source": "farmer_reported"}
            ],
        },
    )
    assert q_report.status_code == 201

    lab_report = client.post(
        "/api/v1/soil/reports",
        headers=headers_a,
        json={
            "farm_id": farm_id,
            "report_type": "laboratory",
            "is_laboratory_result": True,
            "lab_name": "KVK Indore Soil Lab",
            "measurements": [
                {"parameter": "ph", "value_numeric": 7.4, "unit": "pH", "source": "laboratory_measured"},
                {"parameter": "nitrogen", "value_numeric": 240.0, "unit": "kg/ha", "source": "laboratory_measured"},
            ],
        },
    )
    assert lab_report.status_code == 201

    history = client.get(f"/api/v1/soil/reports/{farm_id}", headers=headers_a)
    assert history.status_code == 200
    assert len(history.json()) == 2

    # Owner can update and delete their own farm
    upd = client.put(f"/api/v1/farms/{farm_id}", headers=headers_a, json={"area_hectares": 3.0})
    assert upd.status_code == 200
    assert upd.json()["area_hectares"] == 3.0
    assert client.delete(f"/api/v1/farms/{farm_id}", headers=headers_a).status_code == 204


def test_production_rejects_default_jwt_placeholder() -> None:
    prod_settings = Settings(app_env="production")
    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        prod_settings.validate_production_secrets()
