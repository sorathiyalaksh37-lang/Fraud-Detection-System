# Final Model Evaluation Report – Intelligent Financial Fraud Detection System

**Notebook:** [notebooks/06_model_evaluation.ipynb](../../notebooks/06_model_evaluation.ipynb)  
**Locked Model Artifact:** [artifacts/models/final_fraud_model.pkl](../../artifacts/models/final_fraud_model.pkl) (`Tuned XGBoost`)  
**Locked Config:** [artifacts/final_model_config.json](../../artifacts/final_model_config.json)

---

## 1. Project Objective
Build and rigorously evaluate a machine learning system that detects potentially fraudulent credit card transactions under extreme class imbalance while explicitly balancing the asymmetric business costs of **False Negatives** (missed fraud losses) and **False Positives** (customer friction and review expenses), without relying on raw accuracy alone.

## 2. Dataset Summary
- **Source:** Kaggle Credit Card Fraud Detection dataset (European cardholders, September 2013, ~48-hour elapsed window).
- **Raw records:** `284,807` rows (`31` columns: `Time`, `V1`–`V28` anonymized PCA components, `Amount`, target `Class`).
- **Missing values:** `0` across all columns.
- **Exact duplicates removed:** `1,081` rows (`1,062` Genuine, `19` Fraud), leaving **`283,726`** unique benchmark records:
  - **Genuine (`Class = 0`):** `283,253` (`99.8333%`)
  - **Fraud (`Class = 1`):** `473` (`0.1667%`)

## 3. Data Preprocessing Summary
1. Preserved `data/raw/creditcard.csv` untouched; wrote clean splits under `data/processed/`.
2. Separated `30` input features (`X`) and target `Class` (`y`).
3. Applied stratified **80/20** train–test split (`random_state=42`):
   - **Training pool:** `226,980` (`226,602` Genuine, `378` Fraud)
   - **Locked Test set:** `56,746` (`56,651` Genuine, `95` Fraud)
4. Divided the training pool via stratified **80/20** split (`random_state=42`) for model selection & threshold tuning:
   - **Model training subset:** `181,584` (`181,282` Genuine, `302` Fraud)
   - **Validation subset:** `45,396` (`45,320` Genuine, `76` Fraud)
5. Fitted `StandardScaler` on training data only for scale-sensitive models; kept unscaled `30` features for tree-based ensembles.
6. Compared `30` original features vs. `33` engineered features (`Amount_log`, `Time_day_sin`, `Time_day_cos`); original 30 features yielded stronger validation PR-AUC for both Random Forest and XGBoost.

## 4. Candidate Models
From 13 evaluated Phase 5 models (supervised baselines, SMOTE, Isolation Forest, Local Outlier Factor, and tuned ensembles), two distinct tuned model families met all advancement criteria (`PR-AUC >= 0.87`, `F1 >= 0.88`, `FP <= 10`):
- **Tuned XGBoost** (`n_estimators=300, max_depth=6, learning_rate=0.05, subsample=0.8, colsample_bytree=0.8, min_child_weight=1, scale_pos_weight=600.27`)
- **Tuned Random Forest** (`n_estimators=200, max_depth=None, min_samples_split=2, min_samples_leaf=2, max_features="log2", class_weight="balanced"`)

## 5. Candidate Model Comparison (Validation @ Default `0.50` Threshold)
Source: [validation_metrics_default.csv](validation_metrics_default.csv)

| Metric | Tuned XGBoost | Tuned Random Forest |
| --- | ---: | ---: |
| **Accuracy** | 0.999670 | 0.999648 |
| **Precision** | 0.942029 | **0.954545** |
| **Recall** | **0.855263** | 0.828947 |
| **F1-Score** | **0.896552** | 0.887324 |
| **ROC-AUC** | **0.975942** | 0.964303 |
| **PR-AUC** | **0.880056** | 0.875308 |
| **Specificity** | 0.999912 | **0.999934** |
| **FPR** | 0.000088 | **0.000066** |
| **FNR** | **0.144737** | 0.171053 |
| **TP / FP / FN / TN** | 65 / 4 / 11 / 45,316 | 63 / 3 / 13 / 45,317 |

![Validation Confusion Matrices](plots/validation_confusion_matrices.png)

## 6. Threshold Optimization Results (Validation Only)
Sources: [threshold_analysis_xgb.csv](threshold_analysis_xgb.csv), [threshold_analysis_rf.csv](threshold_analysis_rf.csv)

Selected validation operating points for **Tuned XGBoost**:
- **Threshold `0.10`:** Precision `0.7444`, Recall `0.8816` (`67/76`), F1 `0.8072`, `FP = 23`, `FN = 9`
- **Threshold `0.15`:** Precision `0.8375`, Recall `0.8816` (`67/76`), F1 `0.8590`, `FP = 13`, `FN = 9`
- **Threshold `0.50` (default):** Precision `0.9420`, Recall `0.8553` (`65/76`), F1 `0.8966`, `FP = 4`, `FN = 11`
- **Threshold `0.75` (max F1):** Precision `0.9701`, Recall `0.8553` (`65/76`), F1 `0.9091`, `FP = 2`, `FN = 11`

![Threshold Optimization Curves](plots/threshold_optimization_curves.png)

## 7. Final Model Selection
**Selected Model:** **Tuned XGBoost** (`artifacts/models/final_fraud_model.pkl`).  
**Justification:** Outperformed Tuned Random Forest on validation **PR-AUC** (`0.8801` vs. `0.8753`), **ROC-AUC** (`0.9759` vs. `0.9643`), **F1** (`0.8966` vs. `0.8873`), **Brier Score** (`0.000309` vs. `0.000343`), **Log Loss** (`0.002376` vs. `0.005305`), and minimum hypothetical business cost (`$23,150` vs. `$25,650`).

## 8. Final Threshold
**Locked Decision Threshold:** **`0.15`** (locked in [final_model_config.json](../../artifacts/final_model_config.json) before inspecting test data).  
**Selection Rule:** Minimizes hypothetical business cost (`COST_FP = $50`, `COST_FN = $2,500`) on validation while enforcing a `Precision >= 0.70` guardrail. At `0.15`, Tuned XGBoost retains `83.75%` validation precision (`FP = 13`) while increasing fraud capture from `65/76` (`0.50`) to `67/76` (`Recall = 88.16%`).

## 9. Validation Metrics (at Locked Threshold `0.15`)
- **Accuracy:** `0.999515`
- **Precision:** `0.837500`
- **Recall:** `0.881579`
- **F1-Score:** `0.858974`
- **ROC-AUC:** `0.975942`
- **PR-AUC:** `0.880056`
- **Specificity / FPR / FNR:** `0.999713` / `0.000287` / `0.118421`
- **Brier Score:** `0.000309`
- **Confusion Matrix (`TP / FP / TN / FN`):** `67 / 13 / 45,307 / 9`

## 10. Test Metrics (One-Time Locked Evaluation on `56,746` Transactions)
Source: [final_test_vs_validation_metrics.csv](final_test_vs_validation_metrics.csv)

| Metric | Validation (`@ 0.15`) | Test (`@ 0.15`, Locked) | Test (`@ 0.50`, Reference) |
| --- | ---: | ---: | ---: |
| **Accuracy** | 0.999515 | 0.999401 | 0.999524 |
| **Precision** | 0.837500 | **0.827957** | 0.914634 |
| **Recall** | 0.881579 | **0.810526** | 0.789474 |
| **F1-Score** | 0.858974 | **0.819149** | 0.847458 |
| **ROC-AUC** | 0.975942 | **0.974257** | 0.974257 |
| **PR-AUC** | 0.880056 | **0.818569** | 0.818569 |
| **Specificity** | 0.999713 | 0.999718 | 0.999876 |
| **FPR** | 0.000287 | 0.000282 | 0.000124 |
| **FNR** | 0.118421 | 0.189474 | 0.210526 |
| **Brier Score** | 0.000309 | 0.000428 | 0.000428 |
| **TP / FP / TN / FN** | 67 / 13 / 45,307 / 9 | **77 / 16 / 56,635 / 18** | 75 / 7 / 56,644 / 20 |
| **Hypothetical Cost** | $23,150 | **$45,800** | $50,350 |

**Generalization Comparison:**
- `ROC-AUC` (`0.9759 -> 0.9743`) and `FPR` (`0.000287 -> 0.000282`) remained virtually identical on unseen test transactions.
- `Precision` stayed consistent (`83.75% -> 82.80%`), while `Recall` (`88.16% -> 81.05%`) and `PR-AUC` (`0.8801 -> 0.8186`) saw a modest drop because with only `76` validation frauds and `95` test frauds, a few hard-to-detect test fraud transactions drive noticeable variance.
- Compared with the default `0.50` cutoff on the test set, the locked `0.15` threshold caught **2 additional frauds** (`77` vs. `75`) and reduced hypothetical business cost by **`$4,550`** (`$45,800` vs. `$50,350`), while flagging only `16` genuine transactions out of `56,651` (`0.028%`).

## 11. Confusion Matrix (Test Set @ Locked `0.15`)
- **True Negatives (TN):** `56,635` genuine transactions cleared
- **False Positives (FP):** `16` genuine transactions flagged (`0.028%` FPR)
- **False Negatives (FN):** `18` fraudulent transactions missed (`18.95%` FNR)
- **True Positives (TP):** `77` fraudulent transactions caught (`81.05%` Recall)

![Test Evaluation Summary](plots/test_evaluation_summary.png)

## 12. Precision-Recall Analysis
- On validation (`45,396` rows), Tuned XGBoost achieved **PR-AUC `0.8801`** vs. a no-skill prevalence baseline of `0.0017` (>520× lift).
- On the locked test set (`56,746` rows), PR-AUC reached **`0.8186`**, maintaining `>82%` precision at `>81%` recall.

![Validation PR and ROC Curves](plots/validation_pr_roc_curves.png)

## 13. ROC-AUC Analysis
- **Validation ROC-AUC:** `0.9759` (XGBoost) vs. `0.9643` (Random Forest).
- **Test ROC-AUC:** `0.9743`.
- While ROC-AUC confirms strong overall ranking separation, PR-AUC and FP/FN counts are required to verify operational feasibility at `0.167%` fraud prevalence.

## 14. Business Cost Analysis
Source: [business_cost_analysis.csv](business_cost_analysis.csv)

> **Disclaimer:** Cost values (`COST_FP = $50`, `COST_FN = $2,500`) are **hypothetical, configurable benchmark assumptions**, not real bank financials.

- On validation (`45,396` rows), Tuned XGBoost minimized total hypothetical cost at threshold **`0.15`** (`$23,150`: `13 × $50 + 9 × $2,500`), compared with `$27,700` at the default `0.50` threshold (`$4,550` validation savings).
- Across sensitivity ratios (`10:1`, `25:1`, `50:1`, `100:1`) with a `Precision >= 0.70` guardrail, `0.15` remained optimal for Tuned XGBoost on validation.

![Business Cost Curves](plots/business_cost_curves.png)

## 15. Probability Calibration Results
Source: [calibration_comparison.csv](calibration_comparison.csv)

Leakage-safe 3-fold `CalibratedClassifierCV(method="sigmoid")` fitted strictly inside `X_train_orig` (`181,584` rows) and evaluated on `X_val_orig`:

| Model | Brier Score | Log Loss | PR-AUC | ROC-AUC |
| --- | ---: | ---: | ---: | ---: |
| **Tuned XGBoost (Uncalibrated)** | 0.000309 | **0.002376** | 0.880056 | **0.975942** |
| **Tuned XGBoost (CV Sigmoid Calibrated)** | **0.000303** | 0.002479 | **0.882415** | 0.972030 |
| **Tuned Random Forest (Uncalibrated)** | 0.000343 | 0.005305 | 0.875308 | 0.964303 |
| **Tuned Random Forest (CV Sigmoid Calibrated)** | 0.000366 | 0.002580 | 0.869679 | 0.954264 |

Uncalibrated Tuned XGBoost already achieved the lowest Log Loss (`0.002376`), highest ROC-AUC (`0.9759`), and near-identical Brier Score (`0.000309` vs. `0.000303`), so the tuned XGBoost artifact was retained directly.

![Calibration Curves](plots/calibration_curves.png)

## 16. Error Analysis (Test Set)
Sources: [error_analysis_summary.csv](error_analysis_summary.csv), [test_misclassified_cases.csv](test_misclassified_cases.csv)

| Outcome Group | Count | Mean Amount | Median Amount | Max Amount | Mean Prob | Median Prob | Prob Range |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **TP (Caught Fraud)** | 77 | $142.64 | $19.04 | $1,809.68 | 0.9579 | 0.9999 | `[0.2973, 1.0000]` |
| **FN (Missed Fraud)** | 18 | $210.16 | $1.49 | $1,096.99 | 0.0047 | 0.0002 | `[0.00001, 0.0257]` |
| **FP (False Alarm)** | 16 | $86.39 | $1.50 | $911.09 | 0.4639 | 0.3480 | `[0.1639, 0.9999]` |
| **TN (Genuine Cleared)** | 56,635 | $88.70 | $21.60 | $25,691.16 | 0.0002 | 0.00002 | `[0.0000004, 0.1450]` |

**Key Observations:**
- **False Negatives (`18` cases):** Every missed fraud had `Fraud_Probability <= 0.0257` (median `0.00021`), meaning threshold tuning alone cannot catch them without overwhelming false alerts. Many are micro-value charges (`$0.00`–`$1.79`) alongside six larger transactions (`$320.00`–`$1,096.99`) whose anonymized `V1`–`V28` profiles resembled genuine behavior.
- **False Positives (`16` cases):** `7` scored `>= 0.50` (`0.559`–`0.9999`) and `9` fell in `[0.164, 0.382]`. Because `16` flags out of `56,651` genuine transactions equals `0.028%`, customer friction remains tightly bounded.

![Error Analysis](plots/error_analysis.png)

## 17. Model Limitations
- **Historical & regional scope:** Transactions come from European cardholders over ~48 hours in September 2013; patterns do not reflect modern fraud tactics or concept drift.
- **Anonymized PCA features:** `V1`–`V28` prevent direct business-rule interpretation or human-understandable domain explanations without SHAP/feature-attribution approximations.
- **Single-transaction context:** No cardholder history, velocity aggregations (transactions per hour), merchant risk scores, device fingerprints, or geographic signals are present.
- **Random vs. chronological split:** Stratified random splitting evaluates static pattern generalization, not forward-in-time drift across days/months.
- **Not production-ready as-is:** Requires real bank cost calibration, temporal validation, drift monitoring, latency/SLA testing, and human-in-the-loop review workflows before live deployment.

## 18. Future Improvements
1. **Chronological validation:** Re-evaluate on an earlier-train / later-test split over `Time` to measure temporal stability.
2. **Behavioral & velocity features:** In a real system with account/merchant IDs, engineer rolling spend velocity, card-present flags, and merchant risk profiles.
3. **Explainability:** Add SHAP feature-contribution explanations per flagged transaction for fraud analysts.
4. **Tiered decisioning:** Route medium-probability transactions (e.g., `0.15–0.50`) to step-up authentication (OTP/3DS) and high-probability (`>= 0.50`) to immediate block/review.
5. **FastAPI serving & monitoring:** Wrap `artifacts/models/final_fraud_model.pkl` and `artifacts/final_model_config.json` in a prediction API with drift and alert-rate monitoring.
