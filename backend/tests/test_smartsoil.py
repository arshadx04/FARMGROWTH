"""Unit and API tests for Module 2: SmartSoil preliminary soil identification."""

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.schemas.soil import DrainageOption, SoilColourOption, SoilFeelOption, WetRibbonOption


def _client() -> TestClient:
    return TestClient(create_app())


def test_questionnaire_endpoint_returns_four_bilingual_steps() -> None:
    response = _client().get("/api/v1/soil/questionnaire")
    assert response.status_code == 200
    data = response.json()
    assert len(data["steps"]) == 4
    assert [s["field"] for s in data["steps"]] == [
        "soil_feel",
        "wet_ribbon",
        "drainage",
        "soil_colour",
    ]
    ribbon_step = data["steps"][1]
    assert ribbon_step["has_ribbon_illustration"] is True
    assert all(step["prompt_hi"] and step["prompt_en"] for step in data["steps"])


@pytest.mark.parametrize(
    ("feel", "ribbon", "expected_group", "expected_confidence"),
    [
        ("gritty_or_sandy", "no_ribbon", "sandy", "high"),
        ("crumbly", "short_ribbon", "loamy", "high"),
        ("sticky", "long_ribbon", "clay_rich", "high"),
        ("smooth_or_powdery", "no_ribbon", "silt_rich", "moderate"),
        ("smooth_or_powdery", "short_ribbon", "silt_rich", "moderate"),
        ("gritty_or_sandy", "short_ribbon", "loamy", "moderate"),
        ("crumbly", "medium_ribbon", "loamy", "moderate"),
        ("sticky", "medium_ribbon", "clay_rich", "moderate"),
        ("not_sure", "not_sure", "uncertain", "low"),
        ("gritty_or_sandy", "long_ribbon", "uncertain", "low"),
        ("sticky", "no_ribbon", "uncertain", "low"),
        ("gritty_or_sandy", "not_sure", "sandy", "low"),
        ("not_sure", "long_ribbon", "clay_rich", "moderate"),
    ],
)
def test_identify_soil_texture_matrix(
    feel: str,
    ribbon: str,
    expected_group: str,
    expected_confidence: str,
) -> None:
    response = _client().post(
        "/api/v1/soil/identify",
        json={
            "soil_feel": feel,
            "wet_ribbon": ribbon,
            "drainage": "drains_moderately",
            "soil_colour": "brown",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["preliminary_texture_group"] == expected_group
    assert body["confidence_level"] == expected_confidence
    assert body["texture_source"] == "questionnaire_estimated"
    assert body["is_laboratory_result"] is False
    assert body["laboratory_testing_recommended"] is True
    assert body["reasons"]
    assert body["next_steps"]

    # Chemistry must never be invented
    chem = body["chemistry_status"]
    assert chem["values_inferred"] is False
    assert chem["nitrogen"] is None
    assert chem["phosphorus"] is None
    assert chem["potassium"] is None
    assert chem["ph"] is None
    assert chem["ec"] is None

    # Individual observations keep explicit farmer_reported provenance
    assert body["observed_drainage"]["source"] == "farmer_reported"
    assert body["reported_soil_colour"]["source"] == "farmer_reported"
    assert body["soil_feel"]["source"] == "farmer_reported"
    assert body["wet_ribbon"]["source"] == "farmer_reported"


def test_soil_colour_never_changes_texture_or_chemistry() -> None:
    client = _client()
    baseline = client.post(
        "/api/v1/soil/identify",
        json={
            "soil_feel": SoilFeelOption.CRUMBLY.value,
            "wet_ribbon": WetRibbonOption.SHORT_RIBBON.value,
            "drainage": DrainageOption.DRAINS_MODERATELY.value,
            "soil_colour": SoilColourOption.BROWN.value,
        },
    ).json()

    for colour in SoilColourOption:
        result = client.post(
            "/api/v1/soil/identify",
            json={
                "soil_feel": SoilFeelOption.CRUMBLY.value,
                "wet_ribbon": WetRibbonOption.SHORT_RIBBON.value,
                "drainage": DrainageOption.DRAINS_MODERATELY.value,
                "soil_colour": colour.value,
            },
        ).json()
        assert result["preliminary_texture_group"] == baseline["preliminary_texture_group"]
        assert result["confidence_level"] == baseline["confidence_level"]
        assert result["reported_soil_colour"]["value"] == colour.value
        assert result["chemistry_status"]["values_inferred"] is False


def test_drainage_stays_separate_and_flags_physical_mismatch() -> None:
    client = _client()
    sandy_ponding = client.post(
        "/api/v1/soil/identify",
        json={
            "soil_feel": "gritty_or_sandy",
            "wet_ribbon": "no_ribbon",
            "drainage": "collects_on_surface",
            "soil_colour": "light_or_pale",
        },
    ).json()
    assert sandy_ponding["preliminary_texture_group"] == "sandy"
    assert sandy_ponding["observed_drainage"]["value"] == "collects_on_surface"
    assert sandy_ponding["drainage_note"] is not None
    assert "hardpan" in sandy_ponding["drainage_note"].lower()

    clay_fast = client.post(
        "/api/v1/soil/identify",
        json={
            "soil_feel": "sticky",
            "wet_ribbon": "long_ribbon",
            "drainage": "drains_quickly",
            "soil_colour": "black",
        },
    ).json()
    assert clay_fast["preliminary_texture_group"] == "clay_rich"
    assert clay_fast["drainage_note"] is not None
    assert "cracks" in clay_fast["drainage_note"].lower()


def test_uncertain_or_conflicting_answers_strongly_recommend_lab_test() -> None:
    body = _client().post(
        "/api/v1/soil/identify",
        json={
            "soil_feel": "not_sure",
            "wet_ribbon": "not_sure",
            "drainage": "not_sure",
            "soil_colour": "not_sure",
        },
    ).json()
    assert body["preliminary_texture_group"] == "uncertain"
    assert body["lab_test_urgency"] == "strongly_recommended"
    assert body["drainage_note"] is not None


def test_invalid_option_returns_standard_validation_error() -> None:
    response = _client().post(
        "/api/v1/soil/identify",
        json={"soil_feel": "magic_soil"},
    )
    assert response.status_code == 422
    payload = response.json()
    assert payload["error"]["code"] == "validation_error"
