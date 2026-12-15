# Step 8.5.9 – Version 2 Final LightGBM Training Report

**Notebook:** [08_5_09_final_model_training.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_09_final_model_training.ipynb)  
**Saved Model:** [final_lightgbm_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/final_lightgbm_model.pkl)  
**Model Config:** [lightgbm_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/lightgbm_model_config.json)  
**Feature Schema:** [feature_columns.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/feature_columns.json)  
**Training Metadata:** [training_metadata.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/training_metadata.json)

---

## 1. Training Dataset & Class Distribution

- **Source Files:** `data/processed/X_train.csv` and `data/processed/y_train.csv` (complete Version 2 Development Pool; `X_test.csv` and `y_test.csv` were **not** loaded or used).
- **Dimensions:** `226,980` rows × `30` raw input features -> `33` engineered model features (`Amount_log`, `Time_day_sin`, `Time_day_cos` appended in canonical order).
- **Class Distribution:** `226,602` Genuine (`0`) / `378` Fraud (`1`) — fraud prevalence **`0.166534%`**, imbalance ratio **`599.48 : 1`**.
- **Data Integrity:** `0` NaN values, `0` infinite values, all `Amount >= 0`, `0` row-ID or row-hash overlaps with `artifacts/v2/splits/locked_test_indices.csv`.

---

## 2. Feature Count & Exact Feature Order (`engineered_33`)

- **Raw Input Features (`30`):** `Time`, `V1`–`V28`, `Amount`
- **Engineered Features Added (`3`):** `Amount_log = np.log1p(Amount)`, `Time_day_sin = sin(2π * ((Time % 86400) / 86400))`, `Time_day_cos = cos(2π * ((Time % 86400) / 86400))`
- **Exact Model Feature Order (`33`):** `Time`, `V1`, `V2`, `V3`, `V4`, `V5`, `V6`, `V7`, `V8`, `V9`, `V10`, `V11`, `V12`, `V13`, `V14`, `V15`, `V16`, `V17`, `V18`, `V19`, `V20`, `V21`, `V22`, `V23`, `V24`, `V25`, `V26`, `V27`, `V28`, `Amount`, `Amount_log`, `Time_day_sin`, `Time_day_cos`.
- **Pipeline Encapsulation:** `Pipeline(steps=[("engineer", FraudFeatureEngineer(include_engineered=True)), ("column_transform", ColumnTransformer([("passthrough", "passthrough", ENGINEERED_FEATURES_33)], remainder="drop", verbose_feature_names_out=False)), ("model", LGBMClassifier(...))])`.

---

## 3. Exact LightGBM Hyperparameters & Runtime (Loaded from Step 8.5.7 Trial #11)

| Parameter | Value | Source |
| --- | --- | --- |
| `n_estimators` | `350` | `best_model_config.json` (Trial #11) |
| `max_depth` | `10` | `best_model_config.json` (Trial #11) |
| `num_leaves` | `31` | `best_model_config.json` (Trial #11) |
| `learning_rate` | `0.11073035127589058` | `best_model_config.json` (Trial #11) |
| `subsample` / `subsample_freq` | `0.8365967293600217` / `1` | `best_model_config.json` (Trial #11) / `v2` pipeline setting |
| `colsample_bytree` | `0.8501648288953945` | `best_model_config.json` (Trial #11) |
| `min_child_samples` | `10` | `best_model_config.json` (Trial #11) |
| `reg_alpha` | `0.17218892943125436` | `best_model_config.json` (Trial #11) |
| `reg_lambda` | `2.2986973450219765` | `best_model_config.json` (Trial #11) |
| `class_weight` | `"balanced"` | `v2` pipeline setting |
| `deterministic` / `random_state` | `True` / `42` | Reproducibility lock |
| **Fit Time / Complexity** | `3.11s` / `350` trees (`21,334` nodes) | `training_metadata.json` |

---

## 4. Candidate Operating Threshold

- **Candidate Threshold:** **`0.50`** (loaded verbatim from `artifacts/experiments/phase_8_5/tuning/selected_threshold_config.json`).
- **Selection Basis:** Selected in Step 8.5.8 via unbiased **5×3 Nested OOF** evaluation (`226,980` rows, `378` frauds) by minimizing assumed operational cost (`FP = $50`, `FN = $2,500`) subject to `Precision >= 0.70`, achieving `Precision = 0.8201`, `Recall = 0.8439`, `F1 = 0.8318` (`TP=319, FP=70, FN=59`, `Assumed Cost = $151,000`).
- **Status Caveat:** `0.50` is a **nested-OOF-selected candidate threshold** that still requires independent benchmark evaluation (Step 8.5.10) and is **not** a production-approved threshold. No claims of V2 superiority over V1 are made prior to Step 8.5.10.

---

## 5. Saved Artifacts, Verification & SHA-256 Checksums

| Artifact | Size | SHA-256 |
| --- | ---: | --- |
| `artifacts/models/version_2/final_lightgbm_model.pkl` | `1,143.0 KB` | `60cf9516ac8374a854d324cf5480cd3934a49929b88600ae59a79032861ce877` |
| `artifacts/models/version_2/lightgbm_model_config.json` | — | `9c33ae47b00af396e3ceb48890900c2fc0cbaca21ec2833cbad151d28eb402e6` |
| `artifacts/models/version_2/feature_columns.json` | — | `92600405140a347edba54729f16a404daddd7735871f0a6933ae627fc1ab9d73` |

### Verification Checks (All Passed)
- **Reload Consistency:** Predictions on a `1,000`-row permitted development-pool sample matched identically before and after `joblib.dump`/`load` (`max abs diff = 0.0`).
- **Shuffled-Column Order Invariance:** Reversing the `30` input columns yielded bit-for-bit identical probabilities (`max abs diff = 0.0`).
- **Probability Validity:** All `1,000` sample outputs are finite and bounded in `[0, 1]` (`[3.05e-08, 0.999996]`).
- **Feature Order Match:** Fitted `LGBMClassifier.feature_name_` matches all `33` features in `ENGINEERED_FEATURES_33` in exact order.
- **Version 1 Protection:** All `9` protected V1 model/scaler/split files verified unchanged via pre/post SHA-256 checksums.
