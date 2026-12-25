"""Tests for health endpoint, OpenAPI schema, CORS, and standardized error format."""

from datetime import datetime

from fastapi.testclient import TestClient

from app.main import create_app


def _make_client() -> TestClient:
    return TestClient(create_app())


def test_root_returns_service_links() -> None:
    client = _make_client()
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["docs"] == "/docs"
    assert payload["health"] == "/api/v1/health"


def test_health_endpoint_returns_expected_contract() -> None:
    client = _make_client()
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "FARmgrowth API"
    assert payload["phase"] == "phase-1-foundation"
    # Confirm valid ISO-8601 UTC timestamp
    parsed = datetime.fromisoformat(payload["timestamp_utc"].replace("Z", "+00:00"))
    assert parsed.tzinfo is not None


def test_openapi_schema_includes_health_route() -> None:
    client = _make_client()
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert "/api/v1/health" in schema["paths"]
    assert "decision-support" in schema["info"]["description"]


def test_cors_allows_configured_local_origin() -> None:
    client = _make_client()
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_rejects_unknown_origin() -> None:
    client = _make_client()
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "https://untrusted.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.headers.get("access-control-allow-origin") is None


def test_unknown_route_returns_standard_error_envelope() -> None:
    client = _make_client()
    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404
    payload = response.json()
    assert payload["error"]["code"] == "http_404"
    assert "message" in payload["error"]
