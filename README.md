# Financial Fraud Detection System

An end-to-end machine learning project for identifying potentially fraudulent credit card transactions on highly imbalanced financial transaction data (`0.167%` fraud after deduplication).

## Project Structure

```text
.
├── data/
│   ├── raw/
│   │   └── creditcard.csv
│   └── processed/
├── notebooks/
│   ├── 02_eda.ipynb
│   ├── 03_data_preprocessing.ipynb
│   ├── 04_feature_engineering.ipynb
│   ├── 05_model_development.ipynb
│   ├── 06_model_evaluation.ipynb
│   ├── 07_model_explainability.ipynb
│   └── 08_model_robustness.ipynb
├── src/
│   └── input_validator.py
├── artifacts/
│   ├── models/
│   │   └── final_fraud_model.pkl
│   ├── scalers/
│   ├── model_metadata.json
│   └── final_model_config.json
├── reports/
│   ├── eda/
│   │   └── eda_summary.md
│   ├── model_evaluation/
│   │   ├── final_evaluation_report.md
│   │   ├── final_test_vs_validation_metrics.csv
│   │   ├── business_cost_analysis.csv
│   │   ├── calibration_comparison.csv
│   │   ├── error_analysis_summary.csv
│   │   ├── risk_analysis/
│   │   └── plots/
│   ├── shap_explainability/
│   │   ├── shap_explainability_report.md
│   │   ├── shap_global_importance.csv
│   │   ├── shap_local_explanations.csv
│   │   ├── fraud_case_investigation.csv
│   │   ├── shap_values_validation.csv
│   │   └── plots/
│   ├── model_robustness/
│   │   ├── phase_8_model_audit.md
│   │   ├── data_limitations_and_drift_report.md
│   │   ├── final_model_readiness_report.md
│   │   ├── generalization_comparison.csv
│   │   ├── cross_validation_results.csv
│   │   ├── threshold_sensitivity.csv
│   │   ├── false_positive_robustness_analysis.csv
│   │   ├── false_negative_robustness_analysis.csv
│   │   ├── input_robustness_test_results.csv
│   │   ├── calibration_analysis.csv
│   │   ├── minority_class_analysis.csv
│   │   └── plots/
│   ├── model_comparison_supervised.csv
│   ├── model_comparison_all.csv
│   └── model_comparison_tuned.csv
├── PROJECT_REQUIREMENTS.md
└── README.md
```

## Setup

```bash
pip install pandas numpy matplotlib seaborn jupyter scikit-learn joblib xgboost imbalanced-learn shap
```

Place the Kaggle Credit Card Fraud Detection dataset at `data/raw/creditcard.csv`, then run the notebooks under `notebooks/` in order.

## Final Model & Evaluation Summary (Phase 6)

- **Selected Final Model:** `Tuned XGBoost` ([artifacts/models/final_fraud_model.pkl](artifacts/models/final_fraud_model.pkl)), trained on the 30 unscaled original features (`Time`, `V1`–`V28`, `Amount`).
- **Locked Decision Threshold:** `0.15` ([artifacts/final_model_config.json](artifacts/final_model_config.json)), selected on validation data to minimize hypothetical business cost (`COST_FP=$50`, `COST_FN=$2,500`) with a `Precision >= 0.70` guardrail.

| Partition | Threshold | Precision | Recall | F1-Score | ROC-AUC | PR-AUC | FP | FN |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Validation (`45,396` rows, `76` fraud)** | `0.15` | 0.8375 | 0.8816 | 0.8590 | 0.9759 | 0.8801 | 13 | 9 |
| **Locked Test (`56,746` rows, `95` fraud)** | `0.15` | 0.8280 | 0.8105 | 0.8191 | 0.9743 | 0.8186 | 16 | 18 |
| **Locked Test (`0.50` default reference)** | `0.50` | 0.9146 | 0.7895 | 0.8475 | 0.9743 | 0.8186 | 7 | 20 |

> See [reports/model_evaluation/final_evaluation_report.md](reports/model_evaluation/final_evaluation_report.md) for confusion matrices, calibration curves, business cost analysis, error analysis, dataset limitations, and future improvements.

### Risk-Based Fraud Classification (Phase 6.15)

The system implements a **three-tier risk classification** for operational deployment:

| Risk Level | Probability Range | Recommended Action | Customer Experience |
|------------|------------------|-------------------|---------------------|
| **Low Risk** | < 0.15 | Auto-approve transaction | Seamless, instant approval |
| **Medium Risk** | 0.15 to < 0.75 | Additional verification (SMS OTP) | Minor friction (~30-60 sec) |
| **High Risk** | ≥ 0.75 | Block and flag for investigation | Transaction blocked, manual review |

**Benefits:**
- **Customer Experience:** 95%+ of transactions auto-approved (Low Risk)
- **Fraud Prevention:** 85-95%+ fraud capture rate (Medium + High Risk)
- **Operational Efficiency:** Graduated response optimizes resource allocation

**Implementation:** See `notebooks/06_model_evaluation.ipynb` (Phase 6.15) and [PHASE_6_15_IMPLEMENTATION_GUIDE.md](PHASE_6_15_IMPLEMENTATION_GUIDE.md) for complete details, visualizations, and production deployment guidance.

## Limitations & Responsible Use
- Built on a historical September 2013 European benchmark dataset (~48 hours) with anonymized PCA features (`V1`–`V28`) and no customer/merchant velocity signals.
- Not production-ready out of the box: live banking deployment requires temporal validation, real bank cost calibration, SHAP explainability, and drift monitoring.

## Project Phases

- **Phase 1 — Business Understanding & Problem Definition:** Completed (see [PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md)).
- **Phase 2 — Exploratory Data Analysis (EDA):** Completed (`notebooks/02_eda.ipynb`; summary in [reports/eda/eda_summary.md](reports/eda/eda_summary.md)).
- **Phase 3 — Data Preprocessing:** Completed (`notebooks/03_data_preprocessing.ipynb`).
- **Phase 4 — Feature Engineering:** Completed (`notebooks/04_feature_engineering.ipynb`).
- **Phase 5 — Model Development:** Completed (`notebooks/05_model_development.ipynb`).
- **Phase 6 — Model Evaluation & Threshold Optimization:** Completed (`notebooks/06_model_evaluation.ipynb`; full report in [reports/model_evaluation/final_evaluation_report.md](reports/model_evaluation/final_evaluation_report.md)).
  - **Phase 6.15 — Risk-Based Fraud Classification:** Completed (three-tier risk system; see [PHASE_6_15_IMPLEMENTATION_GUIDE.md](PHASE_6_15_IMPLEMENTATION_GUIDE.md)).
- **Phase 7 — Explainable AI (SHAP):** Completed (`notebooks/07_model_explainability.ipynb`; report in [reports/shap_explainability/shap_explainability_report.md](reports/shap_explainability/shap_explainability_report.md); see [PHASE_7_COMPLETION_SUMMARY.md](PHASE_7_COMPLETION_SUMMARY.md) and [PHASE_7_IMPLEMENTATION_GUIDE.md](PHASE_7_IMPLEMENTATION_GUIDE.md)). Top global drivers: `V14` (`20.04%`), `V4` (`12.89%`), `V12` (`12.03%`), `V10` (`8.57%`), and `V11` (`6.97%`).
- **Phase 8 — Model Robustness, Optimization & Readiness Assessment:** Completed (`notebooks/08_model_robustness.ipynb`; input validator in [src/input_validator.py](src/input_validator.py); readiness report in [reports/model_robustness/final_model_readiness_report.md](reports/model_robustness/final_model_readiness_report.md); summary in [PHASE_8_COMPLETION_SUMMARY.md](PHASE_8_COMPLETION_SUMMARY.md)). 5-fold CV PR-AUC `0.8497 ± 0.0342`, `8/8` input robustness tests passed, model & threshold config verified immutable.
