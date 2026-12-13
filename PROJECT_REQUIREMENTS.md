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
