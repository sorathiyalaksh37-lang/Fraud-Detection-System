# Phase 8.5 Completion Summary – Leakage-Safe V2 Pipeline & Controlled Benchmark

**Status:** Complete (Steps 8.5.1–8.5.13 executed, audited, and SHA-256 verified)  
**Final Selection Report:** [reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md](reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md)  
**Comprehensive Comparison:** [reports/phase_8_5/FINAL_MODEL_COMPARISON_REPORT.md](reports/phase_8_5/FINAL_MODEL_COMPARISON_REPORT.md)  
**Model Registry:** [artifacts/models/model_registry.json](artifacts/models/model_registry.json) | [reports/phase_8_5/MODEL_REGISTRY.md](reports/phase_8_5/MODEL_REGISTRY.md)  
**Next Engineering Roadmap:** [reports/phase_8_5/NEXT_PHASE_ROADMAP.md](reports/phase_8_5/NEXT_PHASE_ROADMAP.md)

---

## 1. What Phase 8.5 Accomplished (Steps 8.5.1–8.5.13)

1. **8.5.1–8.5.3 (Audit, Splitting & Leakage-Safe Pipeline):** Audited Phases 1–8 (`0` test leakage found; identified single-holdout threshold variance and V1 tree memorization), locked `226,980`-row Development Pool 5-fold CV indices (`artifacts/v2/splits/`), and built [src/v2_preprocessing.py](src/v2_preprocessing.py) encapsulating deterministic feature engineering (`30 -> 33`), `ColumnTransformer`, fold-safe `FoldMutualInfoSelector`, and `ImbPipeline` (`SMOTE`).
2. **8.5.4–8.5.7 (Baselines, 5-Fold CV, Comparison & Optuna + `5×3` Nested CV):** Evaluated `4` model families across `original_30` and `engineered_33` (`50` CV fold fits), diagnosed `Fold 3` stealth frauds (`16` missed by all baselines), and tuned `LightGBM`, `XGBoost`, and `Random Forest` with Optuna + `5×3` Nested CV. LightGBM Trial #11 (`engineered_33`) achieved **`0.8553 ± 0.0364`** 5-fold CV PR-AUC and **`0.8501 ± 0.0337`** unbiased Nested CV PR-AUC (`Nested OOF = 0.8471`).
3. **8.5.8–8.5.9 (Threshold Optimization & Final V2 Training):** Selected candidate threshold **`0.50`** on unbiased `5×3` Nested OOF (`Precision >= 0.70`, lowest assumed cost `\$151,000` with `41.7%` fewer FPs than `0.30`) and trained `Version 2 LightGBM` on the complete `226,980`-row Development Pool (`artifacts/models/version_2/final_lightgbm_model.pkl`).
4. **8.5.10–8.5.13 (Controlled Benchmark, Error/SHAP Analysis, Synthesis & Dual Retention):** Compared V1 XGBoost (`@ 0.15`) vs. V2 LightGBM (`@ 0.50`) on the `56,746`-row historical test benchmark (`95` frauds) with `2,000` paired bootstrap replicates, segment/error breakdowns, stress perturbations, V2 SHAP attributions, and final registry verification.

---

## 2. Final Selection & Integrity Verdict

- **Dual-Model Retention Policy:**
  - **Version 1 (`Tuned XGBoost`, `30` feat, `@ 0.15`)** is retained untouched at [artifacts/models/final_fraud_model.pkl](artifacts/models/final_fraud_model.pkl) as the **Primary Reference & Fraud-Capture-Oriented Baseline** (`Recall = 0.8105`, `77` TP / `16` FP / `18` FN, `PR-AUC = 0.8186`, `\$45,800` assumed cost).
  - **Version 2 (`Tuned LightGBM` Trial #11, `33` feat, `@ 0.50`)** is retained untouched at [artifacts/models/version_2/final_lightgbm_model.pkl](artifacts/models/version_2/final_lightgbm_model.pkl) as the **Alternative High-Precision Candidate** (`PR-AUC = 0.8252`, `Precision = 0.9367`, `Recall = 0.7789`, `F1 = 0.8506`, `74` TP / `5` FP / `21` FN, `\$52,750` assumed cost).
- **Integrity Verified (`08_5_13_final_model_selection.ipynb`):** All `24` required artifacts exist, both models reload identically (`V1 max diff = 2.9e-8` float32 round-trip, `V2 = 1.1e-16`), and all `9` tracked model/config/scaler/test SHA-256 checksums are unchanged.
- **Readiness Gate:** **Neither model is production-ready** for live banking until multi-month chronological out-of-time validation, behavioral velocity/merchant/device features, drift monitoring, and true operational costs are implemented (see [reports/phase_8_5/NEXT_PHASE_ROADMAP.md](reports/phase_8_5/NEXT_PHASE_ROADMAP.md)).
