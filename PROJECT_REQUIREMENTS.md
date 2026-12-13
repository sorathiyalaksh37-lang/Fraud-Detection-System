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

## 7. Final Selected Model & Benchmark Results (Phase 6)
- **Selected Model:** `Tuned XGBoost` (`artifacts/models/final_fraud_model.pkl`) using 30 original features (`Time`, `V1`–`V28`, `Amount`, unscaled).
- **Locked Threshold:** `0.15` (`artifacts/final_model_config.json`), selected on validation data to minimize hypothetical business cost (`COST_FP=$50`, `COST_FN=$2,500`, `Precision >= 0.70`).
- **Validation Performance (`45,396` rows, `76` fraud, `@ 0.15`):** Precision `0.8375`, Recall `0.8816`, F1 `0.8590`, ROC-AUC `0.9759`, PR-AUC `0.8801`, `FP = 13`, `FN = 9`.
- **Untouched Test Performance (`56,746` rows, `95` fraud, `@ 0.15`):** Precision `0.8280`, Recall `0.8105`, F1 `0.8191`, ROC-AUC `0.9743`, PR-AUC `0.8186`, `FP = 16`, `FN = 18`, Brier Score `0.000428`.

## 8. Limitations & Future Improvements
- **Limitations:** Historical September 2013 European benchmark (~48 hours); anonymized PCA features (`V1`–`V28`); lacks cardholder/merchant velocity features; random stratified evaluation rather than temporal production drift testing; not production-ready without live cost calibration and monitoring.
- **Future Improvements:** Chronological `Time`-based validation, SHAP explainability per alert, tiered step-up authentication (`0.15–0.50`) vs. block (`>= 0.50`), and FastAPI serving with drift monitoring.
