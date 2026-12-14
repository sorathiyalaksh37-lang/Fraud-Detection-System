"""
Complete Phase 6.15 Execution - Part 3
Risk-Level Metrics, Visualizations, and Business Cost Analysis
"""

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
import warnings
warnings.filterwarnings('ignore')

# Set style
plt.style.use('seaborn-v0_8-darkgrid')
sns.set_palette("husl")

print("="*80)
print("PHASE 6.15 - PART 3: DETAILED RISK ANALYSIS")
print("="*80)

# Load data
output_dir = Path("reports/model_evaluation/risk_analysis")
plots_dir = Path("reports/model_evaluation/plots")

risk_df = pd.read_csv(output_dir / "validation_risk_dataset.csv")
print(f"\n✓ Loaded risk dataset: {len(risk_df):,} transactions")

# ==============================================================================
# STEP 8: RISK-LEVEL PRECISION AND FRAUD RATE
# ==============================================================================

print("\n" + "="*80)
print("Step 8: Risk-Level Precision and Fraud Rate")
print("="*80)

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

print("\nRisk-Level Metrics:")
print(risk_metrics_df.to_string(index=False))

# Save CSV
risk_metrics_df.to_csv(output_dir / "risk_level_metrics.csv", index=False)
print(f"✓ Saved: risk_level_metrics.csv")

# Visualize fraud rates
fig, ax = plt.subplots(figsize=(10, 6))
colors = ['green', 'orange', 'red']
bars = ax.bar(risk_metrics_df['Risk_Level'], risk_metrics_df['Fraud_Rate_Pct'],
              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)

ax.set_xlabel('Risk Level', fontsize=12, fontweight='bold')
ax.set_ylabel('Fraud Rate (%)', fontsize=12, fontweight='bold')
ax.set_title('Actual Fraud Rate by Risk Level', fontsize=14, fontweight='bold')
ax.grid(axis='y', alpha=0.3)

for i, (level, rate, fraud_count, total) in enumerate(zip(
    risk_metrics_df['Risk_Level'],
    risk_metrics_df['Fraud_Rate_Pct'],
    risk_metrics_df['Fraud_Count'],
    risk_metrics_df['Total_Transactions'])):
    ax.text(i, rate, f"{rate:.4f}%\\n({fraud_count}/{total:,})",
           ha='center', va='bottom', fontsize=10, fontweight='bold')

plt.tight_layout()
plt.savefig(plots_dir / 'fraud_rate_by_risk.png', dpi=150, bbox_inches='tight')
plt.close()
print(f"✓ Saved visualization: fraud_rate_by_risk.png")

# ==============================================================================
# STEP 9: COMPREHENSIVE DASHBOARD
# ==============================================================================

print("\n" + "="*80)
print("Step 9: Creating Comprehensive Risk Dashboard")
print("="*80)

# Load previously saved data
risk_dist_summary = pd.read_csv(output_dir / "risk_distribution.csv")
fraud_capture_summary = pd.read_csv(output_dir / "fraud_capture_analysis.csv")
risk_breakdown = pd.read_csv(output_dir / "fraud_vs_genuine_by_risk.csv", index_col=0)

fig, axes = plt.subplots(2, 2, figsize=(16, 12))
colors = ['green', 'orange', 'red']

# Panel 1: Transaction volume
axes[0, 0].bar(risk_dist_summary['Risk_Level'], risk_dist_summary['Transaction_Count'],
              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)
axes[0, 0].set_xlabel('Risk Level', fontsize=11, fontweight='bold')
axes[0, 0].set_ylabel('Transaction Count', fontsize=11, fontweight='bold')
axes[0, 0].set_title('Transaction Volume by Risk Level', fontsize=12, fontweight='bold')
axes[0, 0].grid(axis='y', alpha=0.3)
for i, (level, count, pct) in enumerate(zip(risk_dist_summary['Risk_Level'],
                                             risk_dist_summary['Transaction_Count'],
                                             risk_dist_summary['Percentage'])):
    axes[0, 0].text(i, count, f"{count:,}\\n({pct:.2f}%)", ha='center', va='bottom', fontsize=9)

# Panel 2: Fraud vs Genuine
risk_levels = ['Low Risk', 'Medium Risk', 'High Risk']
genuine_counts = [risk_breakdown.loc[level, 'Genuine'] if level in risk_breakdown.index else 0
                  for level in risk_levels]
fraud_counts = [risk_breakdown.loc[level, 'Fraud'] if level in risk_breakdown.index else 0
                for level in risk_levels]
x = np.arange(len(risk_levels))
width = 0.35
axes[0, 1].bar(x - width/2, genuine_counts, width, label='Genuine', color='steelblue', alpha=0.8)
axes[0, 1].bar(x + width/2, fraud_counts, width, label='Fraud', color='crimson', alpha=0.8)
axes[0, 1].set_xlabel('Risk Level', fontsize=11, fontweight='bold')
axes[0, 1].set_ylabel('Count', fontsize=11, fontweight='bold')
axes[0, 1].set_title('Fraud vs Genuine by Risk Level', fontsize=12, fontweight='bold')
axes[0, 1].set_xticks(x)
axes[0, 1].set_xticklabels(risk_levels)
axes[0, 1].legend()
axes[0, 1].grid(axis='y', alpha=0.3)

# Panel 3: Fraud capture
axes[1, 0].bar(fraud_capture_summary['Risk_Level'], fraud_capture_summary['Fraud_Capture_Pct'],
              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)
axes[1, 0].set_xlabel('Risk Level', fontsize=11, fontweight='bold')
axes[1, 0].set_ylabel('Fraud Capture (%)', fontsize=11, fontweight='bold')
axes[1, 0].set_title('Fraud Capture Rate by Risk Level', fontsize=12, fontweight='bold')
axes[1, 0].grid(axis='y', alpha=0.3)
for i, (level, pct) in enumerate(zip(fraud_capture_summary['Risk_Level'],
                                     fraud_capture_summary['Fraud_Capture_Pct'])):
    axes[1, 0].text(i, pct, f"{pct:.2f}%", ha='center', va='bottom', fontsize=9, fontweight='bold')

# Panel 4: Fraud rate
axes[1, 1].bar(risk_metrics_df['Risk_Level'], risk_metrics_df['Fraud_Rate_Pct'],
              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)
axes[1, 1].set_xlabel('Risk Level', fontsize=11, fontweight='bold')
axes[1, 1].set_ylabel('Fraud Rate (%)', fontsize=11, fontweight='bold')
axes[1, 1].set_title('Actual Fraud Rate Within Each Risk Level', fontsize=12, fontweight='bold')
axes[1, 1].grid(axis='y', alpha=0.3)
for i, (level, rate) in enumerate(zip(risk_metrics_df['Risk_Level'],
                                       risk_metrics_df['Fraud_Rate_Pct'])):
    axes[1, 1].text(i, rate, f"{rate:.4f}%", ha='center', va='bottom', fontsize=9, fontweight='bold')

plt.suptitle('Risk-Based Fraud Classification - Comprehensive Overview',
            fontsize=16, fontweight='bold', y=0.995)
plt.tight_layout()
plt.savefig(plots_dir / 'risk_comprehensive_overview.png', dpi=150, bbox_inches='tight')
plt.close()
print(f"✓ Saved visualization: risk_comprehensive_overview.png")

# ==============================================================================
# STEP 10: INDIVIDUAL RISK TIER ANALYSES
# ==============================================================================

print("\n" + "="*80)
print("Step 10: Individual Risk Tier Deep Dives")
print("="*80)

# Low Risk Analysis
low_risk_df = risk_df[risk_df['Risk_Level'] == 'Low Risk'].copy()
total_low = len(low_risk_df)
genuine_low = (low_risk_df['Actual_Class'] == 0).sum()
fraud_low = (low_risk_df['Actual_Class'] == 1).sum()
fraud_rate_low = (fraud_low / total_low * 100) if total_low > 0 else 0

low_risk_summary = pd.DataFrame([{
    'Risk_Level': 'Low Risk',
    'Probability_Range': '< 0.15',
    'Total_Transactions': total_low,
    'Genuine_TrueNegatives': genuine_low,
    'Fraud_FalseNegatives': fraud_low,
    'Fraud_Rate_Pct': fraud_rate_low,
    'Min_Probability': low_risk_df['Fraud_Probability'].min(),
    'Median_Probability': low_risk_df['Fraud_Probability'].median(),
    'Max_Probability': low_risk_df['Fraud_Probability'].max(),
    'Recommended_Action': 'Auto-approve (seamless customer experience)'
}])
low_risk_summary.to_csv(output_dir / "low_risk_analysis.csv", index=False)
print(f"✓ Saved: low_risk_analysis.csv")
print(f"  Low Risk: {total_low:,} transactions, {fraud_low} frauds ({fraud_rate_low:.6f}%)")

# Medium Risk Analysis
medium_risk_df = risk_df[risk_df['Risk_Level'] == 'Medium Risk'].copy()
total_medium = len(medium_risk_df)
genuine_medium = (medium_risk_df['Actual_Class'] == 0).sum()
fraud_medium = (medium_risk_df['Actual_Class'] == 1).sum()
fraud_rate_medium = (fraud_medium / total_medium * 100) if total_medium > 0 else 0

medium_risk_summary = pd.DataFrame([{
    'Risk_Level': 'Medium Risk',
    'Probability_Range': '0.15 to < 0.75',
    'Total_Transactions': total_medium,
    'Genuine': genuine_medium,
    'Fraud': fraud_medium,
    'Fraud_Rate_Pct': fraud_rate_medium,
    'Min_Probability': medium_risk_df['Fraud_Probability'].min() if total_medium > 0 else np.nan,
    'Median_Probability': medium_risk_df['Fraud_Probability'].median() if total_medium > 0 else np.nan,
    'Max_Probability': medium_risk_df['Fraud_Probability'].max() if total_medium > 0 else np.nan,
    'Recommended_Action': 'Additional verification (SMS OTP, security questions)'
}])
medium_risk_summary.to_csv(output_dir / "medium_risk_analysis.csv", index=False)
print(f"✓ Saved: medium_risk_analysis.csv")
print(f"  Medium Risk: {total_medium:,} transactions, {fraud_medium} frauds ({fraud_rate_medium:.4f}%)")

# High Risk Analysis
high_risk_df = risk_df[risk_df['Risk_Level'] == 'High Risk'].copy()
total_high = len(high_risk_df)
genuine_high = (high_risk_df['Actual_Class'] == 0).sum()
fraud_high = (high_risk_df['Actual_Class'] == 1).sum()
precision_high = (fraud_high / total_high * 100) if total_high > 0 else 0

high_risk_summary = pd.DataFrame([{
    'Risk_Level': 'High Risk',
    'Probability_Range': '>= 0.75',
    'Total_Transactions': total_high,
    'Genuine_FalsePositives': genuine_high,
    'Fraud_TruePositives': fraud_high,
    'Precision_Pct': precision_high,
    'Min_Probability': high_risk_df['Fraud_Probability'].min() if total_high > 0 else np.nan,
    'Median_Probability': high_risk_df['Fraud_Probability'].median() if total_high > 0 else np.nan,
    'Max_Probability': high_risk_df['Fraud_Probability'].max() if total_high > 0 else np.nan,
    'Recommended_Action': 'Block transaction and flag for investigation'
}])
high_risk_summary.to_csv(output_dir / "high_risk_analysis.csv", index=False)
print(f"✓ Saved: high_risk_analysis.csv")
print(f"  High Risk: {total_high:,} transactions, {fraud_high} frauds ({precision_high:.2f}% precision)")

# ==============================================================================
# STEP 11: BUSINESS COST ANALYSIS
# ==============================================================================

print("\n" + "="*80)
print("Step 11: Risk-Based Business Cost Analysis")
print("="*80)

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
        'Fraud_Count': fraud_txns,
        'Genuine_Count': genuine_txns,
        'FN_Cost': fn_cost,
        'FP_Cost': fp_cost,
        'Verification_Cost': verification_cost,
        'Total_Cost': total_cost,
        'Cost_Per_Txn': total_cost / total_txns if total_txns > 0 else 0
    })

risk_cost_df = pd.DataFrame(risk_cost_analysis)
total_risk_based_cost = risk_cost_df['Total_Cost'].sum()

print("\nRisk-Based Cost Analysis (Hypothetical):")
print(risk_cost_df[['Risk_Level', 'Action', 'Total_Transactions', 'Total_Cost']].to_string(index=False))
print(f"\nTotal Risk-Based Cost: ${total_risk_based_cost:,.2f}")

# Save CSV
risk_cost_df.to_csv(output_dir / "risk_based_cost_analysis.csv", index=False)
print(f"✓ Saved: risk_based_cost_analysis.csv")

# Compare with single threshold
predictions_015 = (risk_df['Fraud_Probability'] >= 0.15).astype(int)
fp_015 = ((predictions_015 == 1) & (risk_df['Actual_Class'] == 0)).sum()
fn_015 = ((predictions_015 == 0) & (risk_df['Actual_Class'] == 1)).sum()
cost_single_015 = (fp_015 * COST_FP) + (fn_015 * COST_FN)

print(f"\nComparison:")
print(f"  Single threshold @ 0.15: ${cost_single_015:,.2f}")
print(f"  Risk-based workflow: ${total_risk_based_cost:,.2f}")
print(f"  Difference: ${total_risk_based_cost - cost_single_015:,.2f}")

# Visualize
fig, axes = plt.subplots(1, 2, figsize=(15, 6))
colors = ['green', 'orange', 'red']

# Cost by risk level
axes[0].bar(risk_cost_df['Risk_Level'], risk_cost_df['Total_Cost'],
           color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)
axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')
axes[0].set_ylabel('Total Cost ($)', fontsize=12, fontweight='bold')
axes[0].set_title('Cost by Risk Level', fontsize=14, fontweight='bold')
axes[0].grid(axis='y', alpha=0.3)
for i, (level, cost) in enumerate(zip(risk_cost_df['Risk_Level'], risk_cost_df['Total_Cost'])):
    axes[0].text(i, cost, f"${cost:,.0f}", ha='center', va='bottom', fontsize=10, fontweight='bold')

# Comparison
comparison_df = pd.DataFrame({
    'Approach': ['Single Threshold\\n(0.15)', 'Risk-Based\\nWorkflow'],
    'Total_Cost': [cost_single_015, total_risk_based_cost]
})
axes[1].bar(comparison_df['Approach'], comparison_df['Total_Cost'],
           color=['steelblue', 'coral'], alpha=0.7, edgecolor='black', linewidth=1.5)
axes[1].set_ylabel('Total Cost ($)', fontsize=12, fontweight='bold')
axes[1].set_title('Cost Comparison', fontsize=14, fontweight='bold')
axes[1].grid(axis='y', alpha=0.3)
for i, (approach, cost) in enumerate(zip(comparison_df['Approach'], comparison_df['Total_Cost'])):
    axes[1].text(i, cost, f"${cost:,.0f}", ha='center', va='bottom', fontsize=11, fontweight='bold')

plt.tight_layout()
plt.savefig(plots_dir / 'risk_based_cost_analysis.png', dpi=150, bbox_inches='tight')
plt.close()
print(f"✓ Saved visualization: risk_based_cost_analysis.png")

print("\n✓ Part 3 complete!")
