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
│   └── 02_eda.ipynb
├── src/
├── reports/
│   └── eda/
│       └── eda_summary.md
├── PROJECT_REQUIREMENTS.md
└── README.md
```

## Setup

```bash
pip install pandas numpy matplotlib seaborn jupyter
```

Place the Kaggle Credit Card Fraud Detection dataset at `data/raw/creditcard.csv`, then open `notebooks/02_eda.ipynb`.

## Current Progress

- **Phase 1 — Business Understanding & Problem Definition:** Completed (see [PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md)).
- **Phase 2 — Exploratory Data Analysis (EDA):** Completed (`notebooks/02_eda.ipynb` Steps 2.1–2.10; summary report in [reports/eda/eda_summary.md](reports/eda/eda_summary.md)).
