# Step 8.5.4 – Version 2 Baseline Metrics Report

**Notebook:** [08_5_04_baseline_models.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_04_baseline_models.ipynb)  
**Model Configs:** [baseline_model_configs.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/baseline_models/baseline_model_configs.json)  
**Comparison CSV:** [baseline_comparison.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/baseline_comparison.csv)  
**Plot:** [baseline_performance.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/baseline_performance.png)  
**Scope & Safeguards:** Trained strictly on `Inner_Train` (`181,584` rows, `302` frauds) and evaluated on `Inner_Val` (`45,396` rows, `76` frauds) at common reference threshold `0.50`. Locked test set (`X_test.csv`) untouched; V1 `final_fraud_model.pkl` verified unchanged by SHA-256.

---

## 1. Validation & Complexity Comparison (`Inner_Val`, Reference Threshold = `0.50`)

| Config ID | Feature Set | Train PR-AUC | Val PR-AUC | Train−Val Gap | ROC-AUC | Precision | Recall | F1 | TP / FP / FN | Fit Time (s) | Nodes / Params |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| `xgboost_original_30` | `original_30` | `0.9806` | **`0.8737`** | `+0.1069` | **`0.9765`** | `0.7303` | `0.8553` | `0.7879` | `65 / 24 / 11` | `0.80` | `8,216` nodes (`200` trees) |
| `lightgbm_original_30` | `original_30` | `0.9962` | `0.8734` | `+0.1228` | `0.9730` | `0.8750` | `0.8289` | `0.8514` | `63 / 9 / 13` | `1.28` | `12,148` nodes (`200` trees) |
| `random_forest_original_30` | `original_30` | `0.9926` | `0.8729` | `+0.1197` | `0.9560` | `0.9275` | `0.8421` | `0.8828` | `64 / 5 / 12` | `16.50` | `51,846` nodes (`200` trees) |
| `lightgbm_engineered_33` | `engineered_33` | `0.9982` | `0.8716` | `+0.1266` | `0.9704` | `0.9028` | `0.8553` | `0.8784` | `65 / 7 / 11` | `1.28` | `12,200` nodes (`200` trees) |
| `random_forest_engineered_33` | `engineered_33` | `0.9932` | `0.8699` | `+0.1233` | `0.9684` | **`0.9412`** | `0.8421` | **`0.8889`** | `64 / 4 / 12` | `16.23` | `52,708` nodes (`200` trees) |
| `xgboost_engineered_33` | `engineered_33` | `0.9811` | `0.8671` | `+0.1140` | `0.9744` | `0.7927` | `0.8553` | `0.8228` | `65 / 17 / 11` | `0.89` | `8,230` nodes (`200` trees) |
| `logistic_regression_original_30` | `original_30` | `0.7207` | `0.8139` | `-0.0932` | `0.9749` | `0.0542` | `0.8947` | `0.1023` | `68 / 1,186 / 8` | `0.27` | `31` params |
| `logistic_regression_engineered_33` | `engineered_33` | `0.7219` | `0.8138` | `-0.0920` | `0.9758` | `0.0561` | **`0.9079`** | `0.1057` | `69 / 1,161 / 7` | `0.30` | `34` params |

---

## 2. Key Baseline Findings (Single Holdout)

1. **Tight Three-Way Tree Race on PR-AUC:** `XGBoost` (`0.8737`), `LightGBM` (`0.8734`), and `Random Forest` (`0.8729`) are within `0.0008` PR-AUC on `original_30`, outperforming `Logistic Regression` (`0.8139`) by ~`+0.06` PR-AUC and eliminating >1,150 false positives at threshold `0.50`.
2. **Original 30 vs. Engineered 33:** All four model families achieved higher `PR-AUC` on `original_30` than `engineered_33`, though `engineered_33` slightly improved `Precision`/`F1` at the uncalibrated `0.50` cutoff for `LightGBM` (`F1: 0.8514 -> 0.8784`), `Random Forest` (`0.8828 -> 0.8889`), and `XGBoost` (`0.7879 -> 0.8228`). Both feature sets proceed to 5-fold CV in Step 8.5.5 before finalizing feature selection.
3. **Tree Overfitting Gap:** All three tree ensembles exhibit `Train_PR_AUC` between `0.9806` and `0.9982` (`+0.1069` to `+0.1266` Train−Val gap), confirming the need for 5-fold CV (Step 8.5.5) and explicit regularization tuning (Step 8.5.7).
4. **Runtime & Complexity Trade-Off:** `XGBoost` (`0.80s`, `8,216` nodes) and `LightGBM` (`1.28s`, `12,148` nodes) train `12–20×` faster than `Random Forest` (`16.50s`, `51,846` nodes).
5. **No Final Selection Made Yet:** Because single-holdout validation has only `76` fraud cases, final baseline comparison and candidate selection are deferred to 5-fold Stratified CV (`378` OOF frauds) in Steps 8.5.5 and 8.5.6.
