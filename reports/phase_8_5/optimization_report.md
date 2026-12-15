# Step 8.5.7 – Hyperparameter Optimization Report

**Notebook:** [08_5_07_hyperparameter_tuning.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_07_hyperparameter_tuning.ipynb)  
**Search Results CSV:** [hyperparameter_search_results.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/hyperparameter_search_results.csv)  
**Optimization Trace:** [optimization_history.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/optimization_history.csv)  
**Nested CV Results:** [nested_cv_results.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/nested_cv_results.csv)  
**Best Config JSON:** [best_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/best_model_config.json)  
**Plots:** [optimization_plots.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/optimization_plots.png)  
**Governance:** All optimization ran exclusively inside the `226,980`-row Development Pool (`378` frauds) using per-fold `src/v2_preprocessing.py` pipelines. Locked test set (`X_test.csv`) untouched; V1 `final_fraud_model.pkl` verified unchanged by SHA-256.

---

## 1. Baseline vs. Tuned vs. Unbiased Nested CV Comparison (`engineered_33`, `@ 0.50`)

| Model | Baseline Mean PR-AUC | Tuned Mean PR-AUC (`Δ`) | Tuned OOF PR-AUC | Nested CV (`5×3`) Mean PR-AUC | Nested OOF PR-AUC | Train−CV Gap (`Base -> Tuned`) | Precision / Recall / F1 (`Tuned @ 0.50`) | OOF FP / FN (`Base -> Tuned`) | 5-Fold Fit Time (s) |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | ---: |
| **LightGBM** (`15` trials) | `0.8424 ± 0.0375` | **`0.8553 ± 0.0364`** (`+0.0129`) | **`0.8538`** | **`0.8501 ± 0.0337`** | **`0.8471`** | `0.1571 -> 0.1447` (`-0.0124`) | **`0.9061`** / `0.8333` / **`0.8675`** | `57/64 ->` **`33/63`** | `14.89` |
| **XGBoost** (`15` trials) | `0.8391 ± 0.0350` | `0.8500 ± 0.0342` (`+0.0109`) | `0.8489` | `0.8394 ± 0.0285` | `0.8342` | `0.1501 -> 0.1499` (`-0.0001`) | `0.8783` / **`0.8386`** / `0.8569` | `111/60 -> 45/61` | **`5.87`** |
| **Random Forest** (`5` trials) | `0.8387 ± 0.0365` | `0.8361 ± 0.0332` (`-0.0026`) | `0.8341` | — | — | `0.1555 -> 0.1553` (`-0.0002`) | `0.9245` / `0.7671` / `0.8365` | `26/79 -> 24/88` | `59.70` |

### Controlled Feature-Set Cross-Check (`engineered_33` vs. `original_30`)
Applying the best tuned hyperparameters to `original_30` confirmed `engineered_33` maintains higher 5-fold Mean CV PR-AUC for both GBDT families:
- **LightGBM:** `0.8553` (`engineered_33`) vs. `0.8542` (`original_30`)
- **XGBoost:** `0.8500` (`engineered_33`) vs. `0.8451` (`original_30`)

---

## 2. Selected Hyperparameters

### Primary Candidate: Tuned LightGBM (`engineered_33`, Trial #11)
- `n_estimators`: `350`
- `max_depth`: `10`, `num_leaves`: `31`, `min_child_samples`: `10`
- `learning_rate`: `0.1107`, `subsample`: `0.8366` (`subsample_freq=1`), `colsample_bytree`: `0.8502`
- `reg_alpha`: `0.1722`, `reg_lambda`: `2.2987`, `class_weight`: `"balanced"`

### Secondary Candidate: Tuned XGBoost (`engineered_33`, Trial #0)
- `n_estimators`: `250`, `max_depth`: `7`, `learning_rate`: `0.0687`
- `subsample`: `0.8595`, `colsample_bytree`: `0.6624`
- `min_child_weight`: `3`, `gamma`: `0.1162`
- `reg_alpha`: `2.9154`, `reg_lambda`: `2.4165`, `scale_pos_weight_mult`: `0.7373` (applied to each fold's training ratio `~599.5`)

### Third Candidate: Random Forest (`engineered_33`, Trial #3)
- `n_estimators`: `150`, `max_depth`: `18`, `min_samples_split`: `5`, `min_samples_leaf`: `2`
- `max_features`: `"sqrt"`, `max_samples`: `0.75`, `class_weight`: `"balanced_subsample"`
- *Note:* The 5-trial constrained search (`max_samples <= 0.75`, `n_estimators <= 150`) slightly trailed the `200`-tree full-sample baseline (`0.8361` vs. `0.8387`) and took `59.7s` per 5-fold pass (`4×` slower than LightGBM and `10×` slower than XGBoost).

---

## 3. Nested Cross-Validation Analysis & Selection Conclusion

- **Selection Optimism Quantified:** Direct 5-fold Optuna tuning yielded `0.8553` for LightGBM and `0.8500` for XGBoost; `5×3` Nested CV (`5` inner trials per outer fold) measured unbiased outer generalization at **`0.8501 ± 0.0337`** (LightGBM, `Nested OOF PR-AUC = 0.8471`) and **`0.8394 ± 0.0285`** (XGBoost, `Nested OOF PR-AUC = 0.8342`).
- **False-Positive Reduction:** Both tuned GBDT models drastically cut false positives at the `0.50` cutoff (`LightGBM`: `57 -> 33`, `Precision = 0.9061`; `XGBoost`: `111 -> 45`, `Precision = 0.8783`) while maintaining or improving Recall (`0.8333` and `0.8386`).
- **Recommended V2 Candidate for Step 8.5.8 (Threshold Optimization):** **Tuned LightGBM (`engineered_33`)** is selected as primary (highest CV PR-AUC `0.8553`, highest Nested CV PR-AUC `0.8501`, highest F1 `0.8675`, lowest OOF FP `33` among GBDTs), with **Tuned XGBoost (`engineered_33`)** retained as the runner-up comparator (`0.8500` CV PR-AUC, `5.87s` 5-fold fit time).
