# Phase 8.5 – Model Selection Evidence & Decision Matrix

**Companion Report:** [FINAL_MODEL_COMPARISON_REPORT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/FINAL_MODEL_COMPARISON_REPORT.md)  
**Unified Metrics CSV:** [final_model_comparison_summary.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/final_model_comparison_summary.csv)  
**Bootstrap Intervals:** [bootstrap_uncertainty_intervals.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/bootstrap_uncertainty_intervals.csv)

---

## 1. Evidence Ledger (Development CV vs. Historical Test Benchmark)

| Evidence Source | Sample & Frauds | V1 (`XGBoost`, `30` feat, `@ 0.15`) | V2 (`LightGBM`, `33` feat, `@ 0.50`) | Interpretation |
| --- | --- | --- | --- | --- |
| **Inner Holdout** | `45,396` (`76`) | `PR-AUC = 0.8801`, `P=0.8375`, `R=0.8816` | — *(V2 used 5-fold CV)* | Single-split estimate for V1 |
| **5-Fold CV** | `226,980` (`378`) | `0.8497 ± 0.0342` *(non-nested)* | **`0.8553 ± 0.0364`** (`OOF = 0.8538`) | V2 tuned on full dev pool |
| **Unbiased `5×3` Nested CV** | `226,980` (`378`) | — | **`0.8501 ± 0.0337`** (`OOF = 0.8471`) | Unbiased V2 generalization |
| **Historical Test (Operating)** | `56,746` (`95`) | `PR-AUC = 0.8186`, `P=0.8280`, **`R=0.8105`**, `F1=0.8191`, `FP=16, FN=18`, **`$45,800`** | **`PR-AUC = 0.8252`**, **`P=0.9367`**, `R=0.7789`, **`F1=0.8506`**, **`FP=5`**, `FN=21`, `$52,750` | Previously inspected benchmark; no single winner |
| **Historical Test (Common `0.50`)** | `56,746` (`95`) | `P=0.9146`, `R=0.7895`, `F1=0.8475`, `FP=7, FN=20`, `$50,350` | **`P=0.9367`**, `R=0.7789`, **`F1=0.8506`**, **`FP=5`**, `FN=21`, `$52,750` | Operating threshold drives most of `0.15` vs `0.50` gap |
| **Paired Bootstrap `Δ (V2−V1)`** | `2,000` (`seed=42`) | — | `Δ PR-AUC = +0.0069 [-0.0081, +0.0238]` | `Δ Precision = +0.1085 [+0.0400, +0.1788]` only CI excluding `0` |

---

## 2. Operational Regime Selection Guidance (Not Production-Approved)

| Operational Priority | Preferred Candidate | Observed Historical Test Trade-Off | Key Caveat |
| --- | --- | --- | --- |
| **A. Fraud-Capture-Oriented** *(high FN cost, tolerable review volume)* | **Version 1 XGBoost (`@ 0.15`)** | `+3` frauds detected (`77` vs. `74`), lower assumed cost (`$45,800` vs. `$52,750`) | `3.2×` more false alarms (`16` vs. `5`), trained on `80%` of dev pool |
| **B. False-Alarm-Reduction & Ranking** *(high FP friction, precision-first)* | **Version 2 LightGBM (`@ 0.50`)** | `68.8%` fewer false alarms (`5` vs. `16`), `+10.88 pp` Precision (`0.9367`), higher `PR-AUC` (`0.8252`) & `F1` (`0.8506`), lower PCA noise sensitivity | `-3` micro-amount frauds (`Q1`) at `0.50`; requires out-of-time validation |

---

## 3. Mandatory Pre-Production Gate

Neither V1 nor V2 is cleared for live banking deployment until:
1. Out-of-time validation across multi-month chronological transaction windows confirms temporal drift stability.
2. Behavioral velocity (`1h`/`24h` cardholder & merchant counts/amounts), MCC, and device/IP features are integrated to address the `18` stealth frauds missed by both models.
3. True institution-specific investigation and chargeback cost parameters replace the hypothetical `$50 / $2,500` assumption.

---

## 4. Step 8.5.13 Final Retention & Registry Status

- **Policy:** `dual_model_retention_no_universal_winner` ([model_registry.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/model_registry.json), [FINAL_MODEL_SELECTION_REPORT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md)).
- **Version 1 (`final_fraud_model.pkl`, `@ 0.15`):** Retained untouched as **Primary Reference & Fraud-Capture Baseline** (`257247ea7f77f36b...`).
- **Version 2 (`version_2/final_lightgbm_model.pkl`, `@ 0.50`):** Retained untouched as **Alternative High-Precision Candidate** (`60cf9516ac8374a8...`).

