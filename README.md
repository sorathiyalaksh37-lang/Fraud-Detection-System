# Financial Fraud Detection System

An end-to-end machine learning project for identifying potentially fraudulent credit card transactions on highly imbalanced financial transaction data.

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
│   └── 05_model_development.ipynb
├── src/
├── artifacts/
│   ├── models/
│   ├── scalers/
│   └── model_metadata.json
├── reports/
│   ├── eda/
│   │   └── eda_summary.md
│   ├── model_comparison_supervised.csv
│   ├── model_comparison_all.csv
│   └── model_comparison_tuned.csv
├── PROJECT_REQUIREMENTS.md
└── README.md
```

## Setup

```bash
pip install pandas numpy matplotlib seaborn jupyter scikit-learn joblib xgboost imbalanced-learn
```

Place the Kaggle Credit Card Fraud Detection dataset at `data/raw/creditcard.csv`, then open the notebooks under `notebooks/` in order.

## Current Progress

- **Phase 1 — Business Understanding & Problem Definition:** Completed (see [PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md)).
- **Phase 2 — Exploratory Data Analysis (EDA):** Completed (`notebooks/02_eda.ipynb` Steps 2.1–2.10; summary report in [reports/eda/eda_summary.md](reports/eda/eda_summary.md)).
- **Phase 3 — Data Preprocessing:** Completed (`notebooks/03_data_preprocessing.ipynb` Steps 3.1–3.7: deduplication, `X`/`y` split, stratified 80/20 split, `StandardScaler` fit on train only, balanced class weights, and saved artifacts under `data/processed/`).
- **Phase 4 — Feature Engineering:** Completed (`notebooks/04_feature_engineering.ipynb` Steps 4.1–4.7: `Amount_log`, `Time_day_sin`, `Time_day_cos`, correlation & mutual information analysis, and saved engineered datasets under `data/processed/`).
- **Phase 5 — Model Development:** Completed (`notebooks/05_model_development.ipynb` Steps 5.1–5.12: 8 supervised baselines, SMOTE experiment, Isolation Forest, Local Outlier Factor, `RandomizedSearchCV` hyperparameter tuning, comparison CSVs in `reports/`, and serialized models/scalers/metadata in `artifacts/`).
