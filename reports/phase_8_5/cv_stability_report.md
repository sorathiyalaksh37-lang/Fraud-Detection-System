# Step 8.5.5 – Five-Fold Cross-Validation Stability Report

**Notebook:** [08_5_05_cross_validation.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_05_cross_validation.ipynb)  
**Outputs:** [fold_wise_metrics.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/fold_wise_metrics.csv), [cross_validation_summary.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/cross_validation_summary.csv), [out_of_fold_predictions.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/cv_results/out_of_fold_predictions.csv)  
**Plot:** [cv_fold_comparison.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/cv_fold_comparison.png)  
**Validation Scope:** `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)` on the `226,980`-row Development Pool (`378` frauds), reference threshold `0.50`. All scalers, `FoldMutualInfoSelector`, `SMOTE`, and `scale_pos_weight` fitted strictly inside each training fold. Locked test set untouched.

---

## 1. 5-Fold Cross-Validation Summary (Sorted by Mean PR-AUC)

| Config ID | Mean PR-AUC ± Std | OOF PR-AUC | Mean ROC-AUC | Mean Precision (@0.50) | Mean Recall (@0.50) | Mean F1 (@0.50) | OOF TP / FP / FN | Train−Val Gap | Strongest / Weakest Fold | Fit Time (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | --- | ---: |
| `lightgbm_engineered_33` | **`0.8424 ± 0.0375`** | **`0.8408`** | **`0.9835`** | `0.8500` | `0.8307` | `0.8387` | `314 / 57 / 64` | `+0.1571` | F4 (`0.8741`) / F3 (`0.7807`) | `1.59` |
| `xgboost_engineered_33` | `0.8391 ± 0.0350` | `0.8362` | `0.9813` | `0.7447` | `0.8413` | `0.7889` | `318 / 111 / 60` | `+0.1501` | F2 (`0.8692`) / F3 (`0.7797`) | `1.09` |
| `random_forest_engineered_33` | `0.8387 ± 0.0365` | `0.8367` | `0.9637` | **`0.9215`** | `0.7909` | **`0.8499`** | `299 / 26 / 79` | `+0.1555` | F2 (`0.8628`) / F3 (`0.7740`) | `20.27` |
| `xgboost_original_30` | `0.8333 ± 0.0345` | `0.8324` | `0.9827` | `0.7456` | `0.8387` | `0.7882` | `317 / 110 / 61` | `+0.1538` | F2 (`0.8673`) / F3 (`0.7773`) | `0.80` |
| `random_forest_original_30` | `0.8332 ± 0.0376` | `0.8310` | `0.9643` | `0.9086` | `0.7857` | `0.8418` | `297 / 30 / 81` | `+0.1607` | F2 (`0.8655`) / F3 (`0.7729`) | `16.44` |
| `xgboost_original_30_fold_mi25` | `0.8292 ± 0.0368` | `0.8289` | `0.9804` | `0.7287` | `0.8307` | `0.7747` | `314 / 119 / 64` | `+0.1523` | F5 (`0.8706`) / F3 (`0.7818`) | `10.72` |
| `lightgbm_original_30` | `0.8138 ± 0.0577` | `0.8037` | `0.9788` | `0.8306` | `0.8280` | `0.8290` | `313 / 64 / 65` | `+0.1855` | F2 (`0.8698`) / F5 (`0.7410`) | `1.26` |
| `logistic_regression_engineered_33` | `0.7413 ± 0.0287` | `0.7221` | `0.9792` | `0.0602` | **`0.9179`** | `0.1129` | `347 / 5,483 / 31` | `+0.0039` | F5 (`0.7640`) / F3 (`0.6944`) | `0.30` |
| `logistic_regression_original_30_smote` | `0.7411 ± 0.0247` | `0.7389` | `0.9806` | `0.1071` | `0.8941` | `0.1909` | `338 / 2,883 / 40` | `+0.0001` | F5 (`0.7663`) / F3 (`0.7036`) | `0.58` |
| `logistic_regression_original_30` | `0.7382 ± 0.0294` | `0.7233` | `0.9814` | `0.0605` | **`0.9179`** | `0.1135` | `347 / 5,458 / 31` | `+0.0034` | F4 (`0.7619`) / F3 (`0.6897`) | `0.28` |

---

## 2. Stability & Methodological Findings

1. **5-Fold CV Reverses Single-Holdout Feature Ranking:** Unlike the single `Inner_Val` split (`76` frauds), across all `378` OOF frauds `engineered_33` improved Mean PR-AUC for **every single model family** (`LightGBM` `+0.0286`, `XGBoost` `+0.0059`, `Random Forest` `+0.0056`, `Logistic Regression` `+0.0031`). `lightgbm_original_30` in particular suffered higher fold variance (`Std = 0.0577`, dropping to `0.7410` on Fold 5), whereas `lightgbm_engineered_33` reached `0.8424 ± 0.0375` (`OOF PR-AUC = 0.8408`).
2. **Fold 3 Weak-Fold Pattern:** Fold 3 (`76` frauds) was the weakest fold for `9` of `10` configurations (`PR-AUC` `0.6897–0.7818` vs `0.85–0.87` on Folds 2/4/5), pointing to harder/atypical fraud transactions in Fold 3 rather than random noise in a single estimator.
3. **Tree Overfitting Gap:** All baseline tree ensembles still show `Train − Val PR-AUC` gaps of `+0.150` to `+0.186` (`Mean_Train_PR_AUC` `0.987–0.999`), indicating unregularized leaf memorization that hyperparameter tuning in Step 8.5.7 should target.
4. **Ablation Outcomes:**
   - **Fold-Safe MI Selection (`k=25`):** Reduced `XGBoost (original_30)` Mean PR-AUC (`0.8333 -> 0.8292`) while adding ~`10s` per fold. Full feature sets (`30`/`33`) are retained.
   - **Fold-Safe `SMOTE` (`0.5`):** Improved `Logistic Regression` `OOF PR-AUC` (`0.7233 -> 0.7389`), cut false positives nearly in half (`5,458 -> 2,883`), and lowered PR-AUC std (`0.0294 -> 0.0247`), though precision (`0.1071`) remains far below tree ensembles (`0.74–0.92`).
