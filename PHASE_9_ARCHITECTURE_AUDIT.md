# Phase 9 – Step 9.1: Project Architecture & Codebase Audit

**Repository:** `https://github.com/sorathiyalaksh37-lang/Fraud-Detection-System`  
**Audit Date:** 2026-12-16  
**Audit Mode:** Strictly read-only inspection (no retraining, no tuning, no dependency installation, no backend/frontend implementation, no artifact mutations).

---

## 1. Repository Structure Audit (Task 9.1.1)

| Top-Level Directory / File | Contents & Role | Count / Notes |
| --- | --- | --- |
| `notebooks/` | Phase 2–8 & Phase 8.5 (8.5.2–8.5.13) Jupyter notebooks | `19` notebooks (no `08_5_01_*.ipynb`; Step 8.5.1 was audit report only) |
| `src/` | Reusable ML validation & preprocessing modules | `2` files: [input_validator.py](file:///Users/lakshsorathiya/Fraud-Detection-System-1/src/input_validator.py), [v2_preprocessing.py](file:///Users/lakshsorathiya/Fraud-Detection-System-1/src/v2_preprocessing.py) |
| `data/` | Raw Kaggle CSV & Phase 3/4 processed CSVs + `scaler.pkl` | `data/raw/creditcard.csv` (`284,807 × 31`), `data/processed/` (`10` files) |
| `artifacts/` | V1 & V2 models, scalers, splits, preprocessing schemas, Phase 8.5 experiments, registry | `artifacts/models/final_fraud_model.pkl`, `artifacts/models/version_2/`, `artifacts/models/model_registry.json`, `artifacts/v2/`, `artifacts/experiments/phase_8_5/` |
| `reports/` | EDA, model evaluation, risk analysis, SHAP, robustness, and Phase 8.5 reports/plots | `reports/eda/`, `model_evaluation/`, `shap_explainability/`, `model_robustness/`, `phase_8_5/` |
| `tests/` | Automated test suite | **Does not exist yet** (`0` `.py` test files in repo) |
| `backend/` / `frontend/` | Application API / UI code | **None exists yet** |
| Root docs & config | Guides, summaries, requirements, README | `README.md`, `PROJECT_REQUIREMENTS.md`, `requirements.txt`, `PHASE_6_15_IMPLEMENTATION_GUIDE.md`, `PHASE_7_*`, `PHASE_8_COMPLETION_SUMMARY.md`, `PHASE_8_5_COMPLETION_SUMMARY.md` |

### Observed Duplication / Legacy Items (Preserved Read-Only)
- `artifacts/models/final_fraud_model.pkl` and `artifacts/models/xgboost_tuned.pkl` are identical copies (`SHA-256` prefix `257247ea7f77`).
- `data/processed/scaler.pkl` (`226,980` rows) vs. `artifacts/scalers/original_scaler.pkl` (`181,584` rows) represent Phase 3 vs. Phase 5 fit scopes; neither is required by V1 XGBoost or V2 LightGBM (`requires_scaling: False` for both).
- Legacy Phase 6.15/7/8 markdown guides sit alongside `PHASE_8_5_COMPLETION_SUMMARY.md` at repo root.

---

## 2. Model Artifact & Loading Audit (Task 9.1.2)

Both retained models were loaded read-only with `joblib.load` and tested against `5` rows from `data/processed/X_test.csv` validated through `src.input_validator.validate_transaction_input`.

| Property | Version 1 (`v1`) | Version 2 (`v2`) |
| --- | --- | --- |
| **Role** | Primary Reference & Fraud-Capture Baseline | Alternative High-Precision Candidate |
| **Model Path** | `artifacts/models/final_fraud_model.pkl` | `artifacts/models/version_2/final_lightgbm_model.pkl` |
| **Config Path** | `artifacts/final_model_config.json` | `artifacts/models/version_2/lightgbm_model_config.json` |
| **Registry Entry** | `artifacts/models/model_registry.json` (`models.version_1`) | `artifacts/models/model_registry.json` (`models.version_2`) |
| **Loaded Object Type** | `xgboost.sklearn.XGBClassifier` | `sklearn.pipeline.Pipeline` (`['engineer', 'column_transform', 'model']`) |
| **Input Interface** | `30`-col DataFrame (`Time`, `V1`–`V28`, `Amount`), `predict_proba` -> `float32` | `30`-col raw DataFrame (`predict_proba` -> `float64`; internally builds `33` engineered cols) |
| **Operating Threshold** | `0.15` (locked on Phase 6 validation) | `0.50` (candidate from Step 8.5.8 `5×3` Nested OOF) |
| **SHA-256 (Model)** | `257247ea7f77f36b4dc5f6ba0b475786b14344d8e50ab02fa671326762ae60e0` | `60cf9516ac8374a854d324cf5480cd3934a49929b88600ae59a79032861ce877` |
| **SHA-256 (Config)** | `5bcd9f36ddd1112ef7f3d4298670c308a20ce69f154516590d967f39af8eebfe` | `9c33ae47b00af396e3ceb48890900c2fc0cbaca21ec2833cbad151d28eb402e6` |
| **Separation Verified** | Separate file/config; untouched by V2 | Separate `version_2/` directory; untouched by V1 |
| **Sample Load Test** | Passed (`[4.9e-05, 3.0e-06, 1.07e-04, 1.0e-05, 2.66e-04]`) | Passed (`[2.0e-06, 1.0e-06, 3.0e-06, 0.0, 1.1e-05]`) |

### Critical Runtime Deserialization Finding
`artifacts/models/version_2/final_lightgbm_model.pkl` serializes `src.v2_preprocessing.FraudFeatureEngineer`. Consequently, **any FastAPI service or Docker container unpickling Version 2 MUST include the repository root (or `src` package parent) on `PYTHONPATH`** so `import src.v2_preprocessing` resolves at startup.

---

## 3. Existing Code & Reusability Audit (Task 9.1.3)

1. **`src/input_validator.py` (Reusable Directly):**
   - Exposes `validate_transaction_input(df, expected_features)` verifying `pd.DataFrame` type, non-empty rows, exact 30-column names and ordering, numeric dtypes, zero `NaN`/`Inf`, and `Amount >= 0`.
   - *Phase 9 Reuse:* Use in the inference adapter right before `model.predict_proba(df)` (after Pydantic converts JSON payload -> ordered DataFrame).
2. **`src/v2_preprocessing.py` (Reusable Directly):**
   - Exposes `ORIGINAL_FEATURES_30`, `ENGINEERED_FEATURES_33`, `TARGET_COLUMN`, `FraudFeatureEngineer`, `build_preprocessing_pipeline`, `build_model_pipeline`, `validate_transformed_output`, `get_feature_schema`.
   - *Phase 9 Reuse:* Required at unpickle time for `final_lightgbm_model.pkl`; `ORIGINAL_FEATURES_30` and `get_feature_schema()` can also drive API `/schema` and input validation metadata.
3. **Configuration Management:**
   - Machine-readable JSONs already exist at `artifacts/models/model_registry.json`, `artifacts/final_model_config.json`, `artifacts/models/version_2/lightgbm_model_config.json`, `artifacts/models/version_2/feature_columns.json`, and `artifacts/v2/preprocessing/feature_schema.json`.
4. **Missing Reusable Components (To Build in Phase 9):**
   - Unified model registry loader & runtime inference service supporting `v1` and `v2`, unified risk-tier mapper (explicitly separating V1 `0.15 / 0.75` vs. V2 `0.50 / 0.90` risk thresholds), SQLite persistence (`SQLAlchemy`), drift/monitoring calculator (comparing incoming batch distributions vs. training baseline stats), FastAPI endpoints, React + Vite UI, and `pytest` suite.

---

## 4. Dependency Audit (Task 9.1.4)

Inspected environment: **Python `3.13.9`** (Anaconda), **Node `v25.4.0`**, **npm `11.7.0`**, **Docker `29.4.3`**, **Docker Compose `v5.1.3`**.

| Package | Installed Version | Declared in `requirements.txt`? | Phase 9 Impact / Notes |
| --- | --- | --- | --- |
| `fastapi` | `0.115.0` | Commented out (`>=0.70.0`) | Ready locally; must be pinned for Docker/API |
| `pydantic` | `2.14.3` | Commented out (`>=1.9.0`) | Pydantic v2 API (`model_config`, `Field`, `field_validator`) |
| `uvicorn` | `0.30.6` | Commented out (`>=0.15.0`) | ASGI server for FastAPI |
| `sqlalchemy` | `2.0.35` | Not listed | Ready for SQLite prediction history |
| `httpx` | `0.27.2` | Not listed | Required for FastAPI `TestClient` |
| `pytest` | `8.3.3` | Not listed | Ready for unit & API integration tests |
| `pandas` | `2.2.3` | `>=1.3.0` | Compatible; pin for ABI stability |
| `numpy` | `2.5.5` | `>=1.21.0` | Note: NumPy `2.x` ABI; pin carefully with `scikit-learn 1.5.2` & `shap 0.54.1` |
| `scikit-learn` | `1.5.2` | `>=1.0.0` | **Must pin `==1.5.2`** to load `Pipeline`/`ColumnTransformer` pickle cleanly |
| `xgboost` | `2.1.2` | `>=1.5.0` | **Must pin `==2.1.2`** to match `final_fraud_model.pkl` |
| `lightgbm` | `4.5.0` | **Missing from `requirements.txt`** | **Critical gap:** required to unpickle `final_lightgbm_model.pkl` |
| `joblib` | `1.4.2` | `>=1.1.0` | Model serialization |
| `shap` | `0.54.1` | `>=0.40.0` | Optional local explanation endpoint (note: `numpy 2.x` compatibility verified in Step 8.5.11) |
| `imbalanced-learn` | `0.14.2` | `>=0.9.0` | Training-time dependency |
| `optuna` | `4.9.0` | **Missing from `requirements.txt`** | Used in Phase 8.5 notebooks |

**Action for Step 9.2:** Create pinned `backend/requirements-api.txt` (or split runtime vs. notebook dev requirements) rather than relying on loose `>=` minimums, ensuring `scikit-learn==1.5.2`, `xgboost==2.1.2`, and `lightgbm==4.5.0` match the pickled artifacts inside Docker.

---

## 5. Path Compatibility Audit (Task 9.1.6)

- **Canonical V1 Paths:** `artifacts/models/final_fraud_model.pkl` and `artifacts/final_model_config.json` are referenced across 14+ files (`notebooks/06`, `07`, `08`, `08_5_04`, `08_5_08`, `08_5_10`, `08_5_11`, `08_5_12`, `08_5_13`, `PHASE_6_15_*`, `PHASE_7_*`, `PHASE_8_*`, `README.md`, `PROJECT_REQUIREMENTS.md`, `model_registry.json`). **Keep them in place.**
- **Canonical V2 Paths:** `artifacts/models/version_2/final_lightgbm_model.pkl` and `artifacts/models/version_2/lightgbm_model_config.json` are referenced by `08_5_09`–`08_5_13`, `model_registry.json`, and Phase 8.5 reports. **Keep them in place.**
- **Notebook Relative Paths:** Notebooks resolve `PROJECT_ROOT` dynamically (`Path(".")` vs. `Path("..")`); zero `/Users/lakshsorathiya/...` hardcoded paths exist in active `notebooks/08_5_*` or `src/`.
- **Backend Path Strategy:** Resolve all artifact paths in `backend/` via `PROJECT_ROOT = Path(__file__).resolve().parents[...]` overridable via `FRAUD_PROJECT_ROOT` environment variable, reading paths directly from `artifacts/models/model_registry.json`.

---

## 6. Blockers, Risks & Non-Production Disclaimer

- **No Technical Blockers** for building the local FastAPI + React + SQLite + Docker prototype (`fastapi`, `pydantic`, `lightgbm`, `xgboost`, `sqlalchemy`, `pytest`, `node`/`npm`, `docker` are all available).
- **Important Engineering Risks to Mitigate in Step 9.2+:**
  1. `PYTHONPATH` must expose `src/` when loading V2's pickled `FraudFeatureEngineer`.
  2. `numpy` / `scikit-learn` / `lightgbm` / `xgboost` versions must be pinned identically in Docker.
  3. **Production Readiness Caveat:** Neither V1 nor V2 is production-ready for live banking (48-hour Sept 2013 anonymized PCA dataset, no temporal drift validation, no velocity/device/merchant features). All UI/API responses must surface non-production prototype status and explicit model-specific threshold semantics (`V1: 0.15`, `V2: 0.50`).
