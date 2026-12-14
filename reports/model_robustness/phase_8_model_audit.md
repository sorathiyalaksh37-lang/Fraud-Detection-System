# Phase 8 Model & Project Audit (`phase_8_model_audit.md`)

**Audit Date:** 2026-12-14  
**Notebook:** [notebooks/08_model_robustness.ipynb](../../notebooks/08_model_robustness.ipynb)

---

## 1. Model & Configuration Artifacts Verified
| Artifact | Path | Status | Verification Details |
| --- | --- | --- | --- |
| Final Model | [artifacts/models/final_fraud_model.pkl](../../artifacts/models/final_fraud_model.pkl) | Verified & Locked | `XGBClassifier`, `n_features_in_ = 30`, SHA-256 `257247ea7f77f36b...` |
| Final Config | [artifacts/final_model_config.json](../../artifacts/final_model_config.json) | Verified & Locked | `locked_threshold = 0.15`, `requires_scaling = False`, SHA-256 `5bcd9f36ddd1112e...` |
| Phase 5 Metadata | [artifacts/model_metadata.json](../../artifacts/model_metadata.json) | Verified | `scale_pos_weight = 600.2715`, `best_xgb_params` (`n_estimators=300, max_depth=6, lr=0.05`) |
| Risk Thresholds | Phase 6.15 (`classify_risk`) | Verified | `Low < 0.15`, `Medium [0.15, 0.75)`, `High >= 0.75` |

## 2. Dataset Partition Audit (`data/processed/`)
| Partition | Shape | Genuine (`0`) | Fraud (`1`) | Fraud Rate |
| --- | --- | ---: | ---: | ---: |
| **Train Subset** | `(181,584, 30)` | 181,282 | 302 | 0.1663% |
| **Validation Subset** | `(45,396, 30)` | 45,320 | 76 | 0.1674% |
| **Test Set** | `(56,746, 30)` | 56,651 | 95 | 0.1674% |

## 3. Feature Schema & Preprocessing Requirements
- **Exact Feature Count:** `30` (`Time`, `V1`–`V28`, `Amount` in exact order matching `final_model.feature_names_in_`).
- **Scaling:** Not required (`requires_scaling = false`).
- **Engineered Features (33 cols):** Explicitly excluded from `final_fraud_model.pkl` based on Phase 5 validation comparison.

## 4. Prior Phase Reports Audited
- **Phase 6:** [reports/model_evaluation/final_evaluation_report.md](../model_evaluation/final_evaluation_report.md), [final_test_vs_validation_metrics.csv](../model_evaluation/final_test_vs_validation_metrics.csv)
- **Phase 6.15:** [reports/model_evaluation/risk_analysis/risk_level_metrics.csv](../model_evaluation/risk_analysis/risk_level_metrics.csv)
- **Phase 7:** [reports/shap_explainability/shap_explainability_report.md](../shap_explainability/shap_explainability_report.md), [shap_values_validation.csv](../shap_explainability/shap_values_validation.csv)

## 5. Immutability Guarantee
SHA-256 checksums of `final_fraud_model.pkl` and `final_model_config.json` were verified identical at the start and end of Phase 8.
