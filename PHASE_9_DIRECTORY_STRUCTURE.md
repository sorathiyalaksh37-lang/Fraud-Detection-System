# Phase 9 – Proposed Directory Structure

**Principle:** Add `backend/`, `frontend/`, `tests/`, and Docker orchestration cleanly around the existing ML repository **without moving, renaming, or modifying** any Phase 1–8.5 notebooks, datasets, scalers, `src/` modules, `artifacts/`, or `reports/`.

```text
Fraud-Detection-System-1/
├── data/                                  # [EXISTING - READ-ONLY] Raw & processed datasets
├── notebooks/                             # [EXISTING - READ-ONLY] Phases 2-8.5 notebooks
├── reports/                               # [EXISTING - READ-ONLY] Evaluation, SHAP, Phase 8.5 reports
├── artifacts/                             # [EXISTING - READ-ONLY]
│   ├── final_model_config.json            #   V1 locked config (thr=0.15)
│   ├── models/
│   │   ├── final_fraud_model.pkl          #   V1 Tuned XGBoost (30 feat)
│   │   ├── model_registry.json            #   Canonical V1 & V2 registry
│   │   └── version_2/
│   │       ├── final_lightgbm_model.pkl   #   V2 Tuned LightGBM Pipeline (33 feat)
│   │       ├── lightgbm_model_config.json #   V2 config (candidate thr=0.50)
│   │       ├── feature_columns.json
│   │       └── training_metadata.json
│   └── v2/                                #   Split indices & preprocessing configs
├── src/                                   # [EXISTING - REUSED BY BACKEND]
│   ├── input_validator.py                 #   30-feature DataFrame validation
│   └── v2_preprocessing.py                #   FraudFeatureEngineer & V2 Pipeline
│
├── backend/                               # [NEW - PHASE 9 FASTAPI SERVICE]
│   ├── __init__.py
│   ├── main.py                            # FastAPI entrypoint, lifespan model loading, CORS
│   ├── config.py                          # Settings (FRAUD_PROJECT_ROOT, SQLite URL, defaults)
│   ├── requirements-api.txt               # Pinned runtime & ML dependencies for API/Docker
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── prediction.py                  # Pydantic v2 request/response schemas (single & batch)
│   │   ├── models.py                      # Registry & model metadata response schemas
│   │   └── monitoring.py                  # History, summary stats, & PSI drift schemas
│   ├── services/
│   │   ├── __init__.py
│   │   ├── model_registry.py              # Loads model_registry.json, verifies SHA-256, caches V1/V2
│   │   ├── inference.py                   # Validates via src.input_validator, scores V1/V2, risk bands
│   │   ├── monitoring.py                  # Computes PSI / feature drift vs. X_train baseline stats
│   │   └── explainability.py              # Optional per-transaction SHAP attribution helper
│   ├── db/
│   │   ├── __init__.py
│   │   ├── database.py                    # SQLAlchemy engine & SQLite session management
│   │   └── models.py                      # PredictionLog ORM table (tx_id, model_version, prob, risk, timestamp)
│   └── routers/
│       ├── __init__.py
│       ├── health.py                      # GET /health, GET /ready (SHA-256 & model load check)
│       ├── models.py                      # GET /api/v1/models (registry, thresholds, caveats)
│       ├── predict.py                     # POST /api/v1/predict, POST /api/v1/predict/batch, compare V1 vs V2
│       └── monitoring.py                  # GET /api/v1/history, GET /api/v1/monitoring/summary, POST /api/v1/monitoring/drift
│
├── frontend/                              # [NEW - PHASE 9 REACT + VITE UI]
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/
│       │   └── client.js                  # Typed fetch wrapper for FastAPI endpoints
│       ├── components/
│       │   ├── ModelSelectorBanner.jsx    # Switch V1 (Fraud-Capture 0.15) vs V2 (High-Precision 0.50) + disclaimer
│       │   ├── TransactionForm.jsx        # 30-feature scoring form + preset sample loader
│       │   ├── BatchUploadPanel.jsx       # CSV batch scoring & side-by-side V1 vs V2 comparison
│       │   ├── PredictionResultCard.jsx   # Fraud prob, binary verdict, risk tier, optional SHAP bars
│       │   ├── HistoryTable.jsx           # SQLite prediction audit log viewer
│       │   └── DriftMonitoringPanel.jsx   # Prediction volume, fraud rate, PSI feature drift charts
│       └── styles/
│           └── app.css
│
├── tests/                                 # [NEW - PHASE 9 PYTEST SUITE]
│   ├── conftest.py
│   ├── test_input_validator.py            # Existing src/input_validator.py + v2_preprocessing.py tests
│   ├── test_model_registry.py             # SHA-256 verification & V1/V2 reload tests
│   ├── test_api_predict.py                # FastAPI TestClient: V1, V2, compare, batch, error cases
│   └── test_db_and_monitoring.py          # SQLite persistence & PSI drift calculation tests
│
├── docker/                                # [NEW - CONTAINERIZATION]
│   ├── backend.Dockerfile                 # Python 3.11/3.13 slim image with PYTHONPATH=/app
│   └── frontend.Dockerfile                # Multi-stage Node build -> Nginx static + /api proxy
├── docker-compose.yml                     # Orchestrates backend (:8000) + frontend (:5173/:80) + SQLite volume
├── .dockerignore
├── PHASE_9_ARCHITECTURE_AUDIT.md          # [STEP 9.1]
├── PHASE_9_DIRECTORY_STRUCTURE.md         # [STEP 9.1]
└── PHASE_9_IMPLEMENTATION_PLAN.md         # [STEP 9.1]
```
