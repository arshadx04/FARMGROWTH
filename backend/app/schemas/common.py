"""Shared schema enums and metadata definitions used across modules."""

from enum import StrEnum


class DataSourceType(StrEnum):
    """Explicit provenance required for every soil observation or measurement."""

    FARMER_REPORTED = "farmer_reported"
    QUESTIONNAIRE_ESTIMATED = "questionnaire_estimated"
    SENSOR_MEASURED = "sensor_measured"
    LABORATORY_MEASURED = "laboratory_measured"
