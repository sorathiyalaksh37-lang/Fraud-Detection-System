# Step 8.5.3 – Preprocessing Pipeline Verification Report

**Notebook:** [08_5_03_preprocessing_pipeline.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_03_preprocessing_pipeline.ipynb)  
**Module:** [v2_preprocessing.py](file:///Users/lakshsorathiya/Fraud-Detection-System-1/src/v2_preprocessing.py)  
**Config & Schema:** [preprocessing_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/v2/preprocessing/preprocessing_config.json), [feature_schema.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/v2/preprocessing/feature_schema.json)  
**Scope & Constraints:** Strictly no final model training performed; all 13 verified Phase 1–8 files (`data/processed/scaler.pkl`, `artifacts/scalers/*.pkl`, `data/processed/*.csv`, `artifacts/models/final_fraud_model.pkl`) preserved read-only with identical SHA-256 checksums.

---

## 1. Phase 3 & Phase 4 Transformation Inventory

| Phase | Source Notebook | Transformation | Scope / Stateful? | V2 Pipeline Equivalent |
| --- | --- | --- | --- | --- |
| Phase 3 | [03_data_preprocessing.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/03_data_preprocessing.ipynb) | `drop_duplicates()` (`284,807 -> 283,726`) & 80/20 stratified split (`random_state=42`) | Pre-split (Step 8.5.2 verified) | Preserved via `artifacts/v2/splits/` |
| Phase 3 | [03_data_preprocessing.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/03_data_preprocessing.ipynb) | `StandardScaler` on 30 original features (`Time`, `V1`–`V28`, `Amount`) | Stateful (`fit` on `X_train` only) | `ColumnTransformer([("scaler", StandardScaler(), ...)])` fitted per fold |
| Phase 3 / 5 | [03_data_preprocessing.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/03_data_preprocessing.ipynb) | `compute_class_weight("balanced")` / `scale_pos_weight` | Stateful (`y_train` only) | Computed per CV training fold in modeling |
| Phase 4 | [04_feature_engineering.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/04_feature_engineering.ipynb) | `Amount_log = np.log1p(Amount)` | Stateless (single-row deterministic) | `FraudFeatureEngineer(include_engineered=True)` |
| Phase 4 | [04_feature_engineering.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/04_feature_engineering.ipynb) | `Time_day_sin = sin(2*pi*((Time % 86400)/86400))`, `Time_day_cos = cos(...)` | Stateless (single-row deterministic) | `FraudFeatureEngineer(include_engineered=True)` |
| Phase 4 | [04_feature_engineering.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/04_feature_engineering.ipynb) | `mutual_info_classif(..., random_state=42)` | Stateful (`(X_train, y_train)` only) | `FoldMutualInfoSelector(k, random_state=42)` inside `Pipeline` |
| Phase 5 | [05_model_development.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/05_model_development.ipynb) | `SMOTE(sampling_strategy=0.5, k_neighbors=5, random_state=42)` | Stateful (`ImbPipeline` train fold only) | `build_model_pipeline(..., use_smote=True)` |

### Exact Reproduction of Phase 3–5 Artifacts
- `FraudFeatureEngineer(include_engineered=True)` reproduced `data/processed/X_train_engineered.csv` (`max abs diff = 1.776e-15`) and `X_test_engineered.csv` (`8.882e-16`).
- `build_preprocessing_pipeline(False, True).fit(X_dev)` reproduced `data/processed/scaler.pkl` (`mean_` and `scale_` diff = `0.000e+00`) and `X_train_scaled.csv` / `X_test_scaled.csv` (`max abs diff <= 1.421e-14`).
- Fitting on `Inner_Train` (`181,584` rows) reproduced `artifacts/scalers/original_scaler.pkl` and `engineered_scaler.pkl` (`diff < 1e-12`).

---

## 2. Reusable Leakage-Safe Pipeline Architecture (`src/v2_preprocessing.py`)

- **Feature Engineering (`FraudFeatureEngineer`):** Stateless `BaseEstimator`/`TransformerMixin`. Explicitly rejects target column `Class` if present in `X`, validates numeric finiteness and `Amount >= 0`, reorders columns into canonical `ORIGINAL_FEATURES_30` or `ENGINEERED_FEATURES_33`, and ignores `y` during `fit()`.
- **Column Selection & Scaling (`ColumnTransformer`):** Uses `ColumnTransformer(..., remainder="drop", verbose_feature_names_out=False)` with `set_output(transform="pandas")` for both scaled (`StandardScaler`) and unscaled (`"passthrough"`) branches, ensuring stable column names and DataFrame output.
- **Optional Fold-Safe Feature Selection (`FoldMutualInfoSelector`):** Wraps `mutual_info_classif` inside `Pipeline` so feature ranking is learned exclusively from `(X_train_fold, y_train_fold)` and emitted in canonical feature order.
- **Optional Fold-Safe Resampling (`build_model_pipeline(..., use_smote=True)`):** Uses `imblearn.pipeline.Pipeline` (`ImbPipeline`) with steps `engineer -> column_transform -> [selector] -> smote -> model`, ensuring `SMOTE` oversamples only training folds.

---

## 3. 5-Fold Stratified CV Verification (`226,980` Development Pool)

Executed across all 5 folds in `artifacts/v2/splits/dev_split_and_cv_indices.csv` (`StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`):

| CV Fold | Train Rows | Train Frauds | Val Rows | Val Frauds | Scaler Train Mean Err | Scaler Val Mean Delta | Selected K | SMOTE Train Rows | SMOTE Train Frauds | Val Post-Preproc Rows (Frauds) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 181,584 | 303 | 45,396 | 75 | `0.0` | `54.1181` | 20 | 271,921 | 90,640 | 45,396 (75) |
| 2 | 181,584 | 303 | 45,396 | 75 | `0.0` | `37.6691` | 20 | 271,921 | 90,640 | 45,396 (75) |
| 3 | 181,584 | 302 | 45,396 | 76 | `0.0` | `338.8732` | 20 | 271,923 | 90,641 | 45,396 (76) |
| 4 | 181,584 | 302 | 45,396 | 76 | `0.0` | `33.7840` | 20 | 271,923 | 90,641 | 45,396 (76) |
| 5 | 181,584 | 302 | 45,396 | 76 | `0.0` | `389.1062` | 20 | 271,923 | 90,641 | 45,396 (76) |

- **Feature Selection Stability:** Top-20 `FoldMutualInfoSelector` sets achieved **mean pairwise Jaccard similarity = `0.9333` (min = `0.9048`)** across the 5 training folds.
- **CSV Evidence:** [cv_preprocessing_fold_verification.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/cv_preprocessing_fold_verification.csv)

---

## 4. Original (30-Feature) vs. Engineered (33-Feature) Comparison

| Metric / Dimension | `original_30` | `engineered_33` |
| --- | ---: | ---: |
| Feature Count | 30 (`Time`, `V1`–`V28`, `Amount`) | 33 (`original_30` + `Amount_log`, `Time_day_sin`, `Time_day_cos`) |
| High-Correlation Pairs (`\|r\| > 0.80`, Dev Pool) | 0 | 0 |
| Amount Skewness (`Amount` vs. `Amount_log`) | `14.3932` | `0.1591` |
| 5-Fold CV MI of Added Features (`Mean ± Std`) | — | `Amount_log`: `0.001472 ± 0.000016`; `Time_day_sin`: `0.000531 ± 0.000066`; `Time_day_cos`: `0.000458 ± 0.000066` |
| Phase 5 Validation PR-AUC (XGBoost) | **`0.874032`** | `0.871195` |
| Phase 5 Validation PR-AUC (Random Forest) | **`0.872141`** | `0.869364` |
| Phase 5 Validation PR-AUC (Logistic Regression) | **`0.813880`** | `0.813826` |
| Phase 5 Validation PR-AUC (Decision Tree) | **`0.374057`** | `0.368496` |

- **V2 Configuration Decision:** Keep `original_30` as the primary default (`default_feature_config: "original_30"`) because it is simpler and outperformed `engineered_33` on validation PR-AUC across all four Phase 5 model families, while keeping `engineered_33` available via `include_engineered=True` for controlled 5-fold CV benchmarking in V2.
- **CSV & Visual Evidence:** [feature_config_comparison.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/feature_config_comparison.csv), [preprocessing_verification.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/preprocessing_verification.png)

---

## 5. Automated Validation & Leakage-Safety Summary

| Validation Test | Status | Verified Evidence |
| --- | --- | --- |
| Correct feature dimensions (`30` & `33`) | **PASS** | Inner Val = `(45396, 30)` / `(45396, 33)`; Locked Test = `(56746, 30)` / `(56746, 33)` |
| Correct feature ordering & shuffle invariance | **PASS** | Reversed input column order yielded bit-for-bit identical ordered DataFrames (`equals() == True`) |
| No `NaN` or infinite transformed values | **PASS** | `0` NaNs and `0` Infs across all CV folds, Inner Val, and Locked Test (`30` & `33`) |
| No train/validation/test overlap | **PASS** | `0` overlapping `Clean_Row_ID`s and `0` overlapping `Row_Hash`es |
| No fitting on val/test & no target leakage | **PASS** | Train-only scaler mean err = `0.00e+00`, leaky combined-pool mean diff = `92.24`, `Class` in `X` raises `ValueError`, `y=None` vs `y=y_train` invariant |
| Repeatable transformations & `joblib` round-trip | **PASS** | Bit-for-bit identical output across cloned pipelines and `joblib.dump`/`load` reload |
| Phase 1–8 artifacts untouched (`SHA-256`) | **PASS** | All 13 protected Phase 1–8 files have identical pre/post SHA-256 digests |
