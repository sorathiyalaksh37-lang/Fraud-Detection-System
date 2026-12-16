# Final Model Selection Report – Phase 8.5 Completion

**Verification Notebook:** [08_5_13_final_model_selection.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_13_final_model_selection.ipynb)  
**Model Registry:** [model_registry.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/model_registry.json) | [MODEL_REGISTRY.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/MODEL_REGISTRY.md)  
**Comprehensive Comparison:** [FINAL_MODEL_COMPARISON_REPORT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/FINAL_MODEL_COMPARISON_REPORT.md)  
**Phase Summary:** [PHASE_8_5_COMPLETION_SUMMARY.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/PHASE_8_5_COMPLETION_SUMMARY.md)

---

## 1. Phase 8.5 Evidence Reviewed (Steps 8.5.1–8.5.12)

All 12 prior Phase 8.5 steps were audited and verified intact before finalizing this decision:
1. **8.5.1 Experiment Audit ([experiment_audit_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/experiment_audit_report.md)):** Confirmed zero test leakage in Phases 1–8, identified single-holdout threshold variance (`76` val frauds), unused `20%` of training frauds in V1, and unregularized XGBoost memorization (`Train PR-AUC = 1.0000` vs. `Test = 0.8186`).
2. **8.5.2 Data Splitting ([data_split_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/data_split_report.md)):** Verified `283,726` deduplicated rows (`1,081` exact duplicates removed), `226,980` Development Pool (`378` frauds) with locked 5-fold `StratifiedKFold(random_state=42)` indices, `56,746` Historical Test Benchmark (`95` frauds), and `0` overlap.
3. **8.5.3 Preprocessing Pipeline ([preprocessing_verification_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/preprocessing_verification_report.md)):** Built `src/v2_preprocessing.py` (`FraudFeatureEngineer` + `ColumnTransformer` + `FoldMutualInfoSelector` + `ImbPipeline`), verified exact Phase 3/4 reproduction and zero target/fold leakage.
4. **8.5.4–8.5.6 Baselines, 5-Fold CV & Comparison ([model_comparison_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/model_comparison_report.md)):** Evaluated `4` model families across `original_30` and `engineered_33` (`50` CV fold fits); `engineered_33` improved 5-fold PR-AUC across all 4 families (`LightGBM: 0.8138 -> 0.8424`), and `Fold 3` weakness (`16` stealth frauds) was diagnosed.
5. **8.5.7 Hyperparameter Optimization ([optimization_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/optimization_report.md)):** Optuna (`15` XGB, `15` LGBM, `5` RF trials) + `5×3` Nested CV selected LightGBM Trial #11 (`5-Fold CV = 0.8553 ± 0.0364`, `Nested CV = 0.8501 ± 0.0337`).
6. **8.5.8 Threshold Optimization ([threshold_selection_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/threshold_selection_report.md)):** Evaluated `[0.05..0.75]` on unbiased `5×3` Nested OOF probabilities (`378` frauds), selecting candidate threshold **`0.50`** (`Precision >= 0.70`, lowest eligible assumed cost `\$151,000` tied with `0.30` with `41.7%` fewer FPs).
7. **8.5.9 Final V2 Training ([final_training_report.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/final_training_report.md)):** Fitted LightGBM Trial #11 on all `226,980` dev rows in `3.11s` (`350` trees, `21,334` nodes), verified deterministic reload and SHA-256 checksums.
8. **8.5.10–8.5.12 Controlled Benchmark, Error Analysis & Synthesis ([FINAL_MODEL_COMPARISON_REPORT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/FINAL_MODEL_COMPARISON_REPORT.md)):** Evaluated V1 vs. V2 on the previously inspected `56,746`-row historical test benchmark with `2,000` paired bootstrap replicates, error/segment breakdowns, stress tests, and SHAP comparisons.

---

## 2. Final Version 1 Assessment (`Tuned XGBoost`)

- **Configuration & Artifacts:** [final_fraud_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/final_fraud_model.pkl) (`257247ea7f77f36b...`), [final_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/final_model_config.json), `original_30` features, locked threshold **`0.15`**, trained on `181,584` `Inner_Train` rows (`302` frauds).
- **Historical Test Benchmark (`56,746` rows, `95` frauds — previously inspected):**
  - `PR-AUC`: **`0.8186`** | `ROC-AUC`: **`0.9743`**
  - `Precision`: **`0.8280`** | `Recall`: **`0.8105`** | `F1`: **`0.8191`**
  - Confusion Counts: **`TP = 77`**, **`FP = 16`**, `TN = 56,635`, **`FN = 18`**
  - Hypothetical Assumed Cost (`$50 FP / $2,500 FN`): **`\$45,800`**
- **Assessment:** Version 1 remains a strong **fraud-capture-oriented baseline** because its `0.15` operating threshold catches `3` additional micro-amount frauds (`$2.22–$3.79`) that V2 `@ 0.50` misses, yielding the lowest assumed operational cost under the `50:1` FN-to-FP penalty assumption while keeping false alarms low (`16` out of `56,651` genuine transactions = `0.028%` FPR).

---

## 3. Final Version 2 Assessment (`Tuned LightGBM`, Optuna Trial #11)

- **Configuration & Artifacts:** [final_lightgbm_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/final_lightgbm_model.pkl) (`60cf9516ac8374a8...`), [lightgbm_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/lightgbm_model_config.json), `engineered_33` features inside `sklearn.pipeline.Pipeline`, candidate threshold **`0.50`**, trained on all `226,980` Development Pool rows (`378` frauds).
- **Validation & Historical Test Performance:**
  - `5-Fold CV PR-AUC`: **`0.8553 ± 0.0364`** (`OOF = 0.8538`)
  - **Unbiased `5×3` Nested CV PR-AUC:** **`0.8501 ± 0.0337`** (`Nested OOF = 0.8471`)
  - Historical Test `PR-AUC`: **`0.8252`** | `ROC-AUC`: **`0.9764`**
  - Historical Test `Precision`: **`0.9367`** | `Recall`: **`0.7789`** | `F1`: **`0.8506`**
  - Confusion Counts: **`TP = 74`**, **`FP = 5`**, `TN = 56,646`, **`FN = 21`**
  - Hypothetical Assumed Cost (`$50 FP / $2,500 FN`): **`\$52,750`**
- **Assessment:** Version 2 is a strong **false-alarm-reduction and ranking candidate**. It improves overall ranking (`PR-AUC 0.8252 vs. 0.8186`), achieves decisively higher historical test Precision (`0.9367 vs. 0.8280`, paired bootstrap `95% CI [+4.00 pp, +17.88 pp]`), eliminates `68.8%` of false alarms (`16 -> 5`), achieves higher `F1` (`0.8506 vs. 0.8191`), shows lower sensitivity to `0.50σ` PCA noise (`2/500` vs. `6/500` flips), and uses a fully leakage-safe `Pipeline` fitted on `100%` of the development pool.

---

## 4. Final Selection Decision: Dual-Model Retention Strategy

Because neither model statistically dominates across all metrics on the `95`-fraud historical test benchmark—and because operational regimes value recall vs. false-alarm friction differently—**Phase 8.5 adopts a dual-model retention policy rather than declaring a universal winner**:
1. **Keep Version 1 (`Tuned XGBoost`, `@ 0.15`)** as the **Primary Reference & Fraud-Capture-Oriented Baseline** (at its original canonical paths `artifacts/models/final_fraud_model.pkl` and `artifacts/final_model_config.json` so zero existing dependencies break).
2. **Keep Version 2 (`Tuned LightGBM` Trial #11, `@ 0.50`)** as the **Alternative High-Precision / False-Alarm-Reduction Candidate** (under `artifacts/models/version_2/`).
3. **Preserve Both Models Untouched:** Neither model is deleted, overwritten, or declared production-ready.

---

## 5. Mandatory Pre-Production Validation Requirements

The current September 2013 48-hour anonymized European dataset cannot establish live banking readiness because it spans only two days, contains anonymized PCA components (`V1–V28`) rather than raw behavioral entities, and lacks temporal drift testing and verified institutional costs. Before any production consideration, the project requires all 12 gates documented in [NEXT_PHASE_ROADMAP.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/NEXT_PHASE_ROADMAP.md):
1. Chronological train/validation/test splitting.
2. Multiple months of future transaction data.
3. Population Stability Index (PSI) and feature drift monitoring.
4. Ongoing Precision and Recall tracking against delayed fraud labels.
5. False-positive alert-rate and false-negative loss monitoring.
6. Probability calibration checks (ECE / Brier / reliability curves) over time.
7. Institution-approved FP review and FN chargeback cost parameters.
8. Transaction velocity features (e.g., 1h/24h rolling counts and spend ratios).
9. Customer/card historical spending baselines.
10. Merchant (MCC), channel, and device/IP context features.
11. Formal model retraining, shadow deployment, and rollback policy.
12. Human investigation, step-up verification (OTP), and escalation workflow.
