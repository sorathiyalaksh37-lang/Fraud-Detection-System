# Frontend Redesign Report – FraudGuard
## Intelligent Financial Fraud Detection System

**Date:** 2026-12-18  
**Branch:** `frontend-redesign-phase-2`  
**Status:** Complete & Verified (Backend APIs + Frontend Build + Automated Tests)

---

## 1. Initial UX Problems Identified

During the pre-redesign audit (documented in `FRONTEND_UX_AUDIT.md`) and pull inspection of Phase 2:
1. **Unintuitive Raw Feature Entry:** `SinglePrediction.jsx` immediately exposed 30 raw inputs (`Time`, `V1`–`V28`, `Amount`) without clear user guidance on why PCA features are anonymized or an accessible non-expert testing flow.
2. **Broken & Incomplete Model Comparison:** Initially `ModelComparison.jsx` sent PaySim schema fields (`amount`, `oldbalanceOrg`, `type`, `step`, etc.) incompatible with the 30-feature credit-card schema. Even after Phase 2 pull fixes, it still bypassed `POST /api/v1/predict/compare` (calling `/predict` twice instead) and lacked single-row CSV upload and threshold-difference metrics.
3. **Fabricated Sample Data:** Four entries in `frontend/src/data/sampleTransactions.js` (`sample_002`, `sample_004`, `sample_005`, `sample_006`) contained synthetic zero/constant/linear PCA values rather than verified historical test dataset rows.
4. **Misleading Placeholder Monitoring & Incomplete Pages:** `BatchPrediction.jsx`, `TransactionHistory.jsx`, `Analytics.jsx`, and `Monitoring.jsx` were un-redesigned; `Monitoring.jsx` lacked clear drift states (`Baseline not configured`, `Insufficient monitoring data`, `Actual drift measurement available`, `Monitoring unavailable`) and showed placeholder/hardcoded rate expectations; `ErrorMessage.jsx` was passed `message={error}` instead of `error={error}` in History & Monitoring; `Badge.jsx` lacked matching variants (`red`/`green`/`yellow` vs `danger`/`success`/`warning`); left-over duplicate files (`SinglePrediction_OLD.jsx`, `ModelComparison_OLD.jsx`) remained in `frontend/src/pages/`.

---

## 2. Pages & Components Redesigned

- **Unified FraudGuard Design System & Shell:**
  - Rebranded `Sidebar.jsx`, `Topbar.jsx`, and `Layout.jsx` to **FraudGuard — Intelligent Financial Fraud Detection System** with dark navy sidebar (`bg-navy-900`), crisp white/light-grey content cards, orange primary accents (`primary-600`), red/green classification alerts, subtitle context, Help quick-link, and live backend health status indicator.
  - Added reusable `Tooltip.jsx`, fixed `Badge.jsx` variant/color mapping, and updated `ErrorMessage.jsx` to support both `error` and `message` props.
- **Overview (`Overview.jsx`):**
  - Added welcome header (*"Analyze transactions, identify potential fraud and compare machine learning model predictions."*), 4 KPI cards, Analytics breakdowns (Fraud vs Genuine, Risk-Tier Distribution, Model Usage, Recent Prediction Activity table), Registered V1/V2 model cards (`0.15` vs `0.50` thresholds), and all 4 Quick Action cards (`Check a transaction`, `Upload transactions`, `Compare models`, `View transaction history`). Guarded percentage bars against `0 / 0` division.
- **Single Prediction (`SinglePrediction.jsx`)**
- **Model Comparison (`ModelComparison.jsx`)**
- **Bulk Transaction Analysis (`BatchPrediction.jsx`)**
- **Transaction History (`TransactionHistory.jsx`)**
- **Fraud Analytics (`Analytics.jsx`)**
- **System Monitoring (`Monitoring.jsx`)**
- **Help & Guide (`Help.jsx`)**

---

## 3. Input Schema & Backend Contract Corrections

- **Strictly Preserved 30-Feature Contract:** All single, comparison, and batch inputs strictly enforce `Time` (`>= 0`), `V1`–`V28` (finite floats), and `Amount` (`>= 0`), matching Pydantic `TransactionInput` (`extra='forbid'`). Zero fabricated PCA formulas exist anywhere.
- **Verified Historical Samples Endpoint (`GET /api/v1/samples`, `backend/app/api/samples.py`):** Serves 6 real historical test rows (`TEST_ROW_0002`, `TEST_ROW_0011`, `TEST_ROW_0061`, `TEST_ROW_3098`, `TEST_ROW_0845`, `TEST_ROW_1339`) directly from `data/processed/X_test.csv` + `y_test.csv`. If missing, returns `available: false` with an explicit configuration notice instead of fabricating samples.
- **Compare Endpoint Integration (`POST /api/v1/predict/compare`):** `ModelComparison.jsx` now submits directly to `/api/v1/predict/compare`. `compare_models()` in `backend/app/ml/inference.py` records real `perf_counter()` execution latency for both `v1` and `v2`.
- **Audit History & Honest Drift Telemetry:** Added optional stored fields (`model_sha256_prefix`, `threshold_used`) to `PredictionHistoryItem` (`backend/app/api/history.py` & `schemas/prediction.py`) and explicit drift states (`drift_state`, `baseline_configured`, `minimum_samples_required`, `status_message`) in `backend/app/services/monitoring.py` & `backend/app/api/monitoring.py`.

---

## 4. Single Prediction Improvements

- **Mode A (Try a Sample Transaction):** Dynamically loads verified anonymized historical samples from `GET /api/v1/samples`, explains that each sample is a historical anonymized record from `data/processed/X_test.csv`, shows non-sensitive details (`id`, `row_index`, `Time`, `Amount`), allows V1/V2 selection, and handles missing sample datasets gracefully without synthetic fallbacks.
- **Mode B (Advanced Model Testing):** Organizes inputs into **1. Transaction Context (`Time`, `Amount`)** and **2. Anonymized PCA Components (`V1`–`V28`)**, adds hover/focus tooltips, single-row CSV import, numeric/finite/`>= 0` validation, and sample pre-fill.
- **Plain-English Result Display:** Explains the continuous probability in plain language and distinguishes **Fraud Probability**, **Model Classification Threshold** (`0.15` vs `0.50`), and **Application Risk Tier** (`Low <15%`, `Medium 15–75%`, `High >=75%`).

---

## 5. Model Comparison Improvements

- Replaced parallel single calls with direct `POST /api/v1/predict/compare` integration.
- Supports all three input paths on the same 30-feature contract: **Verified Sample Picker**, **Single-Row CSV Upload**, and **Advanced Manual Input**.
- Renders side-by-side **Model V1 (XGBoost)** and **Model V2 (LightGBM)** cards with probability, classification, threshold (`0.15` vs `0.50`), risk tier, and measured latency, plus **Comparison Summary** covering classification agreement, risk-tier agreement, probability difference, threshold difference (`35 pts`), latency comparison, and neutral disagreement interpretation without declaring superiority from single cases.

---

## 6. Batch Prediction Improvements

- Titled **"Bulk Transaction Analysis"** with a clear 9-step guided progress bar:
  1. Download CSV Template (populated strictly from verified samples when configured, or header-only)
  2. Understand Required Columns (`Time`, `V1`–`V28`, `Amount`)
  3. Upload CSV File
  4. Preview Records (first 5 rows displayed prior to submission)
  5. Validate Data (numeric, finite, no NaN/Inf, `Time >= 0`, `Amount >= 0`, max 1,000 rows, preserves row order, never silently skips bad rows)
  6. Select Model Version (`v1` / `v2`)
  7. Run Fraud Detection
  8. Review Results (Total, Fraud, Genuine, **Low Risk**, **Medium Risk**, **High Risk**, plus ordered row table)
  9. Download CSV Results

---

## 7. Analytics & Monitoring Improvements

- **Analytics (`Analytics.jsx`):** Connects all 5 Recharts visualizations (Fraud vs Genuine, Risk Distribution, Model Usage with fixed V1/V2 color mapping, Probability Distribution histogram, and Prediction Activity Over Time) exclusively to live `/api/v1/monitoring/summary` & `/api/v1/history` responses, handles empty datasets cleanly, and explicitly distinguishes live API logs from Phase 8.5 offline test evaluation metrics.
- **Monitoring (`Monitoring.jsx`):** Displays live backend liveness/readiness, V1/V2 load status, SQLite connectivity, latency/fraud-rate KPIs, and an honest **Feature Drift Monitoring** panel explicitly handling all 4 states:
  - **Baseline Not Configured**
  - **Insufficient Monitoring Data** (`< 30` window samples)
  - **Actual Drift Measurement Available**
  - **Monitoring Unavailable**
  Zero placeholder PSI numbers are shown.
- **Help (`Help.jsx`):** Dedicated accordion guide covering fraud scoring, V1 vs V2 differences, probability vs threshold vs risk tier, why PCA `V1`–`V28` are anonymized, and dataset/prototype limitations.

---

## 8. Responsive Design Results

- Built with responsive Tailwind mobile-first layouts across sidebar drawer (`lg:hidden` slide-over + backdrop), grid breakpoints (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), `overflow-x-hidden` shell, and `overflow-x-auto` data tables (`BatchPrediction`, `TransactionHistory`, `Overview`).
- **Verification Limitation:** Live Chrome interactive viewport testing via Chrome DevTools MCP (`chrome://inspect/#remote-debugging`) could not execute in this environment because Chrome remote debugging (`DevToolsActivePort`) was inactive and `playwright` is not installed. Responsive behavior was verified at code/CSS level and production bundle compilation.

---

## 9. Files Modified, Created & Deleted

- **Created:**
  - `backend/app/api/samples.py`
  - `frontend/src/components/common/Tooltip.jsx`
  - `pytest.ini`
  - `FRONTEND_REDESIGN_REPORT.md`
- **Modified:**
  - `FRONTEND_UX_AUDIT.md`
  - `backend/app/main.py`, `backend/app/ml/model_registry.py`, `backend/app/ml/inference.py`, `backend/app/api/health.py`, `backend/app/api/predict.py`, `backend/app/api/history.py`, `backend/app/api/monitoring.py`, `backend/app/services/monitoring.py`, `backend/app/schemas/prediction.py`, `backend/requirements.txt`
  - `tests/test_api.py`
  - `frontend/src/App.jsx`, `frontend/src/services/fraudApi.js`, `frontend/src/data/sampleTransactions.js`
  - `frontend/src/components/common/Badge.jsx`, `Card.jsx`, `ErrorMessage.jsx`, `LoadingSpinner.jsx`, `frontend/src/components/dashboard/KPICard.jsx`
  - `frontend/src/components/layout/Layout.jsx`, `Sidebar.jsx`, `Topbar.jsx`
  - `frontend/src/pages/Overview.jsx`, `SinglePrediction.jsx`, `ModelComparison.jsx`, `BatchPrediction.jsx`, `TransactionHistory.jsx`, `Analytics.jsx`, `Monitoring.jsx`, `Help.jsx`
- **Deleted (Obsolete Duplicate Backups):**
  - `frontend/src/pages/SinglePrediction_OLD.jsx`
  - `frontend/src/pages/ModelComparison_OLD.jsx`

---

## 10. Test Results

- **Backend Regression Suite (`pytest -v`):** **`104 passed, 0 failed`** (`2.40s`) across `tests/test_api.py` (including new `TestSamplesEndpoint::test_get_verified_samples`), `tests/test_inference.py`, and `tests/test_model_registry.py`.
- **Frontend CSV Validation Unit Checks (`node` ESM check on `parseTransactionsCSV`):** **`6/6 passed`** (verified valid 30-feature parsing and strict rejection of `NaN`, `Infinity`, negative `Amount`, negative `Time`, and missing columns).
- **Frontend ESLint (`npm run lint`):** **`0 errors, 0 warnings`** (exited `0`).
- **Live HTTP Endpoint Verification (FastAPI on `:8000` + Vite on `:5173`):**
  - `GET /health` -> `200 OK` (`status: "healthy"`)
  - `GET /ready` -> `200 OK` (`models_loaded: {"v1": "loaded", "v2": "loaded"}`, `database_status: "connected"`)
  - `GET /api/v1/samples` -> `available: true`, `6` verified rows returned (`TEST_ROW_0002`, `TEST_ROW_0011`, `TEST_ROW_0061`, `TEST_ROW_3098`, `TEST_ROW_0845`, `TEST_ROW_1339`)
  - `POST /api/v1/predict` on fraud sample `TEST_ROW_0845`: `v1 = fraud (0.999160, high)`, `v2 = fraud (0.999649, high)`
  - `POST /api/v1/predict/compare` on borderline sample `TEST_ROW_3098`: `models_agree: false` (`v1 = fraud`, `v2 = genuine`, `probability_difference: 0.089861`)
  - `GET /api/v1/monitoring/drift?window_hours=24` -> `drift_state: "baseline_not_configured"`, `drift_metrics: []` (zero fake PSI values)
- **Protected Model Integrity (SHA-256 unchanged across all 5 artifacts):**
  - `artifacts/models/final_fraud_model.pkl`: `257247ea7f77f36b4dc5f6ba0b475786b14344d8e50ab02fa671326762ae60e0`
  - `artifacts/final_model_config.json`: `5bcd9f36ddd1112ef7f3d4298670c308a20ce69f154516590d967f39af8eebfe`
  - `artifacts/models/version_2/final_lightgbm_model.pkl`: `60cf9516ac8374a854d324cf5480cd3934a49929b88600ae59a79032861ce877`
  - `artifacts/models/version_2/lightgbm_model_config.json`: `9c33ae47b00af396e3ceb48890900c2fc0cbaca21ec2833cbad151d28eb402e6`
  - `artifacts/models/model_registry.json`: `31176716e84c4783cf47746c8b9b7ba198f4673beb9624e7d64388a4a0e0a294`

---

## 11. Build Results

- **Production Bundle (`cd frontend && npm run build`):**
  - `vite v5.4.21` transformed `2,036` modules in `1.30s` with exit code `0`.
  - Generated `dist/index.html` (`0.47 kB`), `dist/assets/index-eN8pVQ23.css` (`32.37 kB`), and `dist/assets/index-Dd2uh1Ou.js` (`777.73 kB`).

---

## 12. Remaining Limitations

1. **Prototype Banking Scope:** Models are trained on historical 2013 anonymized PCA transactions without customer velocity, merchant metadata, device telemetry, or multi-month chronological validation, and are not approved for autonomous production banking deployment.
2. **Feature Drift Baseline:** `/api/v1/monitoring/drift` intentionally displays `Baseline Not Configured` until a verified reference bin/proportion artifact is supplied.
3. **Interactive Headless Browser Audit:** Chrome DevTools MCP could not attach (`DevToolsActivePort` missing), so visual rendering at exact pixel widths (`1280px` / `768px` / `390px`) should be visually spot-checked once Chrome or Playwright is opened.
