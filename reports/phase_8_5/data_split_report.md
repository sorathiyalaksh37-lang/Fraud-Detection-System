# Step 8.5.2 – Data Splitting Strategy Report

**Notebook:** `notebooks/08_5_02_data_splitting.ipynb`  
**Audit Basis:** `reports/phase_8_5/experiment_audit_report.md` (Step 8.5.1)  
**Scope & Constraints:** Strictly no model training performed; existing Phase 3 split files (`data/processed/X_train.csv`, `y_train.csv`, `X_test.csv`, `y_test.csv`) preserved read-only without modification.

---

## 1. Dataset & Duplicate Handling Verification

| Stage | Rows | Columns | Missing Values | Genuine (`0`) | Fraud (`1`) | Fraud Rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Raw (`data/raw/creditcard.csv`) | 284,807 | 31 | 0 | 284,315 | 492 | 0.1727% |
| Exact Duplicates Removed (`keep="first"`) | 1,081 | 31 | 0 | 1,062 | 19 | 1.7576% |
| **Verified Cleaned Dataset** | **283,726** | **31** | **0** | **283,253** | **473** | **0.1667%** |

- **Feature Columns (`30`):** `Time`, `V1`–`V28`, `Amount` (all numeric; target `Class` separated cleanly into `y_clean`).
- **Post-Deduplication Feature Duplicate Check:** `0` rows in the `283,726`-row cleaned dataset share identical 30-feature signatures (confirming zero conflicting-label or remaining identical-feature rows).
- **Duplicate Handling Decision:** Remove the `1,081` exact duplicate rows prior to any splitting (`drop_duplicates(keep="first")`) to prevent identical transactions from appearing in both development and test partitions (zero duplicate leakage). This matches Phase 3 (`03_data_preprocessing.ipynb`).

---

## 2. Preservation of Existing Splits & Prior Test Exposure Disclosure

Programmatic verification against `train_test_split(..., test_size=0.20, random_state=42, stratify=y_clean)` confirmed **bit-for-bit equality (`equals() == True`)** between the reconstructed outer split and the existing Phase 3 files in `data/processed/`. Because the audit confirmed zero overlap, zero feature-hash collision, and exact prevalence preservation, the existing Development Pool and Test Set are preserved read-only for a controlled V1 vs. V2 benchmark.

| Untouched File | SHA-256 Prefix | Role |
| --- | --- | --- |
| `data/processed/X_train.csv` | `541557f30592` | Development Pool features (`226,980 × 30`) |
| `data/processed/y_train.csv` | `6b41680e15ec` | Development Pool target (`378` frauds) |
| `data/processed/X_test.csv` | `cccc075de8fb` | Locked Benchmark Test features (`56,746 × 30`) |
| `data/processed/y_test.csv` | `7f7ca8a50ed2` | Locked Benchmark Test target (`95` frauds) |

> **Prior Test Exposure Disclosure:**  
> `data/processed/X_test.csv` (`56,746` rows, `95` fraud) was **already evaluated** in Phase 6 (`06_model_evaluation.ipynb`) and Phase 8 (`08_model_robustness.ipynb`), where Version 1 `Tuned XGBoost` (`threshold=0.15`) achieved **Test PR-AUC = `0.8186`**, **ROC-AUC = `0.9743`**, **Precision = `0.8280`**, **Recall = `0.8105`** (`TP=77, FP=16, TN=56,635, FN=18`, `Hypothetical_Cost=$45,800`). Because these test results have already been examined, `X_test.csv` is **not** a blind unseen split. It is quarantined strictly for **one final controlled Version 1 vs. Version 2 comparison** at the end of Phase 8.5 and must **never** be used for feature selection, hyperparameter tuning, or threshold optimization.

---

## 3. Version 2 Validation & Threshold Selection Strategy

To address V1's single-holdout threshold variance (`76` validation frauds) and under-utilized training pool (`20%` of training frauds left out of `final_fraud_model.pkl`), V2 executes all development exclusively inside the `226,980`-row Development Pool:

1. **Model Comparison & Hyperparameter Tuning (`StratifiedKFold`, `n_splits=5`, `shuffle=True`, `random_state=42`):**
   - Evaluates candidate models inside unified `sklearn` / `imblearn` `Pipeline` objects (`src/v2_preprocessing.py`), fitting scalers, optional `SMOTE`, and fold-specific `scale_pos_weight` strictly within each fold's `181,584`-row training partition.
   - Ranks models by **mean 5-fold CV PR-AUC** and monitors **Train − CV PR-AUC gap** to control overfitting.
2. **Threshold & Risk-Tier Selection (5-Fold Out-of-Fold Probabilities):**
   - Saves 5-fold **Out-of-Fold (OOF)** predicted probabilities across all `226,980` Development Pool rows (`378` total frauds — ~5× larger minority support than V1's single `76`-fraud validation holdout).
   - Selects V2's operating threshold exclusively on OOF probabilities (minimizing hypothetical business cost `COST_FP=$50`, `COST_FN=$2,500` subject to `Precision >= 0.70`), without touching `X_test.csv`.
3. **Reference Inner Split (`80/20`, `random_state=42`):**
   - Reconstructed (`181,584` Inner Train / `45,396` Inner Val) and tagged (`Inner_Split` column) solely for V1 provenance alignment.
4. **Final V2 Refit & Single Controlled Benchmark:**
   - Refit the locked V2 pipeline once on the full `226,980`-row Development Pool, then perform **one** benchmark evaluation against V1 on `X_test.csv`.

### 5-Fold Stratified CV Breakdown (`X_train.csv` Development Pool)

| CV Fold | Train Rows | Train Fraud | Val Rows | Val Genuine | Val Fraud | Val Fraud Rate |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 181,584 | 303 | 45,396 | 45,321 | 75 | 0.1652% |
| 2 | 181,584 | 303 | 45,396 | 45,321 | 75 | 0.1652% |
| 3 | 181,584 | 302 | 45,396 | 45,320 | 76 | 0.1674% |
| 4 | 181,584 | 302 | 45,396 | 45,320 | 76 | 0.1674% |
| 5 | 181,584 | 302 | 45,396 | 45,320 | 76 | 0.1674% |

---

## 4. Class Distribution Comparison

| Split | Rows | Share of Clean (%) | Genuine (`0`) | Fraud (`1`) | Fraud Rate (%) | Imbalance Ratio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Raw Dataset (Pre-Dedup) | 284,807 | — | 284,315 | 492 | 0.1727% | 577.88 : 1 |
| Cleaned Dataset (Post-Dedup) | 283,726 | 100.00% | 283,253 | 473 | 0.1667% | 598.84 : 1 |
| Development Pool (80%) | 226,980 | 80.00% | 226,602 | 378 | 0.1665% | 599.48 : 1 |
| Inner Train Reference (64%) | 181,584 | 64.00% | 181,282 | 302 | 0.1663% | 600.27 : 1 |
| Inner Val Reference (16%) | 45,396 | 16.00% | 45,320 | 76 | 0.1674% | 596.32 : 1 |
| Locked Test Set (20%) | 56,746 | 20.00% | 56,651 | 95 | 0.1674% | 596.33 : 1 |

CSV table saved at `reports/phase_8_5/class_distribution_comparison.csv`.

---

## 5. Recorded Random Seeds & Saved Reproducible Artifacts

- **Random Seeds:** `OUTER_SPLIT_SEED = 42`, `INNER_SPLIT_SEED = 42`, `CV_SPLIT_SEED = 42` (`N_CV_FOLDS = 5`).
- **Saved Index & Config Artifacts (`artifacts/v2/splits/`):**
  - `artifacts/v2/splits/dev_split_and_cv_indices.csv` — `226,980` rows mapping `Dev_Row_ID`, `Clean_Row_ID`, `Raw_Row_ID`, `Row_Hash`, `Class`, `Inner_Split` (`train`/`val`), and `CV_Fold` (`1..5`).
  - `artifacts/v2/splits/locked_test_indices.csv` — `56,746` rows mapping `Test_Row_ID`, `Clean_Row_ID`, `Raw_Row_ID`, `Row_Hash`, and `Class`.
  - `artifacts/v2/splits/split_config.json` — seeds, feature list, split metadata, prior-evaluation disclosure, and SHA-256 verification checksums.
- **Saved Reports & Verification Plots (`reports/phase_8_5/`):**
  - `reports/phase_8_5/class_distribution_comparison.csv`
  - `reports/phase_8_5/feature_consistency_check.csv`
  - `reports/phase_8_5/plots/split_verification.png`
  - `reports/phase_8_5/plots/split_feature_consistency.png`

---

## 6. Verification Summary

| Check | Result | Evidence |
| --- | --- | --- |
| No overlap between Dev Pool and Locked Test | **PASS** | `0` shared `Clean_Row_ID`s, `0` shared `Raw_Row_ID`s, `0` shared 30-feature `Row_Hash`es |
| No overlap between Inner Train and Inner Val | **PASS** | `0` shared indices across `181,584` and `45,396` rows |
| No target leakage | **PASS** | `Class` and ID columns strictly excluded from `X_clean` (`30` numeric features only) |
| Fraud prevalence preserved | **PASS** | Max delta vs. `0.1667%` clean rate: `0.000176 pp` (Dev), `0.000703 pp` (Test), `0.001497 pp` (max CV fold) |
| Feature columns & distributions consistent | **PASS** | Identical 30 columns in exact order; `Time` and `log1p(Amount)` densities align visually and numerically |
| Existing split files untouched | **PASS** | SHA-256 checksums recorded; zero writes to `data/processed/` |
| No models trained | **PASS** | No estimator `.fit()` calls executed in Step 8.5.2 |
