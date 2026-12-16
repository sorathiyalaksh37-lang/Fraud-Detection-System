# Step 8.5.11 – Error & Robustness Analysis Report (Version 1 vs. Version 2)

**Notebook:** [08_5_11_error_robustness_analysis.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_11_error_robustness_analysis.ipynb)  
**Disagreement Analysis:** [model_disagreement_analysis.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/model_disagreement_analysis.csv)  
**False-Negative Comparison:** [false_negative_comparison.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/false_negative_comparison.csv)  
**False-Positive Comparison:** [false_positive_comparison.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/false_positive_comparison.csv)  
**Amount Segment Analysis:** [amount_segment_analysis.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/amount_segment_analysis.csv)  
**Risk & Probability Analysis:** [risk_probability_analysis.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/risk_probability_analysis.csv)  
**V2 SHAP Global Importance:** [v2_shap_global_importance.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/v2_shap_global_importance.csv)  
**Visualizations:** [error_analysis_visualizations.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/error_analysis_visualizations.png)  
**Benchmark Disclosure:** Purely post-hoc analytical comparison on the `56,746`-row historical test benchmark (`95` frauds) previously evaluated in Step 8.5.10 (and Phases 6 & 8 for V1). No retraining, tuning, or threshold adjustment occurred; SHA-256 checksums of both V1 and V2 models verified unchanged.

---

## 1. Prediction Disagreement Breakdown (`V1 @ 0.15` vs. `V2 @ 0.50`)

| Outcome Category | Count | Share / Notes |
| --- | ---: | --- |
| **Frauds Detected by Both (`TP` both)** | **74** | `77.9%` of `95` test frauds |
| **Frauds Detected by V1 Only (`@ 0.15`)** | **3** | `Test_Row_ID`: `32879` (`$3.76`, V1 `0.4304` vs. V2 `0.0731`), `46463` (`$3.79`, V1 `0.5825` vs. V2 `0.3215`), `47671` (`$2.22`, V1 `0.2973` vs. V2 `0.0234`) |
| **Frauds Detected by V2 Only (`@ 0.50`)** | **0** | V2 `@ 0.50` detected a strict subset of V1 `@ 0.15` |
| **Frauds Missed by Both (`FN` both)** | **18** | `18.9%` of `95` test frauds (`14/18` received `< 0.01` probability from both models) |
| **Genuine Cleared by Both (`TN` both)** | **56,633** | `99.968%` of `56,651` genuine rows |
| **Genuine Flagged by Both (`FP` both)** | **3** | Shared false alarms |
| **Genuine Flagged by V1 Only (`@ 0.15`)** | **13** | Eliminated by V2 `@ 0.50` |
| **Genuine Flagged by V2 Only (`@ 0.50`)** | **2** | High-value / extreme-PCA genuine rows (`$0.77` and `$25,691.16`) |

*Common-Threshold Diagnostic (`@ 0.50` for both):* Frauds V1-only `= 1` (`46463` at `0.5825`), V2-only `= 0`; False positives V1-only `= 5`, V2-only `= 3`.

---

## 2. False-Negative & False-Positive Error Profiles

### False Negatives (`18` V1 `@ 0.15` vs. `21` V2 `@ 0.50`)
- **Stealth PCA Profile:** Compared to the `74` caught frauds (`median |V14| = 7.10`, `|V17| = 5.41`, `|V12| = 6.15`, `|V10| = 5.02`, `|V4| = 4.49`), the `18` shared false negatives exhibit near-normal anonymized PCA magnitudes (`median |V14| = 0.99`, `|V17| = 0.79`, `|V12| = 0.61`, `|V10| = 0.54`, `|V4| = 1.26`), with `14/18` scoring `< 0.01` under both models (`V1 median = 0.0002`, `V2 median = 0.0000`).
- **Amount Skew:** Shared FNs span `$0.00–$1,096.99` (`median = $1.49`, `mean = $210.16`), whereas the `3` V2-only FNs are all micro-transactions (`$2.22`, `$3.76`, `$3.79`) with moderate `V4`/`V14`/`V17` shifts (`V2_Prob` `0.0234–0.3215`).

### False Positives (`16` V1 `@ 0.15` vs. `5` V2 `@ 0.50`)
- **Shared FPs (`3`):** Genuine transactions with fraud-like anonymized PCA outliers (`median |V14| = 6.75`, `|V17| = 6.63`, `|V12| = 4.62`, `V1 median = 0.5590`, `V2 median = 0.7413`).
- **V1-Only FPs (`13`):** Low-to-moderate probability alerts (`V1 median = 0.2778`, `Amount median = $1.00`) that fell below V2's `0.50` boundary (`V2 median = 0.1014`, max `0.4096`).
- **V2-Only FPs (`2`):** Extreme PCA anomalies (`median |V14| = 6.62`, `|V10| = 7.10`, `|V4| = 10.06`), including the dataset's maximum-amount genuine transaction (`$25,691.16`).

---

## 3. Transaction Amount Segments (Descriptive Only — No Causal Claim)

| Segment | Transactions | Frauds | V1 `@ 0.15` (`TP/FP/FN`) | V1 Precision / Recall | V2 `@ 0.50` (`TP/FP/FN`) | V2 Precision / Recall |
| --- | ---: | ---: | --- | --- | --- | --- |
| `Q1 ($0.00–$5.49)` | `14,245` | `44` | `34 / 9 / 10` | `0.7907 / 0.7727` | `31 / 2 / 13` | **`0.9394`** / `0.7045` |
| `Q2 ($5.49–$21.59)` | `14,128` | `6` | `5 / 2 / 1` | `0.7143 / 0.8333` | `5 / 1 / 1` | **`0.8333`** / `0.8333` |
| `Q3 ($21.59–$76.50)` | `14,186` | `12` | `12 / 0 / 0` | `1.0000 / 1.0000` | `12 / 0 / 0` | `1.0000 / 1.0000` |
| `Q4 (>$76.50)` | `14,187` | `33` | `26 / 5 / 7` | `0.8387 / 0.7879` | `26 / 2 / 7` | **`0.9286`** / `0.7879` |
| `High-Value Tail (>$200.00)` | `5,684` | `20` | `14 / 1 / 6` | `0.9333 / 0.7000` | `14 / 1 / 6` | `0.9333 / 0.7000` |

- Both models achieve `100%` Precision and `100%` Recall in `Q3` (`$21.59–$76.50`) and identical `70.0%` Recall in the `>$200` tail. The entire `3`-fraud Recall difference (`77` vs. `74`) occurs in micro-transactions `Q1` (`$0.00–$5.49`), where V2 cuts false alarms from `9` to `2` (`Precision: 0.7907 -> 0.9394`).

---

## 4. Probability & Risk-Band Distributions

- **Version 1 (`0.15` / `0.75` tiers):** `Low (<0.15)` = `56,653` (`18` frauds, `0.032%`); `Medium [0.15, 0.75)` = `19` (`6` frauds, `31.58%`); `High (>=0.75)` = `74` (`71` frauds, `95.95%`). High-confidence `TN (p<0.01)` = `56,466 / 56,651`; High-confidence `TP (p>=0.90)` = `69 / 95`.
- **Version 2 (`0.50` / `0.90` tiers):** `Low (<0.50)` = `56,667` (`21` frauds, `0.037%`); `Medium [0.50, 0.90)` = `4` (`1` fraud, `25.00%`); `High (>=0.90)` = `75` (`73` frauds, `97.33%`). High-confidence `TN (p<0.01)` = `56,596 / 56,651`; High-confidence `TP (p>=0.90)` = `73 / 95`.

---

## 5. Robustness, Input Validation & SHAP Comparison

- **Determinism & Column Order:** Both models are bit-for-bit deterministic (`0.0` shift); V2's `Pipeline` guarantees `0.0` shift under reversed column ordering. `validate_transaction_input` and V2's `FraudFeatureEngineer` both reject `NaN`, `Inf`, and negative `Amount` inputs.
- **Perturbation Stress (`500`-row sample, `95` frauds + `405` genuine):** Extreme `Amount` overrides (`$0`, `$10k`, `$50k`) caused `0` classification flips in either model (`mean |Δprob| <= 0.0025`). Moderate PCA Gaussian noise (`0.50σ` across `V1–V28`) caused fewer flips in V2 (`2/500`, `mean |Δprob| = 0.0055`) than V1 (`6/500`, `mean |Δprob| = 0.0084`).
- **Cautious SHAP Comparison (Non-Causal, Anonymized PCA Features):**
  - **V1 XGBoost (Phase 7 `Inner_Val`, `30` raw features):** Top 5 = `V14` (`20.04%`), `V4` (`12.89%`), `V12` (`12.03%`), `V10` (`8.57%`), `V11` (`6.97%`).
  - **V2 LightGBM (`5,000`-row dev sample, `33` engineered features):** Top 5 = `V14` (`23.66%`), `V4` (`11.11%`), `V10` (`10.99%`), `V12` (`9.96%`), `V3` (`4.66%`), followed by `V11` (`4.57%`). Engineered additions contributed modestly (`Time_day_sin` `1.56%`, `Time_day_cos` `0.73%`, `Amount_log` `0.25%`) alongside `Amount` (`1.99%`) and `Time` (`1.14%`). Because `V1–V28` are anonymized PCA projections and preprocessing/feature sets differ (`30` vs. `33`), these shares represent statistical model attributions, not causal risk factors.

---

## 6. Key Conclusions

1. **Unique Detections:** V1 (`@ 0.15`) uniquely caught `3` micro-amount frauds (`$2.22–$3.79`); V2 (`@ 0.50`) uniquely caught `0` frauds not already flagged by V1 `@ 0.15`.
2. **Harder False Negatives:** V2 (`@ 0.50`) has `3` more FNs (`21` vs. `18`), while `18` stealth frauds lacking strong PCA shifts are missed by both models (`14/18` with `p < 0.01`).
3. **False Alarms:** V1 (`@ 0.15`) produces `3.2×` more false alarms (`16` vs. `5`), mostly low-confidence alerts (`13` V1-only FPs).
4. **Remaining Operational Weaknesses:** Both models miss ~`19–22%` of test frauds (specifically stealth PCA cases and `6/20` high-value frauds `>$200`), and neither has been tested against temporal concept drift beyond the September 2013 48-hour dataset.
5. **Real-World Data Needed:** Cardholder/merchant behavioral velocity features (e.g., 1h/24h spend & transaction frequency), merchant category/MCC & channel/geolocation signals, device/IP risk signals, and multi-month chronological splits with verified chargeback/review costs.
