# Next-Phase Engineering Roadmap (Post-Phase 8.5)

**Prerequisite Completed:** Phase 8.5 Dual-Model Registry ([MODEL_REGISTRY.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/MODEL_REGISTRY.md)) & Final Selection ([FINAL_MODEL_SELECTION_REPORT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md)).  
**Scope:** Requirements to bridge from the historical September 2013 PCA prototype to an audited, production-grade fraud scoring system.

---

## 1. Mandatory Pre-Production Validation Gates (12 Requirements)

| # | Requirement | Why Required Beyond Current Prototype | Target Deliverable / Metric |
| ---: | --- | --- | --- |
| 1 | **Chronological Train/Val/Test Splitting** | Current `80/20` split is stratified randomly across 48 hours, masking temporal concept drift. | Strict out-of-time (`T_train < T_val < T_test`) pipeline evaluation |
| 2 | **Multi-Month Future Transaction Data** | Current dataset spans ~48 hours (`283,726` clean rows, `95` test frauds); statistical uncertainty spans zero across `Δ PR-AUC` and `Δ Cost`. | >= 3–6 months of labeled card transactions (`1,000+` out-of-time frauds) |
| 3 | **PSI & Feature Drift Monitoring** | Detect covariate shift in `Amount`, time-of-day, and anonymized feature distributions before silent degradation. | Automated `PSI < 0.10` / alert thresholds (`0.10–0.25` warn, `>0.25` action) |
| 4 | **Precision & Recall Monitoring** | Fraud labels arrive with chargeback lag (weeks/months); delayed ground truth must track true precision/recall over rolling windows. | Weekly cohort Precision/Recall dashboards aligned to chargeback maturity |
| 5 | **FP & FN Monitoring** | Track alert-volume spikes (`FP`) and missed-fraud loss (`FN`) separately across transaction tiers (`Q1` micro vs. `>$200` tail). | Operational alert-rate & missed-loss SLA tracking |
| 6 | **Probability Calibration Checks** | Threshold stability (e.g., V1 `0.15` vs. V2 `0.50`) depends on well-calibrated probabilities under shifting fraud prevalence. | Monthly `ECE`, `Brier Score`, and reliability diagrams |
| 7 | **Business-Approved FP & FN Costs** | Current `\$50` FP / `\$2,500` FN are hypothetical assumptions; real thresholds depend on bank-specific chargeback recovery & ops staffing. | Finance/Risk-signed cost matrix feeding threshold optimization |
| 8 | **Transaction Velocity Features** | Both V1 and V2 missed `18` stealth frauds lacking `V14`/`V17`/`V12` shifts. | `1h`, `24h`, `7d` rolling tx counts, spend velocity, and burst ratios |
| 9 | **Customer Historical Behavior** | Without cardholder baselines, normal `$25,691` purchases trigger false alarms or unusual `$3` probes go unnoticed. | Cardholder average ticket ratio, time-since-last-tx, usual geo/channel |
| 10 | **Merchant & Device Context** | Anonymized PCA projections lack merchant category risk, terminal/CNP flag, IP/device fingerprint. | MCC risk encoding, card-present vs. e-commerce, device velocity |
| 11 | **Model Monitoring & Retraining Policy** | Static trees decay as fraud tactics adapt. | Scheduled shadow evaluation, drift-triggered retraining, canary rollback |
| 12 | **Human Investigation & Escalation Workflow** | Automated blocks (`High`) and step-up OTP (`Medium`) require analyst tooling with non-causal SHAP context and feedback capture. | Case-management queue + analyst disposition feedback loop |

---

## 2. Recommended Next Engineering Phase (Phase 9 – Prototype API & Monitoring Harness)

While real multi-month bank data is out of scope for the current Kaggle benchmark, the immediate portfolio/engineering next step is a **local prototype service** built around the dual-model registry:
1. **Serving Layer (`FastAPI`):** Load [model_registry.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/model_registry.json) supporting selectable `version_1` (fraud-capture mode `@ 0.15`) or `version_2` (high-precision mode `@ 0.50`) inference, validated upstream by [input_validator.py](file:///Users/lakshsorathiya/Fraud-Detection-System-1/src/input_validator.py) and [v2_preprocessing.py](file:///Users/lakshsorathiya/Fraud-Detection-System-1/src/v2_preprocessing.py).
2. **Audit Logging & Explainability:** Log input schema checks, SHA-256 model version tag, predicted probability, risk tier, and top SHAP feature attributions per flagged transaction.
3. **Simulated Drift & CI Test Suite:** Add `pytest` coverage verifying input validation, model SHA-256 pinning, deterministic scoring, and drift-report generation prior to any external deployment.
