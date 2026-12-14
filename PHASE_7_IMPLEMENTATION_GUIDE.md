# Phase 7 Implementation Guide – Explainable AI (SHAP)

**Notebook:** [notebooks/07_model_explainability.ipynb](notebooks/07_model_explainability.ipynb)  
**Target Model:** `artifacts/models/final_fraud_model.pkl` (`Tuned XGBoost`, 30 original features)  
**Locked Config:** `artifacts/final_model_config.json` (`locked_threshold = 0.15`)

---

## 1. Prerequisites

Ensure Phase 3 (`data/processed/`), Phase 5 (`artifacts/model_metadata.json`), and Phase 6 (`artifacts/models/final_fraud_model.pkl`, `artifacts/final_model_config.json`) exist, and install dependencies:

```bash
pip install -r requirements.txt
```

Key SHAP dependencies: `shap>=0.40.0`, `xgboost>=1.5.0`, `scikit-learn>=1.0.0`, `pandas`, `numpy`, `matplotlib`, `seaborn`, `joblib`.

---

## 2. Step-by-Step Notebook Workflow

| Step | Notebook Cells | Objective |
| --- | --- | --- |
| **7.1** | Markdown | Understand Explainable AI, Shapley values, Base Value, Global vs. Local SHAP, and PCA interpretation rules |
| **7.2** | Cell `7.2.1` | Verify model, config, metadata, and processed dataset paths without modifying the model or threshold |
| **7.3** | Cell `7.3.1` | Import `shap`, `xgboost`, and supporting visualization/data libraries |
| **7.4** | Cell `7.4.1` | Load `final_fraud_model.pkl`, reconstruct exact `45,396`-row validation split (`random_state=42`), verify 30 features & Phase 6 metrics |
| **7.5** | Cell `7.5.1` | Sample `100` genuine training rows (`random_state=42`), build interventional probability `TreeExplainer` (+ separate raw-margin `TreeExplainer` for validation) |
| **7.6** | Cell `7.6.1` | Compute probability-space SHAP `Explanation` object across all `45,396` validation rows |
| **7.7** | Cell `7.7.1` | Compute mean `|SHAP|` importance ranking across all validation transactions and export `shap_global_importance.csv` |
| **7.8** | Cells `7.8.1–7.8.2` | Generate `global_importance.png`, `beeswarm_summary.png`, and top-5 `dependence_plots.png` |
| **7.9** | Cell `7.9.1` | Explain representative `TP`, `TN`, `FP`, and `FN` transactions with top 5 positive/negative drivers and 4 waterfall plots |
| **7.10** | Cell `7.10.1` | Aggregate SHAP drivers across all `TP`, `FP`, `FN`, and `TN` outcomes; inspect all missed frauds (`FN`) |
| **7.11** | Cell `7.11.1` | Assert zero `NaN`/`inf`, exact `(45396, 30)` shape, probability & raw-margin reconstruction accuracy, and repeatability |
| **7.12** | Cell `7.12.1` | Export `shap_values_validation.csv` and verify all outputs under `reports/shap_explainability/` |

---

## 3. Reproducing Execution

Run the notebook cleanly from the repository root:

```bash
jupyter nbconvert --to notebook --execute --ExecutePreprocessor.timeout=600 --inplace notebooks/07_model_explainability.ipynb
```

## 4. Guardrails & Best Practices
- **No model or threshold edits:** Phase 7 explains the locked Phase 6 model (`Tuned XGBoost`, threshold `0.15`, Phase 6.15 high-risk cutoff `0.75`).
- **Original 30 features only:** Never pass `X_train_engineered.csv` (33 features) to `final_fraud_model.pkl`.
- **Keep output spaces separate:** Never mix probability-space SHAP (`model_output="probability"`) with log-odds raw-margin SHAP (`model_output="raw"`).
- **No invented PCA meanings:** `V1`–`V28` are anonymized PCA components; treat them strictly as numerical model features.
- **No causal claims:** SHAP attributes how the model reached its score, not real-world fraud causation.
