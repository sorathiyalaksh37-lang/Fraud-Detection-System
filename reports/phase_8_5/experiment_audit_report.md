# Step 8.5.1 – Existing Experiment Audit Report

**Audit Scope:** Phases 1–8 (`data/`, `notebooks/02..08`, `artifacts/`, `reports/`)  
**Audit Mode:** Strictly read-only verification — no models trained, no datasets altered, no artifacts modified, and no Phase 1–8 reports overwritten.

---

## 1. Existing ML Workflow Summary
1. **Phase 2 (`02_eda.ipynb`):** Inspected `data/raw/creditcard.csv` (`284,807 × 31`), confirmed `0` missing values, identified `1,081` exact duplicates and `0.1667%` post-dedup fraud rate.
2. **Phase 3 (`03_data_preprocessing.ipynb`):** Deduplicated to `283,726 × 31`, split `80/20` stratified (`random_state=42`) into `X_train` (`226,980`) and `X_test` (`56,746`), fitted `StandardScaler` on `X_train` only, saved artifacts to `data/processed/`.
3. **Phase 4 (`04_feature_engineering.ipynb`):** Created deterministic `Amount_log`, `Time_day_sin`, `Time_day_cos` (`33` features) and ran `mutual_info_classif` on `X_train_fe` only.
4. **Phase 5 (`05_model_development.ipynb`):** Split `X_train` (`226,980`) `80/20` into `X_train_orig` (`181,584`) and `X_val_orig` (`45,396`), compared 8 supervised baselines (30 vs. 33 features), SMOTE LR, Isolation Forest, and LOF; tuned RF and XGBoost via 3-fold `RandomizedSearchCV` (`n_iter=15`) on `(X_train_orig, y_train_orig)`. Original 30 features outperformed Engineered 33 on XGBoost PR-AUC (`0.8740` vs. `0.8712`).
5. **Phase 6 & 6.15 (`06_model_evaluation.ipynb`):** Selected `Tuned XGBoost` and locked threshold `0.15` (and risk tier `0.75`) on `X_val_orig` before one-time evaluation on `X_test`.
6. **Phase 7 (`07_model_explainability.ipynb`):** Generated interventional probability-space SHAP explanations across `45,396` validation rows.
7. **Phase 8 (`08_model_robustness.ipynb`):** Audited generalization, ran 5-fold Stratified CV on `X_train_full` (`226,980`), verified `src/input_validator.py` (`8/8`), and checked calibration & readiness.

---

## 2. Dataset & Split Verification (Read-Only Checks)

| Dataset / Partition | Verified Shape | Genuine (`0`) | Fraud (`1`) | Fraud Rate | Verification Notes |
| --- | --- | ---: | ---: | ---: | --- |
| `data/raw/creditcard.csv` | `(284,807, 31)` | 284,315 | 492 | 0.1727% | `1,081` exact duplicates (`1,062` genuine, `19` fraud) |
| Cleaned Benchmark (`drop_duplicates`) | `(283,726, 31)` | 283,253 | 473 | 0.1667% | `0` missing values |
| `data/processed/X_train.csv` | `(226,980, 30)` | 226,602 | 378 | 0.1665% | Development pool |
| `data/processed/X_test.csv` | `(56,746, 30)` | 56,651 | 95 | 0.1674% | Untouched locked test set |
| `X_train_orig` (inner 80%) | `(181,584, 30)` | 181,282 | 302 | 0.1663% | Used to train `final_fraud_model.pkl` |
| `X_val_orig` (inner 20%) | `(45,396, 30)` | 45,320 | 76 | 0.1674% | Used for model/threshold selection & SHAP |
| `X_train_engineered.csv` / `X_test_engineered.csv` | `(226,980, 33)` / `(56,746, 33)` | — | — | — | Not used by `final_fraud_model.pkl` |

- **Train–Test Overlap Check:** Exact row-hash intersection between `X_train.csv` and `X_test.csv` = **`0` overlapping rows**.

---

## 3. Cross-Validation Verification (`08_model_robustness.ipynb` Cell 6)
- **Splitter:** `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)` on `X_train_full` (`226,980` rows, `378` fraud; `X_test` untouched).
- **Five Separate Models:** Confirmed — `fold_model = clone(final_model).set_params(scale_pos_weight=fold_spw, n_jobs=-1)` instantiates and fits a fresh estimator inside each of the 5 iterations.
- **4 Train / 1 Validation Fold Split:** Confirmed — each fold trains on `tr_idx` (~`181,584` rows, `302–303` fraud) and predicts on `va_idx` (`45,396` rows, `75–76` fraud).
- **Preprocessing Fit Scope:** Confirmed — `fold_spw = (y_tr == 0).sum() / (y_tr == 1).sum()` is computed solely on `y_tr` inside each fold; XGBoost requires no scaler (`requires_scaling = False`).
- **PR-AUC Calculation:** Confirmed — `average_precision_score(y_va, va_prob)` uses continuous `predict_proba(X_va)[:, 1]` outputs (same in `05_model_development.ipynb` and `06_model_evaluation.ipynb`), never binary thresholded predictions.
- **Saved Fold Predictions Check:** **None saved** (`Fold/OOF files found: []`). Only aggregate fold metrics (`reports/model_robustness/cross_validation_results.csv`) were persisted; individual out-of-fold probabilities were discarded after loop execution.

---

## 4. Leakage Risks & Methodological Findings
1. **No Direct Test Leakage Found:** `X_test.csv` (`56,746` rows) was excluded from `StandardScaler.fit`, `mutual_info_classif`, `SMOTE` pipeline fitting, `RandomizedSearchCV`, `CalibratedClassifierCV`, threshold selection (`0.15`), and Phase 8 5-fold CV.
2. **Non-Nested Phase 8 CV Over Optimistic Hyperparameters:** Phase 8's 5-fold CV ran on `X_train_full` (`226,980`), which contains `X_val_orig` (`45,396`) previously used to select `Tuned XGBoost` and threshold `0.15`, and evaluated `@ 0.15` without per-fold threshold re-optimization.
3. **Fixed Inner `scale_pos_weight` in Phase 5 Tuning:** `xgb_search` in `05_model_development.ipynb` Cell 88 passed a single `scale_pos_weight` (`600.27`) computed on `y_train_orig` rather than recomputing inside each of the 3 CV folds (minor impact due to stratification, but not strictly pure inside a pipeline).
4. **Threshold Selection on Single Holdout:** Threshold `0.15` was chosen on a single `45,396`-row validation split containing only `76` fraud rows, making threshold optimality sensitive to small-sample variance.

---

## 5. Threshold Selection Analysis (`06_model_evaluation.ipynb` Cell 42)
- Evaluated 17 thresholds `[0.05..0.90]` on `X_val_orig` probabilities (`45,396` rows, `76` fraud).
- Minimized hypothetical business cost (`COST_FP = $50`, `COST_FN = $2,500`) subject to `Precision >= 0.70`, locking `0.15` (`Precision = 0.8375`, `Recall = 0.8816`, `FP = 13`, `FN = 9`, `Total_Cost = $23,150`) before touching `X_test.csv`.
- **Weakness:** Notice that `0.10`, `0.15`, and `0.20` differ by only `2` fraud cases (`67` vs. `65` TP) on validation; optimizing thresholds on 5-fold **Out-of-Fold (OOF)** probabilities (`378` total frauds across `226,980` rows) provides ~5× larger minority support.

---

## 6. Model Artifact Inventory (`artifacts/`)

| Artifact | Size | SHA-256 Prefix | Notes |
| --- | ---: | --- | --- |
| `artifacts/models/final_fraud_model.pkl` | 736.6 KB | `257247ea7f77` | Identical copy of `xgboost_tuned.pkl` |
| `artifacts/models/xgboost_tuned.pkl` | 736.6 KB | `257247ea7f77` | Tuned XGBoost (`max_depth=6, n_estimators=300, lr=0.05`) |
| `artifacts/models/random_forest_tuned.pkl` | 5,085.1 KB | `68097c9898ce` | Tuned Random Forest |
| `artifacts/models/xgboost_original.pkl` | 401.2 KB | `0bcc638a3169` | Untuned XGBoost baseline |
| `artifacts/models/random_forest_original.pkl` | 2,095.6 KB | `d358ed843faf` | Untuned Random Forest baseline |
| `artifacts/models/logistic_regression_original.pkl` | 1.1 KB | `0c2cd8d0e95a` | Scaled LR baseline |
| `artifacts/models/logistic_regression_smote.pkl` | 74.2 KB | `edf035d4dbfd` | `ImbPipeline(StandardScaler + SMOTE + LR)` |
| `artifacts/models/decision_tree_original.pkl` | 14.1 KB | `4a754d59d11b` | Decision Tree baseline |
| `artifacts/models/isolation_forest.pkl` | 1,746.8 KB | `3cc3c00d6cc6` | Unsupervised anomaly baseline |
| `artifacts/models/local_outlier_factor.pkl` | 12,188.4 KB | `f4723268df42` | Unsupervised novelty LOF baseline |
| `artifacts/scalers/original_scaler.pkl` | 1.9 KB | `66657cdc85a6` | 30-feature `StandardScaler` |
| `artifacts/scalers/engineered_scaler.pkl` | 2.0 KB | `c5175b49de17` | 33-feature `StandardScaler` |
| `artifacts/scalers/lof_scaler.pkl` | 1.9 KB | `7a2b32e00e56` | LOF 30k-sample scaler |
| `artifacts/final_model_config.json` | 1.1 KB | `5bcd9f36ddd1` | Locked config (`threshold=0.15`) |
| `artifacts/model_metadata.json` | 1.5 KB | `b4aa8b953865` | Feature lists, CV params, versions |

---

## 7. Identified Weaknesses & Overfitting Diagnosis
1. **Unregularized Tree Memorization (Primary Technical Cause):** `final_fraud_model.pkl` has `reg_alpha=None (0)`, `reg_lambda=None (1)`, `gamma=None (0)`, `min_child_weight=1`, `max_depth=6`, `n_estimators=300`, and `scale_pos_weight=600.27`. Phase 5 `xgb_param_grid` never searched regularization (`reg_alpha`, `reg_lambda`, `gamma`) or `scale_pos_weight`. Result: **`Train PR-AUC = 1.0000` vs. `Validation PR-AUC = 0.8801` (`+0.1199` gap)** and **`Test PR-AUC = 0.8186`**.
2. **Cross-Fold Instability:** 5-fold CV yielded `PR-AUC = 0.8497 ± 0.0342` (Fold 3 dropped to `0.7913`, Recall `0.7763`, Precision `0.7284`) and `Precision = 0.7953 ± 0.0644`.
3. **Under-Utilized Training Pool:** `final_fraud_model.pkl` was only fitted on `181,584` rows (`80%` of `X_train.csv`), leaving `45,396` labeled training rows (`76` fraud cases = `20%` of training frauds!) unused in the final model weights.
4. **Missing OOF Predictions:** No out-of-fold predictions were persisted, limiting OOF threshold tuning and per-fold error diagnosis.
5. **Small Minority Sample Variance:** With `75–76` frauds per CV fold and `95` in test, a few atypical frauds strongly swing Recall/PR-AUC unless regularization curbs variance.

---

## 8. Recommended Corrections for Phase 8.5 (Version 2)
1. **Use Unified Leakage-Safe Pipelines (`sklearn.pipeline.Pipeline`):** Encapsulate all scaling/preprocessing and model training inside `Pipeline` objects evaluated on identical 5-fold `StratifiedKFold` splits of `X_train.csv` (`226,980` rows, keeping `X_test.csv` locked).
2. **Compare 4 Model Families Fairly:** XGBoost (`tree_method="hist"`), LightGBM (`LGBMClassifier`), Random Forest, and Logistic Regression (scaled inside pipeline) across all 5 folds, and diagnose the hardest fold.
3. **Optimize Regularization with Optuna:** Tune `max_depth`, `min_child_weight`/`min_child_samples`, `reg_alpha`, `reg_lambda`, `gamma`, `subsample`, `colsample_bytree`, `learning_rate`, `n_estimators`, and `scale_pos_weight` inside 5-fold CV strictly on `X_train.csv`—explicitly tracking both CV PR-AUC and `Train - CV` gap.
4. **Persist OOF Probabilities & Tune Threshold on OOF (`378` frauds):** Save fold predictions and select V2's threshold across `[0.05, 0.10, 0.15, 0.20, 0.30, 0.50, 0.75]` using OOF predictions rather than a single 76-fraud holdout.
5. **Refit Selected V2 Model on Full Training Pool (`226,980` rows) & Compare V1 vs. V2 on Untouched `X_test` (`56,746` rows):** Promote V2 to `final_fraud_model.pkl` **only if** it demonstrates clear improvement over V1; otherwise keep V1 and archive V2 cleanly under `artifacts/v2/`.
