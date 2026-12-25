"""Unit tests for typed settings normalization and shared provenance enums."""

import pytest

from app.core.config import Settings
from app.schemas.common import DataSourceType


def test_api_prefix_normalization() -> None:
    settings = Settings(api_v1_prefix="api/v1/")
    assert settings.api_v1_prefix == "/api/v1"


def test_cors_origin_list_trims_and_filters_empty_entries() -> None:
    settings = Settings(cors_origins=" http://localhost:5173 , , http://127.0.0.1:5173 ")
    assert settings.cors_origin_list == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]


def test_invalid_log_level_raises_value_error() -> None:
    with pytest.raises(ValueError, match="log_level"):
        Settings(log_level="VERBOSE")


def test_data_source_enum_matches_scientific_contract() -> None:
    assert {source.value for source in DataSourceType} == {
        "farmer_reported",
        "questionnaire_estimated",
        "sensor_measured",
        "laboratory_measured",
    }
