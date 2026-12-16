# Project Requirements & Phase 1 Definition

## 1. Business Objective
Build a machine learning system that predicts whether a credit card transaction is **Genuine (`0`)** or **Fraud (`1`)**, balancing:
- **False Negatives (FN):** Missed fraud leading to direct financial loss and reduced customer trust.
- **False Positives (FP):** Legitimate transactions flagged as fraud leading to customer friction and unnecessary review costs.

## 2. ML Problem Framing
- **Problem Type:** Binary Classification
- **Target Variable:** `Class` (`0` = Genuine, `1` = Fraud)
- **Dataset:** Credit Card Fraud Detection (`data/raw/creditcard.csv`)
  - Total transactions: `284,807`
  - Genuine (`0`): `284,315`
  - Fraud (`1`): `492` (~`0.173%` positive class)
  - Input features (`30`): `Time`, `V1`–`V28`, `Amount`

## 3. Input / Output Contract
- **Input:** Transaction features (`Time`, `V1`–`V28`, `Amount`)
- **Output:** Binary prediction (`FRAUD` / `GENUINE`), fraud probability score, and risk level

## 4. Scope
- **In Scope:** Historical fraud detection, binary classification, anomaly/imbalance handling, probability prediction, explainable predictions, monitoring dashboard.
- **Out of Scope:** Live bank integration, real-time banking infrastructure, KYC/identity verification, payment gateway integration, automated financial actions, production banking deployment.

## 5. Success Criteria
- **Recall:** Catch as many fraud cases as practical
- **Precision:** Minimize false alerts
- **PR-AUC:** Primary ranking metric for extreme class imbalance
- **F1-score:** Precision–recall balance
- **Inference Time & Explainability:** Fast scoring with interpretable feature contributions

## 6. Core Dependencies
- `pandas`
- `numpy`
- `matplotlib`
- `seaborn`
- `jupyter`
- `scikit-learn`
- `joblib`
- `xgboost`
- `imbalanced-learn`
- `lightgbm`
- `optuna`
- `shap`

## 7. Final Selected Model & Benchmark Results (Phase 6)
- **Selected Model:** `Tuned XGBoost` (`artifacts/models/final_fraud_model.pkl`) using 30 original features (`Time`, `V1`–`V28`, `Amount`, unscaled).
- **Locked Threshold:** `0.15` (`artifacts/final_model_config.json`), selected on validation data to minimize hypothetical business cost (`COST_FP=$50`, `COST_FN=$2,500`, `Precision >= 0.70`).
- **Validation Performance (`45,396` rows, `76` fraud, `@ 0.15`):** Precision `0.8375`, Recall `0.8816`, F1 `0.8590`, ROC-AUC `0.9759`, PR-AUC `0.8801`, `FP = 13`, `FN = 9`.
- **Untouched Test Performance (`56,746` rows, `95` fraud, `@ 0.15`):** Precision `0.8280`, Recall `0.8105`, F1 `0.8191`, ROC-AUC `0.9743`, PR-AUC `0.8186`, `FP = 16`, `FN = 18`, Brier Score `0.000428`.

## 8. Explainable AI Findings (Phase 7)
- **Explainer:** Interventional probability-space `shap.TreeExplainer` (`100` genuine training background rows, `Base Value = 0.000123`) across all `45,396` validation rows (`max reconstruction error = 3.079e-07`).
- **Top 5 Global Drivers (`60.51%` of mean `|SHAP|`):** `V14` (`20.04%`), `V4` (`12.89%`), `V12` (`12.03%`), `V10` (`8.57%`), and `V11` (`6.97%`).
- **Case Investigation:** Caught frauds (`TP`) and false positives (`FP`) share the `V14`/`V12`/`V4`/`V10`/`V11` signature at high vs. moderate magnitudes, whereas the `9` missed validation frauds (`FN`) scored `<= 0.0046` without those PCA shifts.

## 9. Robustness & Readiness Assessment (Phase 8)
- **Generalization (`@ 0.15`):** Train PR-AUC `1.0000` -> Validation `0.8801` -> Test `0.8186` (mild-to-moderate overfitting on `302` training positives; Precision stable `0.89 -> 0.84 -> 0.83`).
- **5-Fold Stratified CV (`226,980` training pool):** PR-AUC `0.8497 ± 0.0342`, ROC-AUC `0.9821 ± 0.0065`, Recall `0.8439 ± 0.0430`, F1 `0.8176 ± 0.0412`.
- **Input Validation & Calibration:** `8/8` input & behavior tests passed (`src/input_validator.py`); Validation `ECE = 0.000113`, `Brier = 0.000309`; Test `ECE = 0.000249`, `Brier = 0.000428`.
- **Readiness Verdict:** Ready for FastAPI/portfolio prototype integration (`6` Pass, `3` Needs Improvement); not production-ready for unsupervised live banking without velocity features and drift monitoring.

## 10. Phase 8.5 – Version 2 Leakage-Safe Pipeline & Controlled Benchmark
- **Reusable Pipeline (`src/v2_preprocessing.py`):** Encapsulates deterministic `engineered_33` feature engineering (`Amount_log`, `Time_day_sin`, `Time_day_cos`), `ColumnTransformer`, fold-safe `FoldMutualInfoSelector`, and `ImbPipeline` (`SMOTE`) strictly inside training folds.
- **Model Development & Optimization:** 5-fold Stratified CV (`226,980` rows, `378` frauds) + Optuna + `5×3` Nested CV selected **Version 2 Tuned LightGBM (Trial #11, `engineered_33`)** with **5-fold CV PR-AUC `0.8553 ± 0.0364`** and **unbiased Nested CV PR-AUC `0.8501 ± 0.0337`** (`Nested OOF PR-AUC = 0.8471`). Candidate threshold `0.50` was chosen on Nested OOF (`Precision >= 0.70`, lowest assumed cost `$151,000` tied with `0.30` with `41.7%` fewer FPs).
- **Controlled Historical Test Comparison (`56,746` rows, `95` frauds — previously inspected in Phases 6 & 8):**
  - **V1 XGBoost (`30` features, `@ 0.15` locked):** `PR-AUC = 0.8186`, `ROC-AUC = 0.9743`, `Precision = 0.8280`, `Recall = 0.8105`, `F1 = 0.8191`, `TP=77, FP=16, FN=18`, assumed cost `$45,800`.
  - **V2 LightGBM (`33` features, `@ 0.50` candidate):** `PR-AUC = 0.8252`, `ROC-AUC = 0.9764`, `Precision = 0.9367`, `Recall = 0.7789`, `F1 = 0.8506`, `TP=74, FP=5, FN=21`, assumed cost `$52,750`.
  - **Paired Bootstrap (`n=2,000`, `seed=42`):** Only Precision (`+10.85 pp`, 95% CI `[+4.00 pp, +17.88 pp]`) excludes zero; `Δ PR-AUC` (`+0.0069 [-0.0081, +0.0238]`), `Δ F1`, and `Δ Cost` span zero due to the `95`-fraud sample size.
- **Step 8.5.13 Final Selection & Registry (`artifacts/models/model_registry.json`):** Adopted dual-model retention—keeping Version 1 XGBoost (`@ 0.15`) as the Primary Reference & Fraud-Capture-Oriented Baseline and Version 2 LightGBM (`@ 0.50`) as the Alternative High-Precision Candidate; neither model is production-ready without the 12 pre-production validation gates in `reports/phase_8_5/NEXT_PHASE_ROADMAP.md` (see `reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md` and `PHASE_8_5_COMPLETION_SUMMARY.md`).

## 11. Limitations & Future Improvements
- **Limitations:** Historical September 2013 European benchmark (~48 hours); anonymized PCA features (`V1`–`V28`); lacks cardholder/merchant velocity features; random stratified evaluation rather than temporal production drift testing; not production-ready without live cost calibration and monitoring.
- **Future Improvements:** Chronological `Time`-based validation, FastAPI real-time scoring + per-request SHAP explanations, and drift/alert-rate monitoring.
