# Step 8.5.6 – Version 2 Model Comparison Report

**Notebook:** [08_5_06_model_comparison.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_06_model_comparison.ipynb)  
**Comparison CSV:** [model_comparison.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/model_comparison.csv)  
**Weak-Fold Diagnostics:** [weak_fold_investigation.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/weak_fold_investigation.csv)  
**Recommended Candidates:** [recommended_candidates.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/recommended_candidates.json)  
**Charts:** [model_comparison_charts.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/model_comparison_charts.png)

---

## 1. Multi-Criteria Model Comparison (5-Fold Stratified CV, `226,980` Dev Rows, `@ 0.50`)

| Rank | Config ID | Mean PR-AUC ± Std | OOF PR-AUC | Mean ROC-AUC | Mean Precision | Mean Recall | Mean F1 | Total FP | Total FN | Fit Time (s) | Composite Score | Tune? |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| 1 | `lightgbm_engineered_33` | **`0.8424 ± 0.0375`** | **`0.8408`** | **`0.9835`** | `0.8500` | `0.8307` | `0.8387` | `57` | `64` | `1.59` | **`0.8273`** | **Yes** |
| 2 | `xgboost_engineered_33` | `0.8391 ± 0.0350` | `0.8362` | `0.9813` | `0.7447` | `0.8413` | `0.7889` | `111` | **`60`** | `1.09` | `0.8081` | **Yes** |
| 3 | `random_forest_engineered_33` | `0.8387 ± 0.0365` | `0.8367` | `0.9637` | **`0.9215`** | `0.7909` | **`0.8499`** | **`26`** | `79` | `20.27` | `0.7898` | **Yes** |
| 4 | `xgboost_original_30` | `0.8333 ± 0.0345` | `0.8324` | `0.9827` | `0.7456` | `0.8387` | `0.7882` | `110` | `61` | `0.80` | `0.7873` | Secondary check |
| 5 | `random_forest_original_30` | `0.8332 ± 0.0376` | `0.8310` | `0.9643` | `0.9086` | `0.7857` | `0.8418` | `30` | `81` | `16.44` | `0.7559` | No |
| 6 | `xgboost_original_30_fold_mi25` | `0.8292 ± 0.0368` | `0.8289` | `0.9804` | `0.7287` | `0.8307` | `0.7747` | `119` | `64` | `10.72` | `0.7475` | No |
| 7 | `lightgbm_original_30` | `0.8138 ± 0.0577` | `0.8037` | `0.9788` | `0.8306` | `0.8280` | `0.8290` | `64` | `65` | `1.26` | `0.6305` | No |
| 8 | `logistic_regression_original_30_smote` | `0.7411 ± 0.0247` | `0.7389` | `0.9806` | `0.1071` | `0.8941` | `0.1909` | `2,883` | `40` | `0.58` | `0.3122` | No |
| 9 | `logistic_regression_engineered_33` | `0.7413 ± 0.0287` | `0.7221` | `0.9792` | `0.0602` | **`0.9179`** | `0.1129` | `5,483` | `31` | `0.30` | `0.2920` | No |
| 10 | `logistic_regression_original_30` | `0.7382 ± 0.0294` | `0.7233` | `0.9814` | `0.0605` | **`0.9179`** | `0.1135` | `5,458` | `31` | `0.28` | `0.2785` | No |

---

## 2. Paired Feature Set Impact (`original_30` vs. `engineered_33`)

Across 5-fold CV, `engineered_33` (`Amount_log`, `Time_day_sin`, `Time_day_cos`) outperformed `original_30` on Mean PR-AUC for every model family:
- **LightGBM:** `0.8138 -> 0.8424` (`+0.0286`, improved in `4/5` folds, cut total OOF FP `64 -> 57`)
- **XGBoost:** `0.8333 -> 0.8391` (`+0.0059`, improved in `5/5` folds)
- **Random Forest:** `0.8332 -> 0.8387` (`+0.0055`, improved in `3/5` folds, cut total OOF FP `30 -> 26`)
- **Logistic Regression:** `0.7382 -> 0.7413` (`+0.0031`, improved in `5/5` folds, paired `p = 0.0072`)

---

## 3. Weak-Fold Investigation

### Fold 3 Across All Models (`Mean Tree PR-AUC = 0.7781` vs. `0.8432–0.8648` on Folds 1/2/4/5)
- Out of `76` fraud cases in Fold 3, `60` were detected by at least one engineered tree model (`@ 0.50`), while **`16` frauds were missed by all three tree ensembles** (`Mean_Tree_Prob` `0.0003–0.0976`).
- Comparing PCA driver magnitudes in Fold 3:
  - **Caught (`60`):** median `|V14| = 7.5220`, `|V17| = 5.9484`, `|V12| = 6.1170`, `|V10| = 4.3196`, `|V4| = 5.1531`, median `Amount = $2.95`.
  - **Missed (`16`):** median `|V14| = 1.0918`, `|V17| = 1.2345`, `|V12| = 0.7547`, `|V10| = 0.6189`, `|V4| = 1.2601`, median `Amount = $31.86`.
- **Root Cause:** Fold 3 contains a higher cluster of "stealth" fraud rows without strong `V14`/`V17`/`V12`/`V10` PCA anomalies, confirming that the Fold 3 drop reflects genuine data difficulty rather than model-specific instability.

### Fold 5 Drop in `lightgbm_original_30` (`0.7410` vs. `0.8607` with `engineered_33`)
- On Fold 5, `lightgbm_original_30` produced **`11` high-confidence false positives (`prob >= 0.80`, max genuine `prob = 1.000000`)** vs. **`8` (`max = 0.999853`)** for `lightgbm_engineered_33`. Adding `Amount_log` and cyclical `Time` stabilized split boundaries in Fold 5.

---

## 4. Candidate Models Recommended for Hyperparameter Optimization (Step 8.5.7)

1. **LightGBM (`engineered_33`):** Highest 5-fold Mean PR-AUC (`0.8424`), highest OOF PR-AUC (`0.8408`), highest ROC-AUC (`0.9835`), balanced Precision/Recall (`0.8500 / 0.8307`), fast training (`1.59s/fold`). Regularization tuning (`num_leaves`, `min_child_samples`, `reg_alpha`, `reg_lambda`, `max_depth`, `learning_rate`) targets its `+0.1571` Train−Val gap.
2. **XGBoost (`engineered_33`, plus `original_30` feature-set check):** Second highest Mean PR-AUC (`0.8391`), tightest tree fold std (`0.0350`), highest tree Recall (`0.8413`, lowest FN `60`), fastest tree training (`1.09s/fold`). Tuning `n_estimators`, `max_depth`, `learning_rate`, `subsample`, `colsample_bytree`, `min_child_weight`, `gamma`, `reg_alpha`, `reg_lambda`, and `scale_pos_weight` targets both the `+0.1501` Train−Val gap and FP reduction (`111` OOF FPs).
3. **Random Forest (`engineered_33`):** Highest Mean F1 (`0.8499`) and Precision (`0.9215`, lowest OOF FPs `26`), competitive Mean PR-AUC (`0.8387`). Tuning tree depth, leaf size, `max_features`, and `class_weight` tests whether Recall (`0.7909`) can improve without sacrificing Precision.

**Excluded:** `Logistic Regression` (all variants: `PR-AUC ~0.738–0.741`, `2,883–5,483` FPs) and `Fold MI k=25` (`0.8292` PR-AUC, `13×` slower).
