# Final Model Comparison Report: Version 1 (XGBoost) vs. Version 2 (LightGBM)

**Project:** Intelligent Financial Fraud Detection System  
**Notebook:** [08_5_12_model_comparison_report.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_12_model_comparison_report.ipynb)  
**Unified Summary CSV:** [final_model_comparison_summary.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/final_model_comparison_summary.csv)  
**Selection Evidence:** [model_selection_evidence.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/model_selection_evidence.md)  
**Visualizations:** [model_performance_comparison.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/model_performance_comparison.png), [threshold_comparison.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/threshold_comparison.png), [error_analysis_comparison.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/error_analysis_comparison.png)

> **Governance & Historical Test Disclosure:** All metrics are synthesized directly from verified artifacts in Steps **8.5.1–8.5.11** with zero additional training, hyperparameter tuning, or threshold adjustment. Both Version 1 (`artifacts/models/final_fraud_model.pkl`) and Version 2 (`artifacts/models/version_2/final_lightgbm_model.pkl`) artifacts remain unchanged (SHA-256 verified). As disclosed in Steps 8.5.1, 8.5.2, and 8.5.10, the `56,746`-row historical test dataset (`95` frauds) was previously inspected in Phases 6 and 8 and is therefore **not** an unseen blind holdout.

---

## 1. Experiment Overview

### Dataset, Deduplication & Splits
- **Raw Dataset:** `data/raw/creditcard.csv` (`284,807` rows × `31` columns; `492` frauds, `0.1727%`).
- **Cleaning (Phase 3 / Step 8.5.2):** Removed `1,081` exact duplicates (`1,062` genuine, `19` fraud) before splitting -> `283,726` clean rows (`473` frauds, `0.1667%`, `0` missing values, `0` remaining feature-only duplicates).
- **Outer Split (`80/20` stratified, `random_state=42`):**
  - **Development Pool (`X_train.csv`):** `226,980` rows (`226,602` genuine, `378` frauds, `0.1665%`).
  - **Historical Test Benchmark (`X_test.csv`):** `56,746` rows (`56,651` genuine, `95` frauds, `0.1674%`), `0` row-ID or feature-hash overlap with the Development Pool.
- **Inner / CV Structure:**
  - **Version 1 Inner Split (`80/20` inside Dev Pool, `random_state=42`):** `Inner_Train` (`181,584` rows, `302` frauds) for fitting; `Inner_Val` (`45,396` rows, `76` frauds) for selection and threshold locking.
  - **Version 2 Validation (`StratifiedKFold`, `n_splits=5, shuffle=True, random_state=42`):** All model comparison, Optuna tuning, nested CV (`5 × 3`), and threshold selection occurred strictly inside the `226,980`-row Development Pool (`~181,584` train / `45,396` val per fold; `75–76` frauds/fold), followed by a single final refit on all `226,980` rows.

### Feature Sets & Model Configurations
- **Version 1 (`Tuned XGBoost`, [final_fraud_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/final_fraud_model.pkl)):**
  - **Features (`original_30`):** `Time`, `V1`–`V28`, `Amount` (unscaled).
  - **Hyperparameters:** `n_estimators=300`, `max_depth=6`, `learning_rate=0.05`, `subsample=0.8`, `colsample_bytree=0.8`, `min_child_weight=1`, `scale_pos_weight=600.27`, no L1/L2/gamma search.
  - **Training Pool:** `181,584` rows (`Inner_Train` only); **Locked Threshold:** `0.15`.
- **Version 2 (`Version 2 Tuned LightGBM`, [final_lightgbm_model.pkl](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/version_2/final_lightgbm_model.pkl)):**
  - **Features (`engineered_33`):** `original_30` + deterministic stateless transforms `Amount_log = log1p(Amount)`, `Time_day_sin`, `Time_day_cos` encapsulated in `src/v2_preprocessing.py` (`FraudFeatureEngineer` + `ColumnTransformer`).
  - **Hyperparameters (Optuna Trial #11):** `n_estimators=350`, `max_depth=10`, `num_leaves=31`, `learning_rate=0.11073`, `subsample=0.83660` (`subsample_freq=1`), `colsample_bytree=0.85016`, `min_child_samples=10`, `reg_alpha=0.17219`, `reg_lambda=2.29870`, `class_weight="balanced"`, `deterministic=True`, `random_state=42`.
  - **Training Pool:** `226,980` rows (full Development Pool); **Candidate Threshold:** `0.50`.

---

## 2. Hyperparameter Optimization & Cross-Validation Comparison

### Feature-Set Comparison (`original_30` vs. `engineered_33`)
While single-holdout validation (`Inner_Val`, `76` frauds) slightly favored `original_30` across Phase 5 and Step 8.5.4 baselines (`XGBoost 0.8737 vs 0.8671`, `LightGBM 0.8734 vs 0.8716`), **5-fold Stratified CV (`378` OOF frauds) reversed that finding**: `engineered_33` improved Mean CV PR-AUC across **all four** model families:
- **LightGBM:** `0.8138 ± 0.0577` (`original_30`) -> **`0.8424 ± 0.0375`** (`engineered_33`, `+0.0286`, improved in `4/5` folds)
- **XGBoost:** `0.8333 ± 0.0345` (`original_30`) -> `0.8391 ± 0.0350` (`engineered_33`, `+0.0059`, improved in `5/5` folds)
- **Random Forest:** `0.8332 ± 0.0376` (`original_30`) -> `0.8387 ± 0.0365` (`engineered_33`, `+0.0055`)
- **Logistic Regression:** `0.7382 ± 0.0294` -> `0.7413 ± 0.0287` (`+0.0031`, `p = 0.0072`)

### Optuna Tuning (`engineered_33`) & `5 × 3` Nested CV Results

| Model / Stage | 5-Fold Mean PR-AUC ± Std | OOF PR-AUC | `5×3` Nested CV Mean PR-AUC ± Std | Nested OOF PR-AUC | Train−CV Gap | OOF FP / FN (`@ 0.50`) |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| **V1 XGBoost (Phase 8 5-Fold CV, non-nested `@ 0.15`)** | `0.8497 ± 0.0342` | — | — | — | — | `84 / 59` *(sum of 5 folds)* |
| **V2 Baseline LightGBM (`engineered_33`)** | `0.8424 ± 0.0375` | `0.8408` | — | — | `+0.1571` | `57 / 64` |
| **V2 Tuned LightGBM (Trial #11, `15` trials)** | **`0.8553 ± 0.0364`** | **`0.8538`** | **`0.8501 ± 0.0337`** | **`0.8471`** | `+0.1447` (`-0.0124`) | **`33 / 63`** |
| **V2 Tuned XGBoost (Trial #0, `15` trials)** | `0.8500 ± 0.0342` | `0.8489` | `0.8394 ± 0.0285` | `0.8342` | `+0.1499` (`-0.0001`) | `45 / 61` |
| **V2 Tuned Random Forest (Trial #3, `5` trials)** | `0.8361 ± 0.0332` | `0.8341` | — | — | `+0.1553` | `24 / 88` |

- **Post-Tuning Feature Cross-Check:** Applying Trial #11 LightGBM and Trial #0 XGBoost parameters back to `original_30` confirmed `engineered_33` still outperformed `original_30` (`LightGBM: 0.8553 vs. 0.8542`; `XGBoost: 0.8500 vs. 0.8451`).
- **Selection Optimism Quantified:** Direct 5-fold Optuna search (`0.8553`) exceeded unbiased `5 × 3` Nested CV (`0.8501`) by `+0.0052` for LightGBM and by `+0.0107` for XGBoost (`0.8500` vs. `0.8394`).

---

## 3. Threshold Optimization Comparison (Development OOF vs. Historical Test)

- **Shared Governance Rule & Assumed Costs:** Minimize `Assumed_Total_Cost = 50 × FP + 2,500 × FN` subject to **`Precision >= 0.70`**. Unit costs (`$50` alert review, `$2,500` missed fraud) are **hypothetical assumptions**, not measured banking losses.
- **Why Version 1 Locked `0.15` (`Inner_Val`, `45,396` rows, `76` frauds):** Evaluated `17` thresholds on single-holdout probabilities, selecting `0.15` (`Precision = 0.8375`, `Recall = 0.8816`, `F1 = 0.8590`, `FP=13`, `FN=9`, `Assumed Cost = $23,150`).
- **Why Version 2 Selected `0.50` (`5 × 3` Nested OOF, `226,980` rows, `378` frauds):**
  - On unbiased Nested OOF, thresholds `0.05`–`0.20` failed `Precision >= 0.70` (`Precision = 0.3706` to `0.6492`, `174`–`557` FPs).
  - Thresholds `0.30` and `0.50` tied at the minimum eligible assumed cost (**`$151,000`**), and **`0.50`** won on higher F1 (`0.8318` vs. `0.7824`), higher Precision (`0.8201` vs. `0.7273`), and `41.7%` fewer false alarms (`70` vs. `120` FPs; `319` vs. `320` TPs).
  - **Why the Thresholds Differ (`0.15` vs. `0.50`):** V1 used `scale_pos_weight = 600.27` on `XGBoost`, whereas V2 used `class_weight="balanced"` on `LightGBM` and selected its threshold on `5×3` Nested OOF probabilities (`378` frauds) rather than a single `76`-fraud validation split—on the sharper Trial #11 OOF curve, `0.20` had slightly lower assumed cost (`$149,800`, `P=0.8740, R=0.8439`) vs. `0.50` (`$159,150`, `P=0.9052, R=0.8333`), so `0.50` prioritizes precision robustness across unseen probability shifts.

---

## 4. Historical Test Benchmark (`56,746` Rows, `95` Frauds)

> **Prior Exposure Notice:** This historical test benchmark was previously inspected in Phases 6 and 8 and evaluated once for V1 vs. V2 in Step 8.5.10.

| Metric | V1 XGBoost (`@ 0.15` Locked) | V2 LightGBM (`@ 0.50` Candidate) | V1 XGBoost (`@ 0.50` Common Diag.) |
| --- | ---: | ---: | ---: |
| **PR-AUC** *(threshold-independent)* | `0.818569` | **`0.825225`** | `0.818569` |
| **ROC-AUC** *(threshold-independent)* | `0.974257` | **`0.976435`** | `0.974257` |
| **Precision** | `0.827957` | **`0.936709`** | `0.914634` |
| **Recall** | **`0.810526`** | `0.778947` | `0.789474` |
| **F1-Score** | `0.819149` | **`0.850575`** | `0.847458` |
| **Accuracy** *(reference only)* | `0.999401` | `0.999542` | `0.999524` |
| **Specificity** | `0.999718` | **`0.999912`** | `0.999876` |
| **FPR** | `0.000282` | **`0.000088`** | `0.000124` |
| **FNR** | **`0.189474`** | `0.221053` | `0.210526` |
| **TP / FP / TN / FN** | **`77`** / `16` / `56,635` / **`18`** | `74` / **`5`** / **`56,646`** / `21` | `75` / `7` / `56,644` / `20` |
| **Assumed Total Cost** (`$50×FP + $2,500×FN`) | **`$45,800`** | `$52,750` | `$50,350` |

---

## 5. Paired Bootstrap Uncertainty (`n = 2,000` Replicates, `seed = 42`)

| Metric | V1 Mean `[95% CI]` | V2 Mean `[95% CI]` | Paired `Δ (V2 − V1)` `[95% CI]` | Empirical `P(V2 exceeds V1)` |
| --- | --- | --- | --- | ---: |
| **PR-AUC** | `0.8191` `[0.7403, 0.8883]` | `0.8260` `[0.7479, 0.8927]` | `+0.0069` `[-0.0081, +0.0238]` | `0.7990` |
| **ROC-AUC** | `0.9743` `[0.9543, 0.9898]` | `0.9764` `[0.9575, 0.9913]` | `+0.0021` `[-0.0052, +0.0106]` | `0.6955` |
| **Precision (op thr)** | `0.8291` `[0.7579, 0.8989]` | `0.9376` `[0.8810, 0.9867]` | **`+0.1085`** **`[+0.0400, +0.1788]`** | `0.9990` |
| **Recall (op thr)** | `0.8112` `[0.7368, 0.8842]` | `0.7795` `[0.6947, 0.8632]` | `-0.0318` `[-0.0737, 0.0000]` | `0.0000` |
| **F1 (op thr)** | `0.8194` `[0.7568, 0.8710]` | `0.8505` `[0.7904, 0.9000]` | `+0.0312` `[-0.0096, +0.0679]` | `0.9360` |
| **Assumed Cost (op thr)** | `$45,635` `[$28,300, $63,551]` | `$52,629` `[$32,999, $72,750]` | `+$6,994` `[-$500, +$16,851]` | `0.0445` *(lower cost)* |

- **Interpretation of `P(V2 exceeds V1)` & Crossing-Zero CIs:** `P(V2 exceeds V1)` is an empirical bootstrap proportion over `2,000` paired resamples, **not** a formal null-hypothesis p-value. Because the test set contains only **`95` fraud transactions** (`1` fraud = `1.05%` Recall), the 95% confidence intervals for `Δ PR-AUC`, `Δ ROC-AUC`, `Δ F1`, and `Δ Assumed Cost` all span zero—indicating substantial sampling uncertainty. Only the **Precision gain (`+10.85 pp`, 95% CI `[+4.00 pp, +17.88 pp]`)** excludes zero, largely reflecting V2's stricter `0.50` threshold vs. V1's `0.15`.

---

## 6. Error Analysis Summary (Historical Test Benchmark)

- **Frauds (`95`):** `74` detected by both (`77.9%`); **`3` detected by V1 `@ 0.15` only** (`Test_Row_ID` `32879`, `46463`, `47671`; amounts `$2.22–$3.79`); **`0` detected by V2 `@ 0.50` only**; **`18` missed by both** (`14/18` assigned `< 0.01` probability by both models).
- **False Positives (`18` total unique):** `3` flagged by both; **`13` flagged by V1 `@ 0.15` only** (`median V1_Prob = 0.2778`, `Amount median = $1.00`, all cleared by V2 `< 0.41`); **`2` flagged by V2 `@ 0.50` only** (`$0.77` and `$25,691.16` with extreme PCA outliers).
- **Small-Transaction & Segment Findings:** All `3` V2-only missed frauds fall in the smallest quartile `Q1 ($0.00–$5.49)` (`Recall: 0.7727` V1 vs. `0.7045` V2), where V2 eliminates `7/9` false alarms (`Precision: 0.7907 -> 0.9394`). Both models score `100%` Precision and Recall in `Q3 ($21.59–$76.50)` and `70.0%` (`14/20`) Recall in the `>$200` tail.
- **Root Error Pattern:** Shared FNs lack the strong anonymized PCA shift seen in caught frauds (`median |V14| = 0.99` vs. `7.10`, `|V17| = 0.79` vs. `5.41`, `|V12| = 0.61` vs. `6.15`).

---

## 7. SHAP Attribution Comparison (Non-Causal, Anonymized PCA Features)

- **Version 1 (Phase 7 `Inner_Val`, `30` raw features):** Top 5 = `V14` (`20.04%`), `V4` (`12.89%`), `V12` (`12.03%`), `V10` (`8.57%`), `V11` (`6.97%`).
- **Version 2 (`5,000`-row dev sample, `33` engineered features):** Top 5 = `V14` (`23.66%`), `V4` (`11.11%`), `V10` (`10.99%`), `V12` (`9.96%`), `V3` (`4.66%`), with `V11` at #6 (`4.57%`).
- **Engineered Feature Contributions:** `Time_day_sin` (`1.56%`, Rank 14), `Time_day_cos` (`0.73%`, Rank 26), and `Amount_log` (`0.25%`, Rank 33), alongside `Amount` (`1.99%`, Rank 10) and `Time` (`1.14%`, Rank 19).
- **Methodological Caution:** `V1–V28` are anonymized PCA components whose domain meanings are unknown, and V1 (`30` features, `Inner_Val`) vs. V2 (`33` features, dev sample) differ in feature space and evaluation sample. SHAP attributions measure statistical model reliance, **not** causal fraud drivers.

---

## 8. Robustness & Readiness Assessment

- **Determinism & Input Guardrails:** Both models are deterministic (`0.0` repeat shift); V2's `Pipeline` guarantees `0.0` shift under reversed column order, and both `src/input_validator.py` and `src/v2_preprocessing.py` reject `NaN`, `Inf`, negative `Amount`, and target leakage (`Class`).
- **Stress Perturbations (`500`-row historical test sample):** Extreme `Amount` overrides (`$0`, `$10k`, `$50k`) caused `0` classification flips in either model (`mean |Δprob| <= 0.0025`). Moderate PCA Gaussian noise (`0.50σ` across `V1–V28`) caused `2/500` flips in V2 (`mean |Δprob| = 0.0055`) vs. `6/500` in V1 (`mean |Δprob| = 0.0084`).
- **Dataset & Drift Limitations:** Built on a 48-hour September 2013 European dataset with anonymized PCA projections; lacks customer/card behavioral velocity (e.g., 1h/24h transaction counts & spend ratios), merchant category/MCC, device/IP intelligence, and multi-month chronological splits to measure temporal concept drift. Neither model is production-ready without prospective validation.

---

## 9. Business Interpretation: Two Operational Approaches

- **Approach A — Fraud-Capture-Oriented (Favors Higher Recall):** Aligns with **Version 1 XGBoost `@ 0.15`** (`Recall = 0.8105`, `77` frauds caught, `16` FPs, `$45,800` assumed cost under `$50 FP / $2,500 FN`). Appropriate when missed fraud losses far outweigh manual/OTP review overhead, and `~16` alerts per `56,746` transactions (`0.028%` FPR) is operationally tolerable.
- **Approach B — False-Alarm-Reduction-Oriented (Favors Higher Precision & F1):** Aligns with **Version 2 LightGBM `@ 0.50`** (`Precision = 0.9367`, `F1 = 0.8506`, only `5` FPs, `74` frauds caught, `$52,750` assumed cost). Appropriate when analyst capacity or customer friction from false declines is expensive (cutting false alarms by `68.8%` vs. V1 `@ 0.15`). *(Note: if Version 2's threshold were tuned in an independent future study toward `0.20` for higher recall, OOF results suggest it could recover recall while keeping low FPs, though any threshold change requires fresh unseen validation.)*

---

## 10. Final Evidence-Based Conclusion

Neither model dominates across every criterion on the `95`-fraud historical test benchmark:
- **Where Version 2 LightGBM (`engineered_33`, Trial #11) performs better:** Higher overall ranking quality (`Test PR-AUC = 0.8252` vs. `0.8186`, `ROC-AUC = 0.9764` vs. `0.9743`; `5-fold CV = 0.8553 ± 0.0364`, `Unbiased 5×3 Nested CV = 0.8501 ± 0.0337`), decisively higher test Precision (`0.9367` vs. `0.8280`, `68.8%` fewer false alarms `5` vs. `16`), higher `F1` (`0.8506` vs. `0.8191`), `0` flips under extreme amounts and fewer flips under `0.50σ` PCA noise (`2/500` vs. `6/500`), faster inference (`0.19s` vs. `0.27s`), and full `226,980`-row pipeline reproducibility.
- **Where Version 1 XGBoost (`original_30`, `@ 0.15`) performs better:** Higher historical test Recall (`0.8105` vs. `0.7789`, catching `3` micro-amount frauds missed by V2 `@ 0.50`) and lower assumed hypothetical cost (`$45,800` vs. `$52,750`) under the `50:1` FN-to-FP cost ratio—driven primarily by its `0.15` vs. `0.50` operating threshold (at common `0.50`, V1 caught `75` with `7` FPs vs. V2's `74` with `5` FPs).
- **Pre-Production Evidence Required:** Both models show overlapping 95% bootstrap intervals across `PR-AUC`, `F1`, and `Assumed Cost` on the `95`-fraud, previously inspected historical benchmark. Before any live deployment decision, the system requires **multi-month chronological out-of-time validation**, **cardholder/merchant velocity and device features**, **domain-calibrated chargeback and review cost parameters**, and **live drift/calibration monitoring**.

---

## 11. Step 8.5.13 Final Dual-Model Retention & Registry Links

Per Step 8.5.13 ([FINAL_MODEL_SELECTION_REPORT.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/FINAL_MODEL_SELECTION_REPORT.md) and [MODEL_REGISTRY.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/MODEL_REGISTRY.md)):
- **Version 1 (`Tuned XGBoost`, `@ 0.15`)** is retained at `artifacts/models/final_fraud_model.pkl` as the **Primary Reference & Fraud-Capture-Oriented Baseline**.
- **Version 2 (`Tuned LightGBM` Trial #11, `@ 0.50`)** is retained at `artifacts/models/version_2/final_lightgbm_model.pkl` as the **Alternative High-Precision Candidate**.
- **Machine-Readable Registry:** [model_registry.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/models/model_registry.json) | **Next Engineering Gates:** [NEXT_PHASE_ROADMAP.md](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/NEXT_PHASE_ROADMAP.md).

