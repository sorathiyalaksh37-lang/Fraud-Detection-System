"""
Complete Phase 6.15 Execution - Part 2
Risk Analysis and Visualizations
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
print("PHASE 6.15 - PART 2: RISK ANALYSIS AND VISUALIZATIONS")
print("="*80)

# Load the risk dataset we just created
output_dir = Path("reports/model_evaluation/risk_analysis")
plots_dir = Path("reports/model_evaluation/plots")
plots_dir.mkdir(parents=True, exist_ok=True)

risk_df = pd.read_csv(output_dir / "validation_risk_dataset.csv")
print(f"\n✓ Loaded risk dataset: {len(risk_df):,} transactions")

# ==============================================================================
# STEP 5: RISK DISTRIBUTION ANALYSIS
# ==============================================================================

print("\n" + "="*80)
print("Step 5: Risk Distribution Analysis")
print("="*80)

risk_distribution = risk_df['Risk_Level'].value_counts().sort_index()
risk_percentages = (risk_distribution / len(risk_df) * 100)

risk_dist_summary = pd.DataFrame({
    'Risk_Level': risk_distribution.index,
    'Transaction_Count': risk_distribution.values,
    'Percentage': risk_percentages.values
})

print("\nRisk Distribution Summary:")
print(risk_dist_summary.to_string(index=False))
print(f"\nTotal: {risk_distribution.sum():,} transactions (100.00%)")

# Save CSV
risk_dist_summary.to_csv(output_dir / "risk_distribution.csv", index=False)
print(f"✓ Saved: risk_distribution.csv")

# Visualize
fig, axes = plt.subplots(1, 2, figsize=(14, 5))
colors = ['green', 'orange', 'red']

# Bar chart
axes[0].bar(risk_dist_summary['Risk_Level'], risk_dist_summary['Transaction_Count'],
           color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)
axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')
axes[0].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')
axes[0].set_title('Transaction Count by Risk Level', fontsize=14, fontweight='bold')
axes[0].grid(axis='y', alpha=0.3)

for i, (level, count, pct) in enumerate(zip(risk_dist_summary['Risk_Level'],
                                             risk_dist_summary['Transaction_Count'],
                                             risk_dist_summary['Percentage'])):
    axes[0].text(i, count, f"{count:,}\\n({pct:.2f}%)",
                ha='center', va='bottom', fontsize=10, fontweight='bold')

# Pie chart
axes[1].pie(risk_dist_summary['Transaction_Count'], labels=risk_dist_summary['Risk_Level'],
           autopct='%1.2f%%', colors=colors, startangle=90,
           wedgeprops={'edgecolor': 'black', 'linewidth': 1.5})
axes[1].set_title('Risk Level Distribution', fontsize=14, fontweight='bold')

plt.tight_layout()
plt.savefig(plots_dir / 'risk_distribution.png', dpi=150, bbox_inches='tight')
plt.close()
print(f"✓ Saved visualization: risk_distribution.png")

# ==============================================================================
# STEP 6: FRAUD VS GENUINE RISK ANALYSIS
# ==============================================================================

print("\n" + "="*80)
print("Step 6: Fraud vs Genuine Risk Analysis")
print("="*80)

# Create cross-tabulation
fraud_vs_risk = pd.crosstab(
    risk_df['Risk_Level'],
    risk_df['Actual_Label'],
    margins=True,
    margins_name='Total'
)

print("\nFraud vs Genuine Distribution:")
print(fraud_vs_risk)

# Detailed breakdown
risk_breakdown = risk_df.groupby(['Risk_Level', 'Actual_Label']).size().unstack(fill_value=0)
risk_breakdown['Total'] = risk_breakdown.sum(axis=1)
risk_breakdown['Fraud_Percentage'] = (risk_breakdown['Fraud'] / risk_breakdown['Total'] * 100)
risk_breakdown['Genuine_Percentage'] = (risk_breakdown['Genuine'] / risk_breakdown['Total'] * 100)

print(f"\nDetailed Risk Breakdown:")
print(risk_breakdown)

# Save CSV
risk_breakdown.to_csv(output_dir / "fraud_vs_genuine_by_risk.csv")
print(f"✓ Saved: fraud_vs_genuine_by_risk.csv")

# Visualize
fig, axes = plt.subplots(1, 2, figsize=(15, 5))

risk_levels = ['Low Risk', 'Medium Risk', 'High Risk']
genuine_counts = [risk_breakdown.loc[level, 'Genuine'] if level in risk_breakdown.index else 0
                  for level in risk_levels]
fraud_counts = [risk_breakdown.loc[level, 'Fraud'] if level in risk_breakdown.index else 0
                for level in risk_levels]

# Stacked bar chart
x = np.arange(len(risk_levels))
width = 0.6
axes[0].bar(x, genuine_counts, width, label='Genuine', color='steelblue', alpha=0.8)
axes[0].bar(x, fraud_counts, width, bottom=genuine_counts, label='Fraud', color='crimson', alpha=0.8)
axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')
axes[0].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')
axes[0].set_title('Fraud vs Genuine by Risk Level (Stacked)', fontsize=14, fontweight='bold')
axes[0].set_xticks(x)
axes[0].set_xticklabels(risk_levels)
axes[0].legend()
axes[0].grid(axis='y', alpha=0.3)

# Grouped bar chart
width = 0.35
axes[1].bar(x - width/2, genuine_counts, width, label='Genuine', color='steelblue', alpha=0.8)
axes[1].bar(x + width/2, fraud_counts, width, label='Fraud', color='crimson', alpha=0.8)
axes[1].set_xlabel('Risk Level', fontsize=12, fontweight='bold')
axes[1].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')
axes[1].set_title('Fraud vs Genuine by Risk Level (Grouped)', fontsize=14, fontweight='bold')
axes[1].set_xticks(x)
axes[1].set_xticklabels(risk_levels)
axes[1].legend()
axes[1].grid(axis='y', alpha=0.3)

for i, (g, f) in enumerate(zip(genuine_counts, fraud_counts)):
    axes[1].text(i - width/2, g, f"{g:,}", ha='center', va='bottom', fontsize=9)
    axes[1].text(i + width/2, f, f"{f:,}", ha='center', va='bottom', fontsize=9,
                color='darkred', fontweight='bold')

plt.tight_layout()
plt.savefig(plots_dir / 'fraud_vs_genuine_by_risk.png', dpi=150, bbox_inches='tight')
plt.close()
print(f"✓ Saved visualization: fraud_vs_genuine_by_risk.png")

# ==============================================================================
# STEP 7: FRAUD CAPTURE ANALYSIS
# ==============================================================================

print("\n" + "="*80)
print("Step 7: Fraud Capture Analysis")
print("="*80)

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

print(f"\nFraud Capture Analysis (Total Frauds: {total_frauds}):")
print(fraud_capture_summary.to_string(index=False))

print(f"\nKey Insights:")
print(f"  Frauds in Low Risk: {fraud_by_risk['Low Risk']} ({fraud_capture_pct['Low Risk']:.2f}%)")
print(f"  Frauds in Medium + High Risk: {fraud_by_risk['Medium Risk'] + fraud_by_risk['High Risk']} "
      f"({fraud_capture_pct['Medium Risk'] + fraud_capture_pct['High Risk']:.2f}%)")

# Save CSV
fraud_capture_summary.to_csv(output_dir / "fraud_capture_analysis.csv", index=False)
print(f"✓ Saved: fraud_capture_analysis.csv")

# Visualize
fig, axes = plt.subplots(1, 2, figsize=(14, 5))
colors = ['green', 'orange', 'red']

# Bar chart
axes[0].bar(fraud_capture_summary['Risk_Level'], fraud_capture_summary['Fraud_Capture_Pct'],
           color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)
axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')
axes[0].set_ylabel('Fraud Capture Percentage (%)', fontsize=12, fontweight='bold')
axes[0].set_title('Fraud Capture Rate by Risk Level', fontsize=14, fontweight='bold')
axes[0].grid(axis='y', alpha=0.3)

for i, (level, count, pct) in enumerate(zip(fraud_capture_summary['Risk_Level'],
                                             fraud_capture_summary['Fraud_Count'],
                                             fraud_capture_summary['Fraud_Capture_Pct'])):
    axes[0].text(i, pct, f"{count}\\n({pct:.2f}%)", ha='center', va='bottom',
                fontsize=10, fontweight='bold')

# Cumulative capture
axes[1].plot(fraud_capture_summary['Risk_Level'], fraud_capture_summary['Cumulative_Capture_Pct'],
            marker='o', linewidth=2, markersize=10, color='darkred')
axes[1].fill_between(range(len(fraud_capture_summary)),
                     fraud_capture_summary['Cumulative_Capture_Pct'],
                     alpha=0.3, color='red')
axes[1].set_xlabel('Risk Level', fontsize=12, fontweight='bold')
axes[1].set_ylabel('Cumulative Fraud Capture (%)', fontsize=12, fontweight='bold')
axes[1].set_title('Cumulative Fraud Capture', fontsize=14, fontweight='bold')
axes[1].grid(axis='y', alpha=0.3)
axes[1].set_ylim([0, 105])

for i, (level, cum_pct) in enumerate(zip(fraud_capture_summary['Risk_Level'],
                                          fraud_capture_summary['Cumulative_Capture_Pct'])):
    axes[1].text(i, cum_pct + 2, f"{cum_pct:.2f}%", ha='center',
                fontsize=10, fontweight='bold')

plt.tight_layout()
plt.savefig(plots_dir / 'fraud_capture_analysis.png', dpi=150, bbox_inches='tight')
plt.close()
print(f"✓ Saved visualization: fraud_capture_analysis.png")

print("\n✓ Part 2 complete - continuing with more analyses...")
