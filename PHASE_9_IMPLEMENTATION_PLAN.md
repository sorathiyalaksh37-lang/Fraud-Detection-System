# Phase 9 – Implementation Plan (Production ML System Prototype)

**Basis:** [PHASE_9_ARCHITECTURE_AUDIT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/PHASE_9_ARCHITECTURE_AUDIT.md) & [PHASE_9_DIRECTORY_STRUCTURE.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/PHASE_9_DIRECTORY_STRUCTURE.md).  
**Scope Disclaimer:** Phase 9 engineers a reproducible **prototype web application** (FastAPI + React/Vite + SQLite + Drift Monitoring + Docker) around the retained Version 1 and Version 2 models. Neither model is cleared for live banking deployment without the 12 pre-production gates in [NEXT_PHASE_ROADMAP.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/NEXT_PHASE_ROADMAP.md).

---

## 1. System Architecture & Data Flow

```text
+-----------------------+       HTTP/JSON        +----------------------------------+
| React + Vite Frontend | <--------------------> | FastAPI Backend (:8000)          |
| - V1 / V2 Selector    |                        | - Pydantic v2 Input Validation   |
| - Single/Batch Form   |                        | - Router: /predict, /models,     |
| - History & Drift UI  |                        |   /history, /monitoring/drift    |
+-----------------------+                        +----------------+-----------------+
                                                                  |
                         +----------------------------------------+----------------------------------------+
                         v                                        v                                        v
          +--------------+--------------+          +--------------+--------------+          +--------------+--------------+
          | Model Registry & Inference  |          | SQLite Persistence (ORM)    |          | Drift & Monitoring Service  |
          | - Reads model_registry.json |          | - PredictionLog table       |          | - PSI vs dev baseline bins  |
          | - Verifies SHA-256 at boot  |          | - Model version & threshold |          | - Alert-rate & prob drift   |
          | - src/input_validator.py    |          | - Risk band & latency ms    |          | - Non-causal SHAP (optional)|
          | - V1 XGBoost (30, thr=0.15) |          +-----------------------------+          +-----------------------------+
          | - V2 LightGBM Pipe (33,0.50)|
          +-----------------------------+
```

### End-to-End Request Lifecycle (`POST /api/v1/predict`)
1. **Schema Validation (API Boundary):** Pydantic v2 validates JSON payload (`Time >= 0`, `Amount >= 0`, `V1`–`V28` finite floats, `model_version` in `{"v1", "v2", "both"}`).
2. **ML Input Guardrail (Reused Module):** Converts payload to an ordered `30`-column `pd.DataFrame` (`ORIGINAL_FEATURES_30`) and runs `src.input_validator.validate_transaction_input(...)`.
3. **Model Routing & Preprocessing:**
   - **`v1`:** Passes the `30` original features directly to `final_fraud_model.pkl` (`XGBClassifier`); applies locked threshold **`0.15`** and Phase 6.15 risk tiers (`Low < 0.15`, `Medium [0.15, 0.75)`, `High >= 0.75`).
   - **`v2`:** Passes the `30` raw features into `final_lightgbm_model.pkl` (`Pipeline` internally executes `FraudFeatureEngineer` -> `33` features -> `ColumnTransformer` -> `LGBMClassifier`); applies candidate threshold **`0.50`** and V2-aligned risk tiers (`Low < 0.50`, `Medium [0.50, 0.90)`, `High >= 0.90`).
   - **`both`:** Evaluates both models on the identical transaction and returns side-by-side probabilities, verdicts, risk levels, and disagreement flags.
4. **Audit Logging (SQLite):** Writes prediction metadata (`request_id`, `timestamp_utc`, `model_version`, `model_sha256_prefix`, `threshold_used`, `fraud_probability`, `predicted_class`, `risk_level`, `amount`, `latency_ms`, and hashed/non-PII feature summary) to SQLite without blocking response.
5. **Monitoring:** Aggregates prediction logs for `/api/v1/monitoring/summary` and computes Population Stability Index (`PSI`) across logged transactions vs. precomputed Development Pool quantiles (`artifacts/v2/preprocessing/` or lightweight baseline summary JSON generated read-only from `X_train.csv`).

---

## 2. API Responsibilities

| Endpoint | Method | Responsibility |
| --- | --- | --- |
| `/health` & `/ready` | `GET` | Liveness + readiness (confirms V1/V2 loaded & SHA-256 digests match `model_registry.json`) |
| `/api/v1/models` | `GET` | Returns V1 & V2 metadata, thresholds, CV/test summaries, and non-production caveats |
| `/api/v1/models/sample` | `GET` | Returns anonymized non-sensitive sample payloads from permitted dev/test templates for UI testing |
| `/api/v1/predict` | `POST` | Scores a single transaction (`v1`, `v2`, or `both`), assigns risk tier, persists log |
| `/api/v1/predict/batch` | `POST` | Scores up to `N` transactions (JSON list or CSV upload), returns batch summary & predictions |
| `/api/v1/history` | `GET` | Paginated query of SQLite `PredictionLog` filterable by `model_version`, `risk_level`, and date |
| `/api/v1/monitoring/summary` | `GET` | Alert rate, risk-tier counts, latency percentiles, and V1-vs-V2 disagreement rate |
| `/api/v1/monitoring/drift` | `GET` | Computes PSI for `Time`, `Amount`, and key PCA components (`V14`, `V4`, `V12`, `V10`, `V11`) against dev baseline bins |

---

## 3. Sequenced Phase 9 Execution Plan (Pending Approval)

- **Step 9.2 – Backend Core, Registry Loader & Inference Layer:**
  - Create `backend/requirements-api.txt` pinning `fastapi`, `pydantic`, `uvicorn`, `sqlalchemy`, `scikit-learn==1.5.2`, `xgboost==2.1.2`, `lightgbm==4.5.0`, `pandas==2.2.3`, `numpy`, `joblib==1.4.2`, `httpx`, `pytest`.
  - Implement `backend/config.py`, `backend/services/model_registry.py` (with SHA-256 verification), `backend/services/inference.py` (reusing `src/input_validator.py` and `src/v2_preprocessing.py`), and unit tests in `tests/`.
- **Step 9.3 – FastAPI Endpoints, SQLite History & Monitoring Service:**
  - Implement SQLite ORM (`backend/db/`), routers (`health`, `models`, `predict`, `monitoring`), precomputed lightweight baseline histogram JSON for PSI drift (computed read-only from `X_train.csv`), and FastAPI `TestClient` integration tests.
- **Step 9.4 – React + Vite Frontend:**
  - Scaffold `frontend/` with Vite + React: Model Selector (`V1 Capture 0.15` vs `V2 High-Precision 0.50` vs `Compare Both`), single & batch scoring views, risk classification badge, SQLite prediction history table, and PSI drift monitoring charts.
- **Step 9.5 – Dockerization & End-to-End Verification:**
  - Add `docker/backend.Dockerfile`, `docker/frontend.Dockerfile`, `docker-compose.yml`, `.dockerignore`; verify `PYTHONPATH`, container build, healthcheck, cross-origin/proxy routing, and full `pytest` + browser verification while confirming zero changes to V1/V2 artifacts.
