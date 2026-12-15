# Step 8.5.10 – Final Controlled Evaluation Report: Version 1 XGBoost vs. Version 2 LightGBM

**Notebook:** [08_5_10_final_evaluation.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_10_final_evaluation.ipynb)  
**Comparison CSV:** [final_model_comparison.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/final_model_comparison.csv)  
**Bootstrap Uncertainty CSV:** [bootstrap_uncertainty_intervals.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/bootstrap_uncertainty_intervals.csv)  
**Saved Test Predictions:** [version_1_test_predictions.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/evaluation/version_1_test_predictions.csv), [version_2_test_predictions.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/evaluation/version_2_test_predictions.csv)  
**Plots:** [comparative_confusion_matrices.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/comparative_confusion_matrices.png), [precision_recall_comparison.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/precision_recall_comparison.png)

---

## 1. Benchmark & Artifact Integrity Disclosures

- **Evaluation Dataset:** `data/processed/X_test.csv` (`56,746` rows × `30` raw features) and `y_test.csv` (`56,651` Genuine `0` / `95` Fraud `1`, prevalence `0.1674%`, `0` NaN/Inf, `0` row/hash overlap with `226,980` Development Pool rows).
- **Prior Exposure Disclosure:** As documented in Steps 8.5.1 and 8.5.2, this historical test set was already evaluated in Phase 6 (`06_model_evaluation.ipynb`) and Phase 8 (`08_model_robustness.ipynb`). It is **not** a blind unseen holdout. No training, hyperparameter tuning, or threshold adjustment occurred on test data.
- **Model Integrity (Pre- & Post-Evaluation SHA-256 Verified Unchanged):**
  - **Version 1 (`Tuned XGBoost`, 30 original features, locked threshold `0.15`):** `artifacts/models/final_fraud_model.pkl` (`257247ea7f77f36b...`), `artifacts/final_model_config.json` (`5bcd9f36ddd1112e...`)
  - **Version 2 (`Version 2 Tuned LightGBM`, 33 engineered features, candidate threshold `0.50`):** `artifacts/models/version_2/final_lightgbm_model.pkl` (`60cf9516ac8374a8...`), `artifacts/models/version_2/lightgbm_model_config.json` (`9c33ae47b00af396...`), `artifacts/models/version_2/feature_columns.json` (`92600405140a347e...`)
  - **Test Files:** `data/processed/X_test.csv` (`cccc075de8fb7587...`), `data/processed/y_test.csv` (`7f7ca8a50ed2a184...`)

---

## 2. Controlled Benchmark Metrics (`56,746` Rows, `95` Frauds)

### A. Primary Operating-Threshold Comparison (`V1 @ 0.15` Locked vs. `V2 @ 0.50` Candidate)

| Metric | Version 1 XGBoost (`@ 0.15`) | Version 2 LightGBM (`@ 0.50`) | Difference (`V2 − V1`) |
| --- | ---: | ---: | ---: |
| **PR-AUC** *(threshold-independent)* | `0.818569` | **`0.825225`** | **`+0.006656`** |
| **ROC-AUC** *(threshold-independent)* | `0.974257` | **`0.976435`** | **`+0.002178`** |
| **Precision** | `0.827957` | **`0.936709`** | **`+0.108752`** |
| **Recall** | **`0.810526`** | `0.778947` | `-0.031579` |
| **F1-Score** | `0.819149` | **`0.850575`** | **`+0.031426`** |
| **Accuracy** *(reference only)* | `0.999401` | `0.999542` | `+0.000141` |
| **Specificity** | `0.999718` | **`0.999912`** | `+0.000194` |
| **FPR** | `0.000282` | **`0.000088`** | `-0.000194` |
| **FNR** | **`0.189474`** | `0.221053` | `+0.031579` |
| **TP / FP / TN / FN** | **`77`** / `16` / `56,635` / **`18`** | `74` / **`5`** / **`56,646`** / `21` | `-3` TP / `-11` FP / `+3` FN |
| **Inference Time (`56,746` rows)** | `0.2733s` | **`0.1856s`** | `-0.0877s` |

### B. Common-Threshold Diagnostic (`@ 0.50` for Both Models — Thresholds Not Altered)

| Metric | Version 1 XGBoost (`@ 0.50`) | Version 2 LightGBM (`@ 0.50`) | Difference (`V2 − V1`) |
| --- | ---: | ---: | ---: |
| **Precision** | `0.914634` | **`0.936709`** | `+0.022075` |
| **Recall** | **`0.789474`** | `0.778947` | `-0.010526` |
| **F1-Score** | `0.847458` | **`0.850575`** | `+0.003117` |
| **TP / FP / TN / FN** | `75` / `7` / `56,644` / `20` | `74` / `5` / `56,646` / `21` | `-1` TP / `-2` FP / `+1` FN |
| **Assumed Total Cost** | **`\$50,350`** | `\$52,750` | `+\$2,400` |

---

## 3. Hypothetical Business Cost Analysis

> **Assumption Notice:** Costs below use hypothetical unit assumptions (`FP = $50` review cost, `FN = $2,500` missed fraud loss) and do **not** represent measured banking losses.

| Model & Threshold | Assumed FP Cost (`$50 × FP`) | Assumed FN Cost (`$2,500 × FN`) | Assumed Total Cost |
| --- | ---: | ---: | ---: |
| **Version 1 XGBoost (`@ 0.15`, Locked)** | `\$800` (`16` FP) | **`\$45,000`** (`18` FN) | **`\$45,800`** |
| **Version 2 LightGBM (`@ 0.50`, Candidate)** | **`\$250`** (`5` FP) | `\$52,500` (`21` FN) | `\$52,750` |
| **Version 1 XGBoost (`@ 0.50`, Diagnostic)** | `\$350` (`7` FP) | `\$50,000` (`20` FN) | `\$50,350` |

---

## 4. Comparative Analysis & Paired Bootstrap Uncertainty (`n = 2,000`, `seed = 42`)

| Metric | V1 Mean [95% CI] | V2 Mean [95% CI] | Paired `Δ (V2 − V1)` [95% CI] | `P(V2 better)` |
| --- | --- | --- | --- | ---: |
| **PR-AUC** | `0.8191` `[0.7403, 0.8883]` | `0.8260` `[0.7479, 0.8927]` | `+0.0069` `[-0.0081, +0.0238]` | `79.9%` |
| **ROC-AUC** | `0.9743` `[0.9543, 0.9898]` | `0.9764` `[0.9575, 0.9913]` | `+0.0021` `[-0.0052, +0.0106]` | `69.6%` |
| **Precision (op thr)** | `0.8291` `[0.7579, 0.8989]` | `0.9376` `[0.8810, 0.9867]` | **`+0.1085`** **`[+0.0400, +0.1788]`** | **`99.9%`** |
| **Recall (op thr)** | `0.8112` `[0.7368, 0.8842]` | `0.7795` `[0.6947, 0.8632]` | `-0.0318` `[-0.0737, 0.0000]` | `0.0%` |
| **F1 (op thr)** | `0.8194` `[0.7568, 0.8710]` | `0.8505` `[0.7904, 0.9000]` | `+0.0312` `[-0.0096, +0.0679]` | `93.6%` |
| **Assumed Cost (op thr)** | `\$45,635` `[\$28,300, \$63,551]` | `\$52,629` `[\$32,999, \$72,750]` | `+\$6,994` `[-\$500, +\$16,851]` | `4.5%` |

### Key Conclusions
1. **Which model ranks better (`PR-AUC` & `ROC-AUC`)?** **Version 2 LightGBM** (`PR-AUC = 0.8252` vs. `0.8186`, `ROC-AUC = 0.9764` vs. `0.9743`), trained cleanly on the full `226,980`-row Development Pool with `engineered_33`.
2. **Which model produces fewer false alarms & higher F1?** **Version 2 LightGBM (`@ 0.50`)** cuts false positives by `68.8%` (`16 -> 5`, Precision `0.8280 -> 0.9367`, `P(V2 > V1) = 99.9%`) and achieves higher `F1` (`0.8506` vs. `0.8191`).
3. **Which model detects more fraud & has lower hypothetical cost?** **Version 1 XGBoost (`@ 0.15`)** catches `3` more frauds (`77` vs. `74` TP; `74` caught by both, `3` by V1 only, `0` by V2 only, `18` missed by both), yielding lower assumed cost (`$45,800` vs. `$52,750`) because `$2,500` FN penalty outweighs `$50` FP savings by `50:1`.
4. **Is the overall difference statistically decisive given `95` test frauds?** Because `1` fraud shifts Recall by `1.05%` (`1/95`), the 95% paired bootstrap CIs for `Δ PR-AUC`, `Δ ROC-AUC`, `Δ F1`, and `Δ Assumed Cost` all span zero—only **Precision (`+10.85 pp`, `P = 99.9%`)** shows a statistically clear improvement, driven largely by V2's `0.50` operating threshold vs. V1's `0.15` (at common `0.50`, V1 and V2 differ by just `1` TP and `2` FPs).
5. **Readiness Disclaimer:** Neither model is claimed production-ready; prospective temporal validation and empirical financial loss calibration are required before any live deployment decision.
