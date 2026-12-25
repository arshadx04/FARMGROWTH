# FARmgrowth ML Pipeline

This directory houses the data preparation, model training, evaluation, and versioned artifacts for the AI Crop Recommendation Engine (**Phase 5**).

## Structure
- `datasets/` — Dataset documentation, checksums, and gitignored raw downloads (`datasets/raw/`).
- `preprocessing/` — Validation, schema checks, leakage-safe splitting, and missing-value handling (missing measurements are never silently fabricated).
- `training/` — Transparent baseline model, Random Forest, and XGBoost comparison pipelines.
- `evaluation/` — Class-wise metrics, confusion matrices, and calibration/validation reports.
- `models/` — Versioned model artifacts and metadata manifests (binaries gitignored).

## Scientific Guardrails
- No fabricated accuracy metrics or yield estimates.
- Every dataset's source, coverage, and limitations must be documented before training.
- If validated regional data is insufficient, the API must explicitly label recommendations as a **rule-based prototype**.

Status: **Planned (Phase 5)**. Not yet implemented.
