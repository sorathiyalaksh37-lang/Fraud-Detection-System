# Exploratory Data Analysis – Financial Fraud Detection

## 1. Dataset Overview
The Credit Card Fraud Detection dataset (`data/raw/creditcard.csv`) contains **284,807** transactions and **31** columns, including **30** numerical input features (`Time`, `V1`–`V28`, `Amount`) and **1** binary target variable (`Class`: `0` = Genuine, `1` = Fraud). After identifying and removing **1,081** exact duplicate rows, the analysis dataset contains **283,726** records.

## 2. Data Quality
| Check | Result | Interpretation |
| --- | --- | --- |
| Missing values | `0` (`0.0%`) | No missing-value imputation required |
| Exact duplicate rows | `1,081` (`0.3796%`) | `1,062` Genuine + `19` Fraud |
| Rows after deduplication | `283,726` | Raw CSV preserved unchanged |
| Columns | `31` | `30` input features + `Class` target |

> **Note:** In production banking systems, identical feature values do not automatically indicate duplicate transactions—transaction IDs and business rules would be required. For this benchmark dataset, deduplication prevents repeated records from leaking across train/test splits and distorting evaluation.

## 3. Class Distribution
After deduplication:
- **Genuine (`Class = 0`):** `283,253` transactions (`99.8333%`)
- **Fraud (`Class = 1`):** `473` transactions (`0.1667%`)

Because ~99.83% of transactions are genuine, a trivial all-zero classifier would reach ~99.83% accuracy while catching 0% of fraud. Evaluation must prioritize **Recall**, **Precision**, **F1-score**, **PR-AUC**, and confusion matrices.

## 4. Feature Distributions (Univariate)
- **`Amount`:** Mean `88.47`, median `22.00`, 75th percentile `77.51`, max `25,691.16`, extreme positive skewness (`16.98`). Investigate `log1p(Amount)` and scaling rather than removing high-value transactions.
- **`Time`:** Ranges from `0` to `172,792` seconds (~48 hours) with two daily transaction-volume waves and near-zero skewness (`-0.04`). Represents elapsed seconds from the first transaction, not local clock time.
- **PCA Features (`V1`–`V28`):** Centered near `0`, though several components exhibit heavy tails/skewness (e.g., `V1` skew `-3.27`, `V2` skew `-4.70`).

## 5. Bivariate Analysis (Feature vs. Class)
| Metric | Genuine (`Class = 0`) | Fraud (`Class = 1`) |
| --- | --- | --- |
| `Amount` mean | `88.41` | `123.87` |
| `Amount` median | `22.00` | `9.82` |
| `Amount` max | `25,691.16` | `2,125.87` |
| `Time` mean (s) | `94,835.06` | `80,450.51` |
| `Time` median (s) | `84,711.0` | `73,408.0` |

- Fraud has a **higher mean** (`123.87` vs. `88.41`) yet a **lower median** (`9.82` vs. `22.00`), reflecting a mix of many small-value fraudulent charges and occasional higher-value ones, while extreme amounts (`> 2,500`) in this dataset are genuine.
- Several PCA features (`V1`–`V4`, `V12`, `V14`, `V17`) exhibit strong class-mean separation, though 2D scatter plots (`V1` vs. `V2`) still overlap.

## 6. Correlation Analysis
- **Multicollinearity:** `0` feature pairs exceed `|r| > 0.80`. Strongest inter-feature linear correlations are `V2` & `Amount` (`-0.5334`), `Time` & `V3` (`-0.4221`), and `V7` & `Amount` (`+0.4004`).
- **Strongest correlations with `Class`:**
  - Negative: `V17` (`-0.3135`), `V14` (`-0.2934`), `V12` (`-0.2507`), `V10` (`-0.2070`), `V16` (`-0.1872`)
  - Positive: `V11` (`+0.1491`), `V4` (`+0.1293`), `V2` (`+0.0846`)
- **Decision:** Retain all 30 input features initially and evaluate feature importance via model validation (near-zero Pearson correlation does not preclude non-linear predictive signal).

## 7. Key Challenges
- Extreme class imbalance (`0.1667%` fraud).
- Heavily right-skewed `Amount` distribution.
- Asymmetric business costs of False Negatives vs. False Positives.
- Anonymized PCA features (`V1`–`V28`) limit direct domain interpretability.
- Historical September 2013 transaction patterns may drift over time.

## 8. Preprocessing Plan for Phase 3
1. **Preserve raw data:** Keep `data/raw/creditcard.csv` untouched; write processed outputs under `data/processed/`.
2. **Separate features and target:** Inputs `Time`, `V1`–`V28`, `Amount`; target `Class`.
3. **Splitting strategy:** Use a stratified train-test split to preserve fraud ratio, and consider a chronological validation experiment using `Time` to test temporal generalization.
4. **Feature scaling & transforms:** Fit scalers only on training data; compare scaling methods and `log1p(Amount)` transformation.
5. **Imbalance handling:** Evaluate class weights and training-only resampling strategies (e.g., SMOTE) without touching validation/test partitions.
6. **Prevent data leakage:** Keep the test set isolated until final evaluation.

## 9. Conclusion
EDA confirms an imbalanced binary classification problem with zero missing values, `1,081` exact duplicates removed for clean benchmarking, heavily skewed transaction amounts, and clear distributional differences across multiple PCA features. Model development in subsequent phases should optimize and report **PR-AUC**, **Recall**, **Precision**, **F1-score**, and **confusion matrices** rather than accuracy alone.
