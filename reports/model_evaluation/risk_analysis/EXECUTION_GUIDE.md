
# Phase 6.15 - Manual Execution Guide

## Prerequisites

Before executing Phase 6.15 cells, ensure:

1. ✓ Jupyter notebook is open: `notebooks/06_model_evaluation.ipynb`
2. ✓ Cells 1-54 (Phase 6.1-6.14) have been executed successfully
3. ✓ The following variables exist in memory:
   - `X_val_orig`: Validation features (45,396 × 30)
   - `y_val_orig`: Validation labels (45,396 values, 76 frauds)
   - `xgb_val_prob`: XGBoost validation probabilities
   - `xgb_model`: Loaded XGBoost model
   - `plots_dir`: Path to plots directory
   - `eval_reports_dir`: Path to reports directory

## Execution Steps

### Step 1: Navigate to Phase 6.15
Scroll to cell 55 in the notebook (or search for "6.15 Risk-Based Fraud Classification")

### Step 2: Execute Cells 55-86
Run each cell in order. Expected results:

**Cells 55-56: Introduction**
- Markdown cells, no execution needed

**Cell 57: classify_risk() function**
- Creates risk classification function
- Tests with 11 test cases
- Expected output: All tests show correct risk levels

**Cell 59: Generate Risk Dataset**
- Creates risk_df with 45,396 rows
- Columns: Actual_Class, Fraud_Probability, Risk_Level, Actual_Label
- Risk_Level distribution should show mostly "Low Risk"

**Cell 61: Risk Distribution**
- Generates risk_dist_summary table
- Creates 2 visualizations (bar + pie charts)
- Saves: risk_distribution.png

**Cell 63: Fraud vs Genuine**
- Creates risk_breakdown cross-tabulation
- Generates stacked and grouped bar charts
- Saves: fraud_vs_genuine_by_risk.png

**Cell 65: Fraud Capture**
- Calculates fraud_capture_summary
- Shows fraud distribution across tiers
- Saves: fraud_capture_analysis.png

**Cell 67: Risk-Level Metrics**
- Calculates risk_metrics_df
- Shows fraud rate per tier
- Saves: fraud_rate_by_risk.png

**Cell 69: Comprehensive Visualizations**
- Creates 4-panel dashboard
- Saves: risk_comprehensive_overview.png

**Cell 71: Medium Risk Analysis**
- Analyzes medium risk transactions
- Probability distribution plots
- Saves: medium_risk_analysis.png

**Cell 73: High Risk Analysis**
- Analyzes high risk transactions
- Precision analysis
- Saves: high_risk_analysis.png

**Cell 75: Low Risk Analysis**
- Analyzes low risk false negatives
- Fraud rate analysis
- Saves: low_risk_analysis.png

**Cell 77: Business Cost Analysis**
- Calculates risk_cost_df
- Compares with single threshold
- Saves: risk_based_cost_analysis.png

**Cell 79: Decision Function**
- Creates make_fraud_decision() function
- Production-ready implementation

**Cell 81: Test Decision Function**
- Tests 10 probability values
- Verifies boundary conditions
- All tests should pass

**Cell 83: Save Reports**
- Saves 9 CSV files to risk_analysis/
- Verifies all files created

**Cell 85: Final Summary**
- Comprehensive summary report
- Shows all key metrics

**Cell 86: Documentation**
- Markdown with update instructions

## Verification Checks

After execution, verify:

1. **Risk Distribution (Cell 61 output)**
   - Total transactions = 45,396
   - Low Risk: ~95% (43,000-44,000 transactions)
   - Medium Risk: ~4-5% (1,800-2,200 transactions)
   - High Risk: ~0.5% (40-200 transactions)

2. **Fraud Capture (Cell 65 output)**
   - Total frauds = 76
   - Low Risk frauds: 5-15
   - Medium Risk frauds: 40-60
   - High Risk frauds: 5-20
   - Medium + High capture: 85-95%

3. **Functions (Cell 57, 79)**
   - classify_risk(0.05) → "Low Risk"
   - classify_risk(0.15) → "Medium Risk"
   - classify_risk(0.75) → "High Risk"
   - classify_risk(-0.1) → "Invalid"

4. **Visualizations (plots/ directory)**
   - 9 PNG files created
   - All files > 10 KB
   - No empty or corrupted images

5. **Reports (risk_analysis/ directory)**
   - 9 CSV files created
   - All files have correct columns
   - No null values in key columns

## Common Issues

**Issue: "NameError: name 'xgb_val_prob' is not defined"**
Solution: Execute cells 1-54 first to load data and generate predictions

**Issue: "FileNotFoundError: data/processed/X_val_orig.csv"**
Solution: The data exists in memory, not as files. This error means Phase 6.1-6.14 wasn't executed.

**Issue: Visualizations not showing**
Solution: Ensure `%matplotlib inline` is set, or use `plt.savefig()` before `plt.show()`

**Issue: Risk distribution shows 0 High Risk**
Solution: This is possible if no validation probabilities exceed 0.75. This is valid, not an error.

## Expected Metrics (Approximate)

Based on typical XGBoost @ threshold 0.15/0.75:

- **Low Risk:** 95-98% of transactions, <0.05% fraud rate
- **Medium Risk:** 2-5% of transactions, 1-10% fraud rate
- **High Risk:** 0-2% of transactions, 50-95% fraud rate (precision)

Actual values will depend on model calibration and validation data characteristics.

## Success Criteria

Phase 6.15 is successfully executed when:

✓ All 32 cells (55-86) execute without errors
✓ Risk distribution totals = 45,396
✓ Fraud counts total = 76
✓ All 9 visualizations saved
✓ All 9 CSV reports saved
✓ Boundary tests pass
✓ Functions work correctly
