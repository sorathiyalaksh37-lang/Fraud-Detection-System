# Model Registry – Version 1 & Version 2

**Machine-Readable Registry:** [model_registry.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/model_registry.json)  
**Policy:** Dual-Model Retention (No Universal Winner; Neither Model Production-Ready)  
**Path Compatibility Note:** Version 1 files remain at their original Phase 6 paths (`artifacts/models/final_fraud_model.pkl` and `artifacts/final_model_config.json`) because 14+ existing Phase 6–8.5 notebooks, scripts, and guides reference them directly.

---

## Registered Models

| Field | Version 1 (`v1`) | Version 2 (`v2`) |
| --- | --- | --- |
| **Status / Role** | **Primary Reference & Fraud-Capture Baseline** | **Alternative High-Precision Candidate** |
| **Algorithm** | `XGBClassifier` (`xgboost`) | `LGBMClassifier` (`lightgbm`, Optuna Trial #11) inside `Pipeline` |
| **Model Artifact** | [final_fraud_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/final_fraud_model.pkl) | [final_lightgbm_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/final_lightgbm_model.pkl) |
| **Config Artifact** | [final_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/final_model_config.json) | [lightgbm_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/lightgbm_model_config.json) |
| **Extra Schema / Meta** | [model_metadata.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/model_metadata.json) | [feature_columns.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/feature_columns.json), [training_metadata.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/training_metadata.json) |
| **Model SHA-256** | `257247ea7f77f36b4dc5f6ba0b475786b14344d8e50ab02fa671326762ae60e0` | `60cf9516ac8374a854d324cf5480cd3934a49929b88600ae59a79032861ce877` |
| **Config SHA-256** | `5bcd9f36ddd1112ef7f3d4298670c308a20ce69f154516590d967f39af8eebfe` | `9c33ae47b00af396e3ceb48890900c2fc0cbaca21ec2833cbad151d28eb402e6` |
| **Training Timestamp (UTC)** | `2026-12-13T05:26:11+00:00` | `2026-12-15T07:26:29+00:00` |
| **Feature Count & Scaling** | `30` (`Time`, `V1`–`V28`, `Amount`), unscaled | `30` raw -> `33` engineered (`+ Amount_log, Time_day_sin, Time_day_cos`), unscaled |
| **Selected Threshold** | `0.15` (locked on single `45,396`-row inner val) | `0.50` (candidate from `5×3` Nested OOF `226,980` rows) |
| **Training Dataset** | `Inner_Train`: `181,584` rows (`302` frauds, `0.1663%`) | Full Dev Pool: `226,980` rows (`378` frauds, `0.1665%`) |
| **CV Performance** | `0.8497 ± 0.0342` (Phase 8 non-nested 5-fold CV) | `0.8553 ± 0.0364` (5-fold CV); **`0.8501 ± 0.0337`** (`5×3` Nested CV) |
| **Historical Test PR-AUC / ROC-AUC** | `0.8186` / `0.9743` | **`0.8252`** / **`0.9764`** |
| **Historical Test P / R / F1** | `0.8280` / **`0.8105`** / `0.8191` | **`0.9367`** / `0.7789` / **`0.8506`** |
| **Historical Test TP / FP / FN** | **`77`** / `16` / **`18`** (`$45,800` assumed cost) | `74` / **`5`** / `21` (`$52,750` assumed cost) |
| **Production Status** | **NOT PRODUCTION-READY** | **NOT PRODUCTION-READY** |

---

## Feature Ordering Contracts
- **Version 1 Input (`30`):** `Time`, `V1`–`V28`, `Amount`
- **Version 2 Raw Input (`30`) -> Internal Pipeline (`33`):** `Time`, `V1`–`V28`, `Amount`, `Amount_log`, `Time_day_sin`, `Time_day_cos` (enforced deterministically by `src/v2_preprocessing.py`, invariant to shuffled input column order).
