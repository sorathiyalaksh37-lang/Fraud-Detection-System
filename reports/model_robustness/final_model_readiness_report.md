# Final Model Readiness Assessment Report

**Evaluated Model:** `Tuned XGBoost` (`artifacts/models/final_fraud_model.pkl`)  
**Locked Thresholds:** `0.15` (Binary / Low–Medium Risk), `0.75` (Medium–High Risk)  
**Notebook:** [notebooks/08_model_robustness.ipynb](../../notebooks/08_model_robustness.ipynb)

---

## 1. Readiness Scorecard

| Evaluation Area | Status | Key Evidence & Rationale |
| --- | --- | --- |
| **1. Predictive Performance** | **Pass** | Validation `@ 0.15`: Precision `0.8375`, Recall `0.8816`, F1 `0.8590`, PR-AUC `0.8801`, ROC-AUC `0.9759`. Test `@ 0.15`: Precision `0.8280`, Recall `0.8105`, F1 `0.8191`, PR-AUC `0.8186`, ROC-AUC `0.9743`. |
| **2. Generalization** | **Needs Improvement** | Train (`PR-AUC 1.0000`) -> Validation (`0.8801`, gap `+0.1199`) -> Test (`0.8186`, gap `+0.0615`) indicates mild-to-moderate overfitting on the `302` training fraud examples, though Precision (`0.89 -> 0.84 -> 0.83`) and FPR (`0.0002–0.0003`) remain tight. |
| **3. Cross-Validation Stability** | **Pass** | 5-fold Stratified CV on training pool (`226,980` rows): PR-AUC `0.8497 ± 0.0342`, ROC-AUC `0.9821 ± 0.0065`, Recall `0.8439 ± 0.0430`, Precision `0.7953 ± 0.0644`, F1 `0.8176 ± 0.0412`. |
| **4. Threshold Behavior** | **Pass** | Smooth precision–recall trade-off across `0.05–0.90`; `0.15` keeps validation workload at `0.176%` (`80/45,396`) while catching `67/76` frauds, and `0.75` isolates ultra-high-precision alerts (`Precision 0.9701`). |
| **5. Input Robustness** | **Pass** | `8/8` tests passed via `src/input_validator.py`: rejects `NaN`, `inf`, wrong feature count (`29`), wrong column order, and non-numeric types; finite deterministic outputs on `$1M` amounts, `±5σ` PCA shifts, and duplicate rows. |
| **6. Probability Calibration** | **Pass** | Validation `Brier = 0.000309`, `Log Loss = 0.002376`, `ECE = 0.000113` (`Mean Pred 0.001767` vs. `Observed 0.001674`); Test `Brier = 0.000428`, `ECE = 0.000249`. Adequate for 3-tier risk routing, though sparse mid-range (`0.2–0.7`) bins should be monitored. |
| **7. Explainability** | **Pass** | Full probability-space SHAP across `45,396` validation rows (`max recon err = 3.079e-07`, `repeat diff = 0.0`). Top drivers (`V14`, `V4`, `V12`, `V10`, `V11`) and FP/FN patterns documented. |
| **8. Dataset Limitations** | **Needs Improvement** | Historical Sept 2013 European 48h benchmark; anonymized PCA features; no account/velocity/device history; `9` validation FNs (`<= 0.0046` prob) & `18` test FNs are indistinguishable without behavioral history. |
| **9. Operational Risks** | **Needs Improvement** | Stateless scoring cannot detect replay/velocity bursts on identical transactions; requires live drift monitoring, chronological validation on newer data, and real bank cost calibration before production banking use. |

---

## 2. Overall Readiness Verdict
**Ready for Portfolio / FastAPI Prototype Integration — NOT Ready for Unsupervised Live Banking Production.**
- For an **application/API demonstration (Phase 9)**, the system is well-tested, fast, reproducible, explainable via SHAP, guarded by strict schema validation (`src/input_validator.py`), and backed by verified offline evaluation.
- For **real-world production banking**, temporal validation, customer/velocity feature pipelines, drift monitoring, and human-in-the-loop review workflows must be added first.
