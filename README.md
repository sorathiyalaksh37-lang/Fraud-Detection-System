# FraudGuard — Intelligent Financial Fraud Detection System

[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-REST%20API-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.2%20%2B%20Vite-61DAFB.svg)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Pytest-104%20Passing-brightgreen.svg)](#testing--verification)

An end-to-end machine learning fraud detection platform built on the European Credit Card Fraud Detection dataset. **FraudGuard** combines two audited ML models (**XGBoost V1** and **LightGBM Pipeline V2**), a FastAPI inference & SQLite audit backend, and a redesigned multi-page React dashboard with verified sample testing, model comparison, guided batch scoring, and honest drift telemetry.

> **Prototype Disclaimer:** FraudGuard is an engineering and ML evaluation prototype. Neither model is cleared for autonomous live banking decisions without chronological multi-month validation, security hardening, and compliance approval.

---

## Table of Contents

- [Key Features](#key-features)
- [Model Registry & Benchmark Summary](#model-registry--benchmark-summary)
- [System Architecture](#system-architecture)
- [Repository Structure](#repository-structure)
- [Quick Start](#quick-start)
- [API Endpoints](#api-endpoints)
- [Frontend Workflows](#frontend-workflows)
- [Testing & Verification](#testing--verification)
- [Documentation Index](#documentation-index)

---

## Key Features

- **Dual Model Serving (Protected Artifacts):**
  - **Version 1 (XGBoost):** Evaluates the 30 original features directly with locked threshold `0.15` (fraud-capture-oriented reference baseline).
  - **Version 2 (LightGBM Pipeline):** Accepts the same 30 original inputs and generates 33 engineered features inside a leakage-safe scikit-learn `Pipeline` (`Hour_From_Start`, `Log_Amount`, `Is_Zero_Amount`) with candidate threshold `0.50` (false-alarm-reduction candidate).
  - Both model artifacts and configs are verified via SHA-256 on startup and readiness checks (`/ready`).
- **Two-Mode Single Prediction & Side-by-Side Comparison:**
  - **Mode A (Verified Historical Samples):** Dynamically serves real anonymized rows from `data/processed/X_test.csv` via `GET /api/v1/samples` (with clear unconfigured-dataset handling and zero fabricated PCA values).
  - **Mode B (Advanced 30-Feature Testing & CSV Row Import):** Logically grouped `Time`, `Amount`, and `V1`–`V28` inputs with tooltips and strict finite/non-negative validation.
- **Guided 9-Step Bulk CSV Analysis:** Template download, column guide, client-side strict validation (`NaN`/`Infinity`/missing/negative checks, max `1,000` rows, order preserved, zero silent row drops), record preview, risk-tier breakdown, and CSV export.
- **Audit Logging, Analytics & Honest Monitoring:**
  - SQLite WAL-mode prediction history with search, multi-filter querying, CSV export, and per-record inspection modal.
  - Real-time API usage analytics separated cleanly from offline dataset metrics.
  - Population Stability Index (PSI) drift endpoint returning explicit states (`baseline_not_configured`, `insufficient_data`, `available`, `unavailable`) with zero placeholder PSI numbers.

---

## Model Registry & Benchmark Summary

Evaluated on the historical test split (`data/processed/X_test.csv`, `56,746` rows, `95` fraud cases) recorded in `artifacts/models/model_registry.json`:

| Model | Features | Operating Threshold | PR-AUC | Precision | Recall | F1-Score | Confusion Counts (TP / FP / FN) | Role |
|---|---|---:|---:|---:|---:|---:|---|---|
| **V1 — XGBoost** | 30 original (`Time, V1..V28, Amount`) | `0.15` | `0.8186` | `82.80%` | `81.05%` | `0.8191` | `77 / 16 / 18` | Primary fraud-capture reference |
| **V2 — LightGBM Pipeline** | 33 engineered (via `FraudFeatureEngineer`) | `0.50` | `0.8252` | `93.67%` | `77.89%` | `0.8506` | `74 / 5 / 21` | High-precision false-alarm reduction |

Application-level risk tiers (independent of model binary thresholds): **Low** (`< 0.15`), **Medium** (`0.15` to `< 0.75`), **High** (`>= 0.75`).

---

## System Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│  React 18 + Vite + Tailwind CSS Frontend (FraudGuard UI)             │
│  Overview · Single Check · Bulk Analysis · Compare · History · Help  │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │ REST JSON (Axios)
                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  FastAPI Backend (:8000)                                             │
│  ├── /api/v1/predict, /predict/batch, /predict/compare               │
│  ├── /api/v1/samples (verified X_test rows) & /api/v1/models         │
│  ├── /api/v1/history & /api/v1/monitoring/{summary,drift}            │
│  └── /health, /ready (SHA-256 + memory load + SQLite verification)   │
└───────────────┬────────────────────────────────┬─────────────────────┘
                │                                │
                ▼                                ▼
┌───────────────────────────────┐  ┌───────────────────────────────────┐
│  ML Registry & Inference      │  │  SQLite Audit Store (WAL mode)    │
│  · V1 XGBoost (.pkl)          │  │  · prediction_logs table          │
│  · V2 LightGBM Pipeline (.pkl)│  │  · timestamps, probs, thresholds  │
└───────────────────────────────┘  └───────────────────────────────────┘
```

---

## Repository Structure

```text
Fraud-Detection-System-1/
├── artifacts/
│   ├── final_model_config.json          # Version 1 XGBoost configuration
│   ├── models/
│   │   ├── final_fraud_model.pkl        # Version 1 trained XGBClassifier
│   │   ├── model_registry.json          # Canonical registry & SHA-256 hashes
│   │   └── version_2/
│   │       ├── final_lightgbm_model.pkl # Version 2 scikit-learn Pipeline
│   │       └── lightgbm_model_config.json
│   └── experiments/phase_8_5/           # Cross-validation & tuning artifacts
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py                      # FastAPI app + eager model lifespan loader
│       ├── api/                         # health, models, predict, samples, history, monitoring
│       ├── core/                        # config & pydantic-settings
│       ├── db/                          # SQLAlchemy engine & PredictionLog ORM
│       ├── ml/                          # ModelRegistry & inference pipeline
│       ├── schemas/                     # Pydantic v2 strict 30-feature contracts
│       └── services/                    # prediction_logger & drift monitoring
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── src/
│       ├── components/                  # common UI + dashboard KPI + FraudGuard layout
│       ├── data/sampleTransactions.js   # Strict 30-feature CSV parser & schema constants
│       ├── pages/                       # Overview, SinglePrediction, ModelComparison,
│       │                                # BatchPrediction, TransactionHistory, Analytics,
│       │                                # Monitoring, Help
│       └── services/                    # Axios client & fraudApi endpoints
├── notebooks/                           # Phase 1–8.5 reproducible ML notebooks
├── reports/                             # Phase 7 & 8.5 analysis reports and charts
├── src/                                 # Reusable validator & V2 preprocessing module
├── tests/                               # Pytest regression & integration suite
├── docker-compose.yml
├── pytest.ini
├── FRONTEND_UX_AUDIT.md
├── FRONTEND_REDESIGN_REPORT.md
└── DOCKER_SETUP_GUIDE.md
```

---

## Quick Start

### Option 1: Local Development (Recommended for Active Testing)

**1. Start Backend API (port `8000`)**

```bash
pip install -r backend/requirements.txt
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

Verify readiness:

```bash
curl http://localhost:8000/ready
# {"status":"healthy", ... "models_loaded":{"v1":"loaded","v2":"loaded"}, "database_status":"connected"}
```

**2. Start Frontend Dev Server (port `5173`)**

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

Open `http://localhost:5173/` in your browser (Swagger API docs available at `http://localhost:8000/docs`).

### Option 2: Docker Compose (ports `3000` & `8000`)

```bash
docker compose up --build -d
```

- **Frontend UI:** `http://localhost:3000/`
- **Backend API:** `http://localhost:8000/docs`

For full container environment options, see [DOCKER_SETUP_GUIDE.md](DOCKER_SETUP_GUIDE.md).

---

## API Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Fast container liveness probe |
| `GET` | `/ready` | Readiness check verifying V1/V2 SHA-256, in-memory model load, and SQLite connectivity |
| `GET` | `/api/v1/models` | List registered V1 and V2 metadata, thresholds, and benchmark metrics |
| `GET` | `/api/v1/samples` | Serve curated verified historical test rows from `data/processed/X_test.csv` |
| `POST` | `/api/v1/predict?model_version=v1\|v2` | Score a single 30-feature transaction (`Time`, `V1`–`V28`, `Amount`) |
| `POST` | `/api/v1/predict/batch` | Score 1–1,000 ordered transactions cleanly via vectorized inference |
| `POST` | `/api/v1/predict/compare` | Run both V1 and V2 on identical validated inputs and compute agreement/delta/latency |
| `GET` | `/api/v1/history` | Paginated query over SQLite audit logs with model, risk, and date-range filters |
| `GET` | `/api/v1/monitoring/summary` | Aggregate prediction totals, latency percentiles, risk tiers, and model counts |
| `GET` | `/api/v1/monitoring/drift` | PSI drift status (`baseline_not_configured`, `insufficient_data`, `available`) |

---

## Frontend Workflows

- **Overview (`/`):** Live KPI cards, classification/risk/model usage breakdowns, recent audit activity, registered model cards, and quick navigation.
- **Single Check (`/predict`):** Mode A (verified anonymized historical samples) and Mode B (grouped 30-feature manual testing + single-row CSV import) with probability, threshold, and risk-tier explanations.
- **Model Comparison (`/compare`):** Evaluate the exact same transaction across V1 & V2 via verified sample, CSV row upload, or manual entry.
- **Bulk Analysis (`/batch`):** 9-step guided CSV scoring workflow with strict validation and downloadable prediction results.
- **Transaction History (`/history`):** Search, filter, inspect full stored audit fields, and export CSVs.
- **Fraud Analytics (`/analytics`):** Live Recharts visualizations distinguishing live API telemetry from offline Phase 8.5 benchmarks.
- **System Monitoring (`/monitoring`):** Health, V1/V2 readiness, latency, and honest PSI drift availability states.
- **Help & Guide (`/help`):** Accessible explanations of model outputs, thresholds, anonymized PCA features, and prototype limitations.

---

## Testing & Verification

```bash
# Backend regression & API integration suite
pytest -v

# Frontend lint & production bundle
cd frontend
npm run lint
npm run build
```

Verified status:
- **Backend tests (`pytest -v`):** `104 passed, 0 failed` (`tests/test_api.py`, `tests/test_inference.py`, `tests/test_model_registry.py`)
- **Frontend ESLint (`npm run lint`):** `0 errors, 0 warnings`
- **Frontend Vite build (`npm run build`):** Built cleanly (`dist/`)

---

## Documentation Index

- **Frontend UX Audit & Redesign Report:** [FRONTEND_UX_AUDIT.md](FRONTEND_UX_AUDIT.md) · [FRONTEND_REDESIGN_REPORT.md](FRONTEND_REDESIGN_REPORT.md)
- **Model Registry & Selection:** [artifacts/models/model_registry.json](artifacts/models/model_registry.json) · [reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md](reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md)
- **Architecture & Deployment:** [PHASE_9_ARCHITECTURE_AUDIT.md](PHASE_9_ARCHITECTURE_AUDIT.md) · [DOCKER_SETUP_GUIDE.md](DOCKER_SETUP_GUIDE.md)
- **Complete Project Summary:** [FINAL_PROJECT_COMPLETION_REPORT.md](FINAL_PROJECT_COMPLETION_REPORT.md)
