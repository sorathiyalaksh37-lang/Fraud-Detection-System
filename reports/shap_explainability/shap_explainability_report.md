# Phase 7 Explainable AI (SHAP) Report – Financial Fraud Detection

**Notebook:** [notebooks/07_model_explainability.ipynb](../../notebooks/07_model_explainability.ipynb)  
**Explained Model:** [artifacts/models/final_fraud_model.pkl](../../artifacts/models/final_fraud_model.pkl) (`Tuned XGBoost`, 30 original features)  
**Locked Thresholds:** `0.15` (Binary / Low–Medium Risk), `0.75` (Medium–High Risk)  
**Explainer Configuration:** `shap.TreeExplainer` (`feature_perturbation="interventional"`, `model_output="probability"`, `100` genuine training background rows, `random_state=42`)

---

## 1. Executive Summary
We computed exact interventional probability-space SHAP explanations across all **45,396** validation transactions (`76` Fraud, `45,320` Genuine) without modifying the locked Phase 6 model or thresholds. All validation quality-control checks passed:
- **Probability Reconstruction Max Error (`45,396` rows):** `3.079e-07` (`Base Value = 0.000123`)
- **Separate Raw-Margin Reconstruction Max Error (`100` rows):** `7.908e-06`
- **Repeatability Max Difference (`20` rows):** `0.000e+00`

---

## 2. Global Feature Importance (Mean `|SHAP|` Probability Impact)
Source: [shap_global_importance.csv](shap_global_importance.csv)

The top 5 features account for **60.51%** of total mean absolute SHAP probability impact across the validation set:

| Rank | Feature | Mean `\|SHAP\|` | Importance Share (%) |
| ---: | --- | ---: | ---: |
| 1 | `V14` | 0.000501 | 20.04% |
| 2 | `V4` | 0.000322 | 12.89% |
| 3 | `V12` | 0.000300 | 12.03% |
| 4 | `V10` | 0.000214 | 8.57% |
| 5 | `V11` | 0.000174 | 6.97% |
| 6 | `V3` | 0.000134 | 5.37% |
| 7 | `V8` | 0.000094 | 3.76% |
| 8 | `V7` | 0.000078 | 3.12% |
| 9 | `V1` | 0.000065 | 2.61% |
| 10 | `V16` | 0.000065 | 2.61% |
| 11 | `V15` | 0.000055 | 2.20% |
| 12 | `V17` | 0.000047 | 1.90% |
| 13 | `V28` | 0.000045 | 1.82% |
| 14 | `V9` | 0.000042 | 1.68% |
| 15 | `Amount` | 0.000039 | 1.57% |

- **Correlation vs. SHAP Ranking:** `V17` had the strongest Phase 2 linear Pearson correlation (`-0.3135`), yet ranks **#12** (`1.90%`) in XGBoost probability-space SHAP because non-linear splits rely more heavily on `V14` (`20.04%`), `V4` (`12.89%`), `V12` (`12.03%`), `V10` (`8.57%`), and `V11` (`6.97%`).
- **Lowest-Impact Features:** `V2` (`0.70%`), `V25` (`0.69%`), `V13` (`0.68%`), `V5` (`0.65%`), and `V23` (`0.47%`).
- **Engineered Features Note:** `Amount_log`, `Time_day_sin`, and `Time_day_cos` are excluded here because Phase 5/6 selected the 30-feature Original XGBoost model (`PR-AUC 0.8801` tuned).

![Global Importance](plots/global_importance.png)
![Beeswarm Summary](plots/beeswarm_summary.png)
![Dependence Plots](plots/dependence_plots.png)

---

## 3. Local Transaction Explanations (Waterfall Analysis)
Source: [shap_local_explanations.csv](shap_local_explanations.csv)

| Case | Validation Index | Actual / Pred | Fraud Prob | Risk Level | Amount | Top Positive Drivers | Top Negative Drivers |
| --- | ---: | --- | ---: | --- | ---: | --- | --- |
| **True Positive** | `112374` | `1` / `1` | `0.999988` | High Risk | `$667.55` | `V14 (+0.26497)`, `V12 (+0.16848)`, `V4 (+0.12507)`, `V10 (+0.11012)`, `V11 (+0.08733)` | `V8 (-0.01680)`, `V15 (-0.00716)`, `V2 (-0.00294)` |
| **True Negative** | `13512` | `0` / `0` | `0.000016` | Low Risk | `$19.60` | `V12 (+0.00002)`, `V7 (+0.00001)`, `V9 (+0.00001)` | `V4 (-0.00011)`, `V8 (-0.00003)`, `V3 (-0.00002)` |
| **False Positive** | `5744` | `0` / `1` | `0.997283` | High Risk | `$119.99` | `V14 (+0.35012)`, `V12 (+0.17994)`, `V10 (+0.13865)`, `V11 (+0.09134)`, `V3 (+0.05857)` | `V27 (-0.03423)`, `V8 (-0.02254)`, `Time (-0.01434)` |
| **False Negative** | `7704` | `1` / `0` | `0.000009` | Low Risk | `$1.00` | `V10 (+0.00001)`, `V16 (+0.00001)`, `V7 (+0.00001)` | `V4 (-0.00007)`, `V3 (-0.00003)`, `V15 (-0.00002)` |

---

## 4. Fraud Case Investigation (All `45,396` Validation Transactions)
Source: [fraud_case_investigation.csv](fraud_case_investigation.csv)

| Outcome | Count | Mean Prob | Median Prob | Mean Amount | Median Amount | Top Positive Mean Drivers | Top Negative Mean Drivers |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| **True Positive** | 67 | 0.9691 | 0.9998 | $84.72 | $1.10 | `V14 (+0.2540)`, `V12 (+0.1610)`, `V4 (+0.1425)` | `V28 (-0.0146)`, `V27 (-0.0064)`, `V8 (-0.0057)` |
| **False Positive** | 13 | 0.4264 | 0.3505 | $42.33 | $1.00 | `V14 (+0.1277)`, `V12 (+0.0865)`, `V4 (+0.0796)` | `V8 (-0.0105)`, `V28 (-0.0097)`, `V27 (-0.0095)` |
| **False Negative** | 9 | 0.0006 | 0.0002 | $184.63 | $33.76 | `V12 (+0.0002)`, `V4 (+0.0001)`, `V8 (+0.0001)` | `V15 (-0.0001)`, `V27 (-0.0001)`, `V23 (-0.0001)` |
| **True Negative** | 45,307 | 0.0002 | 0.0000 | $88.23 | $21.98 | `V14 (+0.0000)`, `V4 (+0.0000)`, `V12 (+0.0000)` | `Amount (-0.0000)`, `V1 (-0.0000)`, `V24 (-0.0000)` |

### Key Investigative Insights
1. **Why True Positives succeed:** Caught fraud cases exhibit strong positive probability shifts in `V14`, `V12`, `V4`, `V10`, and `V11`.
2. **Why False Positives happen:** The `13` genuine transactions flagged above `0.15` exhibit the **same anomalous PCA signature** (`V14`, `V12`, `V4`, `V10`, `V11`) with milder magnitude (`median prob = 0.3505`). Most fall into Medium Risk, making them ideal candidates for step-up authentication rather than hard declines.
3. **Why False Negatives fail:** All `9` missed frauds received ultra-low scores (`0.000009` to `0.004558`), sitting deep in `Low Risk`. Their anonymized PCA components lack the `V14`/`V12`/`V4` anomalies learned from training frauds—demonstrating why threshold tuning alone cannot capture them without behavioral velocity or account-history features.

---

## 5. Limitations & Responsible Interpretation
- **Model behavior ≠ causation:** SHAP attributes how XGBoost shifts probabilities, not real-world causes of fraud.
- **Anonymized PCA features:** `V1`–`V28` have no verified domain labels and must not be interpreted as customer/merchant attributes.
- **No retraining or threshold changes:** All explanations strictly audit the locked Phase 6 model (`Tuned XGBoost`, threshold `0.15`).
