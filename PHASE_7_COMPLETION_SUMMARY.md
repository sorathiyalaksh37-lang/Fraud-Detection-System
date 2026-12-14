# Phase 7 Completion Summary – Explainable AI (SHAP)

**Status:** ✅ Complete (`12/12` code cells executed, `0` errors, all quality-control assertions passed)  
**Notebook:** [notebooks/07_model_explainability.ipynb](notebooks/07_model_explainability.ipynb)  
**Report:** [reports/shap_explainability/shap_explainability_report.md](reports/shap_explainability/shap_explainability_report.md)

---

## What Was Completed

1. **SHAP Fundamentals & Preparation (Steps 7.1–7.4):**
   - Verified `artifacts/models/final_fraud_model.pkl` (`Tuned XGBoost`), `artifacts/final_model_config.json` (`locked_threshold = 0.15`), `artifacts/model_metadata.json`, and `data/processed/X_train.csv` / `y_train.csv`.
   - Reconstructed the exact Phase 5/6 `45,396`-row validation split (`76` Fraud, `45,320` Genuine) using the 30 unscaled original features (`0` missing values, `0` duplicates) and verified identical Phase 6 metrics (`PR-AUC = 0.880056`, `TP=67, FP=13, FN=9, TN=45,307`).
2. **Interventional Probability-Space Explainer (Steps 7.5–7.6):**
   - Configured `shap.TreeExplainer` with `100` sampled genuine training rows (`random_state=42`), `feature_perturbation="interventional"`, and `model_output="probability"` (`Base Value = 0.000123`).
   - Computed SHAP values across all `45,396` validation rows (`shape = (45396, 30)`).
3. **Global Feature Importance & Visualizations (Steps 7.7–7.8):**
   - Top 5 drivers (`60.51%` of total mean `|SHAP|`): `V14` (`20.04%`), `V4` (`12.89%`), `V12` (`12.03%`), `V10` (`8.57%`), and `V11` (`6.97%`); `Amount` ranked #15 (`1.57%`) and `Time` #21 (`0.91%`).
   - Saved `global_importance.png`, `beeswarm_summary.png`, and top-5 `dependence_plots.png`.
4. **Local Explanations & Case Investigation (Steps 7.9–7.10):**
   - Generated local SHAP waterfall plots and top-5 positive/negative contributor tables for `TP` (`Idx 112374`, `p=0.999988`), `TN` (`Idx 13512`, `p=0.000016`), `FP` (`Idx 5744`, `p=0.997283`), and `FN` (`Idx 7704`, `p=0.000009`).
   - Investigated all `67` TPs, `13` FPs, `9` FNs, and `45,307` TNs; confirmed FPs mirror mild `V14`/`V12`/`V4`/`V10`/`V11` fraud patterns (`median prob = 0.3505`), while all 9 FNs sit in `Low Risk` (`max prob = 0.004558`) without those PCA signatures.
5. **SHAP Quality Control Validation (Step 7.11):**
   - Probability reconstruction max error across `45,396` rows: `3.079e-07`
   - Separate raw-margin reconstruction max error (`100` rows): `7.908e-06`
   - Repeatability difference (`20` rows): `0.000e+00`

---

## Saved Deliverables (`reports/shap_explainability/`)
- **CSVs:** `shap_global_importance.csv`, `shap_values_validation.csv` (`45,396 × 37`), `shap_local_explanations.csv`, `fraud_case_investigation.csv`
- **Markdown Report:** `shap_explainability_report.md`
- **Plots (`plots/`):** `global_importance.png`, `beeswarm_summary.png`, `dependence_plots.png`, `true_positive_waterfall.png`, `true_negative_waterfall.png`, `false_positive_waterfall.png`, `false_negative_waterfall.png`
