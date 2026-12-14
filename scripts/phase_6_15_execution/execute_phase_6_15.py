"""
Execute Phase 6.15 risk-based classification analysis
"""

import sys
import os
import warnings
warnings.filterwarnings('ignore')

# Change to project directory
os.chdir('/Users/lakshsorathiya/Fraud-Detection-System-2')

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
import joblib
from sklearn.metrics import confusion_matrix

# Set plotting style
plt.style.use('seaborn-v0_8-darkgrid')
sns.set_palette("husl")

# Project paths
project_root = Path.cwd()
processed_dir = project_root / "data" / "processed"
models_dir = project_root / "artifacts" / "models"
eval_reports_dir = project_root / "reports" / "model_evaluation"
plots_dir = eval_reports_dir / "plots"

# Ensure directories exist
plots_dir.mkdir(parents=True, exist_ok=True)

print("="*80)
print("PHASE 6.15 - RISK-BASED FRAUD CLASSIFICATION")
print("="*80)
print("\nLoading data and model...")

# Load validation data
X_val_orig = pd.read_csv(processed_dir / "X_val_orig.csv")
y_val_orig = pd.read_csv(processed_dir / "y_val_orig.csv")["Class"]

# Load XGBoost model
xgb_model = joblib.load(models_dir / "xgboost_tuned.pkl")

# Generate validation probabilities
print(f"\nValidation dataset: {len(y_val_orig):,} transactions")
print(f"  Genuine: {(y_val_orig == 0).sum():,}")
print(f"  Fraud: {(y_val_orig == 1).sum():,}")

xgb_val_prob = xgb_model.predict_proba(X_val_orig)[:, 1]
print(f"\nXGBoost validation probabilities generated")
print(f"  Min: {xgb_val_prob.min():.6f}")
print(f"  Max: {xgb_val_prob.max():.6f}")
print(f"  Mean: {xgb_val_prob.mean():.6f}")

# =============================================================================
# EXECUTE PHASE 6.15 ANALYSIS
# =============================================================================

# Step 1: Risk classification function
def classify_risk(fraud_probability, low_threshold=0.15, high_threshold=0.75):
    if fraud_probability is None or np.isnan(fraud_probability):
        return "Invalid"
    if fraud_probability < 0 or fraud_probability > 1:
        return "Invalid"
    if fraud_probability < low_threshold:
        return "Low Risk"
    elif fraud_probability < high_threshold:
        return "Medium Risk"
    else:
        return "High Risk"

print("\n✅ Risk classification function created")

# Step 2: Generate risk dataset
risk_df = pd.DataFrame({
    'Actual_Class': y_val_orig.values,
    'Fraud_Probability': xgb_val_prob,
})
risk_df['Risk_Level'] = risk_df['Fraud_Probability'].apply(classify_risk)
risk_df['Actual_Label'] = risk_df['Actual_Class'].map({0: 'Genuine', 1: 'Fraud'})

print(f"\n✅ Risk dataset created: {len(risk_df):,} rows")
print(f"\nRisk level distribution:")
print(risk_df['Risk_Level'].value_counts().sort_index())

# Step 3: Risk distribution analysis
risk_distribution = risk_df['Risk_Level'].value_counts().sort_index()
risk_percentages = (risk_distribution / len(risk_df) * 100)

risk_dist_summary = pd.DataFrame({
    'Risk_Level': risk_distribution.index,
    'Transaction_Count': risk_distribution.values,
    'Percentage': risk_percentages.values
})

print("\n" + "="*80)
print("RISK DISTRIBUTION SUMMARY")
print("="*80)
print(risk_dist_summary.to_string(index=False))

# Step 4: Fraud vs Genuine analysis
risk_breakdown = risk_df.groupby(['Risk_Level', 'Actual_Label']).size().unstack(fill_value=0)
risk_breakdown['Total'] = risk_breakdown.sum(axis=1)
risk_breakdown['Fraud_Percentage'] = (risk_breakdown['Fraud'] / risk_breakdown['Total'] * 100)
risk_breakdown['Genuine_Percentage'] = (risk_breakdown['Genuine'] / risk_breakdown['Total'] * 100)

print("\n" + "="*80)
print("FRAUD vs GENUINE BY RISK LEVEL")
print("="*80)
print(risk_breakdown)

# Step 5: Fraud capture analysis
total_frauds = (risk_df['Actual_Class'] == 1).sum()
fraud_by_risk = risk_df[risk_df['Actual_Class'] == 1].groupby('Risk_Level').size()
fraud_by_risk = fraud_by_risk.reindex(['Low Risk', 'Medium Risk', 'High Risk'], fill_value=0)
fraud_capture_pct = (fraud_by_risk / total_frauds * 100)
fraud_capture_cumulative = fraud_capture_pct.cumsum()

fraud_capture_summary = pd.DataFrame({
    'Risk_Level': fraud_by_risk.index,
    'Fraud_Count': fraud_by_risk.values,
    'Fraud_Capture_Pct': fraud_capture_pct.values,
    'Cumulative_Capture_Pct': fraud_capture_cumulative.values
})

print("\n" + "="*80)
print(f"FRAUD CAPTURE ANALYSIS (Total Frauds: {total_frauds})")
print("="*80)
print(fraud_capture_summary.to_string(index=False))

# Step 6: Risk-level metrics
risk_metrics = []
for risk_level in ['Low Risk', 'Medium Risk', 'High Risk']:
    subset = risk_df[risk_df['Risk_Level'] == risk_level]
    total_txns = len(subset)
    fraud_txns = (subset['Actual_Class'] == 1).sum()
    genuine_txns = (subset['Actual_Class'] == 0).sum()
    fraud_rate = (fraud_txns / total_txns * 100) if total_txns > 0 else 0
    genuine_rate = (genuine_txns / total_txns * 100) if total_txns > 0 else 0
    
    risk_metrics.append({
        'Risk_Level': risk_level,
        'Total_Transactions': total_txns,
        'Fraud_Count': fraud_txns,
        'Genuine_Count': genuine_txns,
        'Fraud_Rate_Pct': fraud_rate,
        'Genuine_Rate_Pct': genuine_rate
    })

risk_metrics_df = pd.DataFrame(risk_metrics)

print("\n" + "="*80)
print("RISK-LEVEL FRAUD RATE ANALYSIS")
print("="*80)
print(risk_metrics_df.to_string(index=False))

# Step 7: Analyze each risk category
low_risk_df = risk_df[risk_df['Risk_Level'] == 'Low Risk'].copy()
medium_risk_df = risk_df[risk_df['Risk_Level'] == 'Medium Risk'].copy()
high_risk_df = risk_df[risk_df['Risk_Level'] == 'High Risk'].copy()

total_low = len(low_risk_df)
genuine_low = (low_risk_df['Actual_Class'] == 0).sum()
fraud_low = (low_risk_df['Actual_Class'] == 1).sum()
fraud_rate_low = (fraud_low / total_low * 100) if total_low > 0 else 0

total_medium = len(medium_risk_df)
genuine_medium = (medium_risk_df['Actual_Class'] == 0).sum()
fraud_medium = (medium_risk_df['Actual_Class'] == 1).sum()
fraud_rate_medium = (fraud_medium / total_medium * 100) if total_medium > 0 else 0

total_high = len(high_risk_df)
genuine_high = (high_risk_df['Actual_Class'] == 0).sum()
fraud_high = (high_risk_df['Actual_Class'] == 1).sum()
precision_high = (fraud_high / total_high * 100) if total_high > 0 else 0

print("\n" + "="*80)
print("DETAILED RISK CATEGORY ANALYSIS")
print("="*80)
print(f"\nLow Risk (< 0.15):")
print(f"  Total: {total_low:,}, Genuine: {genuine_low:,}, Fraud: {fraud_low}, Rate: {fraud_rate_low:.6f}%")
print(f"\nMedium Risk (0.15 - 0.75):")
print(f"  Total: {total_medium:,}, Genuine: {genuine_medium:,}, Fraud: {fraud_medium}, Rate: {fraud_rate_medium:.4f}%")
print(f"\nHigh Risk (≥ 0.75):")
print(f"  Total: {total_high:,}, Genuine: {genuine_high:,}, Fraud: {fraud_high}, Precision: {precision_high:.2f}%")

# Step 8: Business cost analysis
COST_FP = 50.0
COST_FN = 2500.0
COST_VERIFICATION = 5.0

risk_cost_analysis = []
for risk_level in ['Low Risk', 'Medium Risk', 'High Risk']:
    subset = risk_df[risk_df['Risk_Level'] == risk_level]
    total_txns = len(subset)
    fraud_txns = (subset['Actual_Class'] == 1).sum()
    genuine_txns = (subset['Actual_Class'] == 0).sum()
    
    if risk_level == 'Low Risk':
        fn_cost = fraud_txns * COST_FN
        fp_cost = 0
        verification_cost = 0
        total_cost = fn_cost
        action = "Auto-approve"
    elif risk_level == 'Medium Risk':
        verification_cost = total_txns * COST_VERIFICATION
        fn_cost = 0
        fp_cost = 0
        total_cost = verification_cost
        action = "Verification"
    else:
        fp_cost = genuine_txns * COST_FP
        fn_cost = 0
        verification_cost = 0
        total_cost = fp_cost
        action = "Block"
    
    risk_cost_analysis.append({
        'Risk_Level': risk_level,
        'Action': action,
        'Total_Transactions': total_txns,
        'Total_Cost': total_cost
    })

risk_cost_df = pd.DataFrame(risk_cost_analysis)
total_risk_based_cost = risk_cost_df['Total_Cost'].sum()

print("\n" + "="*80)
print("RISK-BASED COST ANALYSIS (HYPOTHETICAL)")
print("="*80)
print(risk_cost_df.to_string(index=False))
print(f"\nTotal Risk-Based Cost: ${total_risk_based_cost:,.2f}")

# Save reports
risk_analysis_dir = eval_reports_dir / "risk_analysis"
risk_analysis_dir.mkdir(parents=True, exist_ok=True)

risk_dist_summary.to_csv(risk_analysis_dir / "risk_distribution.csv", index=False)
risk_breakdown.to_csv(risk_analysis_dir / "fraud_vs_genuine_by_risk.csv")
fraud_capture_summary.to_csv(risk_analysis_dir / "fraud_capture_analysis.csv", index=False)
risk_metrics_df.to_csv(risk_analysis_dir / "risk_level_metrics.csv", index=False)
risk_cost_df.to_csv(risk_analysis_dir / "risk_based_cost_analysis.csv", index=False)

print("\n" + "="*80)
print("✅ ALL REPORTS SAVED")
print("="*80)
print(f"Reports directory: {risk_analysis_dir}")
print("\n" + "="*80)
print("🎉 PHASE 6.15 EXECUTION COMPLETE")
print("="*80)
