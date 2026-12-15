# Step 8.5.8 – Threshold Optimization & Selection Report (Tuned LightGBM)

**Notebook:** [08_5_08_threshold_optimization.ipynb](file:///Users/lakshsorathiya/Fraud-Detection-System-1/notebooks/08_5_08_threshold_optimization.ipynb)  
**Metrics Table:** [threshold_metrics.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/threshold_metrics.csv)  
**Selected Config:** [selected_threshold_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/selected_threshold_config.json)  
**Verified OOF Predictions:** [tuned_lgbm_oof_predictions.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/tuned_lgbm_oof_predictions.csv)  
**Plots:** [precision_recall_threshold_plot.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/precision_recall_threshold_plot.png), [cost_threshold_comparison.png](file:///Users/lakshsorathiya/Fraud-Detection-System-1/reports/phase_8_5/plots/cost_threshold_comparison.png)

---

## 1. Configuration & OOF Provenance Verification

- **Model & Features:** Tuned **LightGBM** (`engineered_33`, Optuna Trial #11 frozen hyperparameters from [best_model_config.json](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/best_model_config.json)): `n_estimators=350`, `max_depth=10`, `num_leaves=31`, `learning_rate=0.11073`, `subsample=0.83660`, `colsample_bytree=0.85016`, `min_child_samples=10`, `reg_alpha=0.17219`, `reg_lambda=2.29870`, `class_weight="balanced"`.
- **Provenance Finding:** Step 8.5.5 saved baseline OOF probabilities ([out_of_fold_predictions.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/cv_results/out_of_fold_predictions.csv)), and Step 8.5.7 persisted per-outer-fold selected hyperparameters ([nested_cv_results.csv](file:///Users/lakshsorathiya/Fraud-Detection-System-1/artifacts/experiments/phase_8_5/tuning/nested_cv_results.csv)) and Trial #11 summary metrics without saving row-level tuned/nested probability arrays on disk.
- **Leakage-Safe OOF Reconstruction (Verified Exact):**
  1. **Unbiased Nested 5×3 OOF (Primary Basis):** Fitted 5 fold pipelines strictly on each outer fold's `181,584` training rows using the exact recorded `Selected_Inner_Params` from `nested_cv_results.csv` (`max abs diff` vs. Step 8.5.7 per-fold PR-AUC = `0.0`; `Nested OOF PR-AUC = 0.8471`, `ROC-AUC = 0.9727`).
  2. **Fixed Trial #11 5-Fold OOF (Corroborating Check):** Fitted 5 fold pipelines strictly on each fold's `181,584` training rows using the exact frozen Trial #11 parameters (`Mean PR-AUC = 0.8553 ± 0.0364`, `OOF PR-AUC = 0.8538`, `ROC-AUC = 0.9776` — exact match to Step 8.5.7).
- **Quarantine Check:** `data/processed/X_test.csv`, `artifacts/models/final_fraud_model.pkl`, and `artifacts/final_model_config.json` were untouched (SHA-256 verified unchanged).

> **Note on Metrics:** `PR-AUC` (`0.8471` Nested OOF / `0.8538` Trial #11 OOF) and `ROC-AUC` (`0.9727` / `0.9776`) are strictly **threshold-independent** ranking metrics and do not change across operating thresholds.

---

## 2. Threshold Evaluation (`226,980` Dev Rows, `378` Frauds)

**Hypothetical Cost Assumptions:** `COST_FP = $50` per false alarm, `COST_FN = $2,500` per missed fraud (`Assumed_Total_Cost = 50 × FP + 2500 × FN`), evaluated with a minimum precision constraint of **`Precision >= 0.70`**.

### A. Primary Unbiased Basis: Nested 5×3 OOF Probabilities

| Threshold | TP | FP | TN | FN | Precision | Recall | F1 | Specificity | FPR | FNR | Assumed Cost | Precision `>= 0.70`? |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `0.05` | 328 | 557 | 226,045 | 50 | `0.3706` | `0.8677` | `0.5194` | `0.99754` | `0.00246` | `0.1323` | `\$152,850` | No |
| `0.10` | 324 | 296 | 226,306 | 54 | `0.5226` | `0.8571` | `0.6493` | `0.99869` | `0.00131` | `0.1429` | `\$149,800` | No |
| `0.15` | 323 | 221 | 226,381 | 55 | `0.5938` | `0.8545` | `0.7007` | `0.99902` | `0.00098` | `0.1455` | `\$148,550` | No |
| `0.20` | 322 | 174 | 226,428 | 56 | `0.6492` | `0.8519` | `0.7368` | `0.99923` | `0.00077` | `0.1481` | `\$148,700` | No |
| `0.30` | 320 | 120 | 226,482 | 58 | `0.7273` | `0.8466` | `0.7824` | `0.99947` | `0.00053` | `0.1534` | `\$151,000` | Yes |
| **`0.50`** | **319** | **70** | **226,532** | **59** | **`0.8201`** | **`0.8439`** | **`0.8318`** | **`0.99969`** | **`0.00031`** | **`0.1561`** | **`\$151,000`** | **Yes (Selected)** |
| `0.75` | 317 | 42 | 226,560 | 61 | `0.8830` | `0.8386` | `0.8602` | `0.99981` | `0.00019` | `0.1614` | `\$154,600` | Yes |

### B. Corroborating Check: Fixed Trial #11 5-Fold OOF Probabilities

| Threshold | TP | FP | TN | FN | Precision | Recall | F1 | Specificity | FPR | FNR | Assumed Cost | Precision `>= 0.70`? |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `0.05` | 319 | 83 | 226,519 | 59 | `0.7935` | `0.8439` | `0.8179` | `0.99963` | `0.00037` | `0.1561` | `\$151,650` | Yes |
| `0.10` | 319 | 64 | 226,538 | 59 | `0.8329` | `0.8439` | `0.8384` | `0.99972` | `0.00028` | `0.1561` | `\$150,700` | Yes |
| `0.15` | 319 | 54 | 226,548 | 59 | `0.8552` | `0.8439` | `0.8495` | `0.99976` | `0.00024` | `0.1561` | `\$150,200` | Yes |
| `0.20` | 319 | 46 | 226,556 | 59 | `0.8740` | `0.8439` | `0.8587` | `0.99980` | `0.00020` | `0.1561` | `\$149,800` | Yes |
| `0.30` | 318 | 38 | 226,564 | 60 | `0.8933` | `0.8413` | `0.8665` | `0.99983` | `0.00017` | `0.1587` | `\$151,900` | Yes |
| `0.50` | 315 | 33 | 226,569 | 63 | `0.9052` | `0.8333` | `0.8678` | `0.99985` | `0.00015` | `0.1667` | `\$159,150` | Yes |
| `0.75` | 313 | 23 | 226,579 | 65 | `0.9315` | `0.8280` | `0.8768` | `0.99990` | `0.00010` | `0.1720` | `\$163,650` | Yes |

---

## 3. Selected Operating Threshold & Rationale

**Selected Candidate Threshold:** **`0.50`** (on unbiased Nested 5×3 OOF, minimizing assumed operational cost subject to `Precision >= 0.70`, breaking ties by highest `F1`).

### Why `0.50` Was Selected Over Alternatives (Not Assumed by Default)
1. **Why not `0.05`–`0.20`?** On unbiased Nested OOF, thresholds `0.05`–`0.20` fail the `Precision >= 0.70` gate (`Precision = 0.3706` to `0.6492`, generating `174`–`557` false alarms vs. `70` at `0.50`), with `0.05` even costing more (`\$152,850`) than `0.50` (`\$151,000`) due to `\$27,850` in false-alarm investigation workload.
2. **Why `0.50` over `0.30`?** Both `0.30` and `0.50` tie at the lowest eligible Nested OOF cost (**`\$151,000`**), but `0.50` cuts false alarms by **`41.7%` (`120 -> 70`)**, improves Precision **`0.7273 -> 0.8201` (`+0.0928`)**, and raises F1 **`0.7824 -> 0.8318` (`+0.0494`)** while losing only `1` marginal fraud (`320 -> 319`). Across the 5 individual outer folds at `0.50`, Precision remains consistently `>= 0.7391` (`0.7391`–`0.9242`) and Recall ranges from `0.7763` (Fold 3) to `0.8947` (Fold 4).
3. **Why not `0.75`?** Although `0.75` raises Precision to `0.8830` (`42` FPs), catching `2` fewer frauds (`319 -> 317`) adds `\$5,000` in assumed FN losses against `\$1,400` saved in FP review (`+\$3,600` net cost increase to `\$154,600`).
4. **Trial #11 Calibration Sensitivity Note:** Because Trial #11 (`num_leaves=31, min_child_samples=10, lr=0.1107`) produces sharper probability margins than the more regularized nested inner fits, `0.20` minimizes assumed cost (`\$149,800`, `Precision=0.8740, Recall=0.8439`) on Trial #11 OOF specifically, whereas `0.50` achieves `Precision=0.9052, Recall=0.8333, F1=0.8678` (`33` FPs, `63` FNs, `\$159,150`). Selecting `0.50` from the unbiased Nested OOF curve protects Precision (`>= 0.82`) against unseen-data probability shift; if higher Recall (`~0.844`) is prioritized over false-alarm margin under Trial #11's calibration, `0.20` (`8.5.8` runner-up) is documented in `selected_threshold_config.json`.
