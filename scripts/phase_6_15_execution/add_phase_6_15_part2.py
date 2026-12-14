"""
Script to add remaining Phase 6.15 steps (6.15.7 through 6.15.17)
"""

import json

# Read the notebook
with open('notebooks/06_model_evaluation.ipynb', 'r') as f:
    nb = json.load(f)

# New cells to add
new_cells = []

# ============================================================================
# STEP 6.15.7 - Risk-Level Precision and Fraud Rate
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "risk_precision_intro",
    "metadata": {},
    "source": [
        "## 6.15.7 Risk-Level Precision and Fraud Rate\n",
        "\n",
        "Calculate the actual fraud rate within each risk category.\n",
        "\n",
        "**Important Distinction:**\n",
        "- **Model precision at threshold 0.15**: Percentage of predictions above 0.15 that are truly fraud\n",
        "- **Fraud rate in Medium Risk category**: Percentage of transactions with prob [0.15, 0.75) that are actually fraud\n",
        "\n",
        "These are different concepts!"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "risk_precision",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.7: Risk-Level Precision and Fraud Rate\n",
        "\n",
        "# Calculate metrics for each risk level\n",
        "risk_metrics = []\n",
        "\n",
        "for risk_level in ['Low Risk', 'Medium Risk', 'High Risk']:\n",
        "    subset = risk_df[risk_df['Risk_Level'] == risk_level]\n",
        "    \n",
        "    total_txns = len(subset)\n",
        "    fraud_txns = (subset['Actual_Class'] == 1).sum()\n",
        "    genuine_txns = (subset['Actual_Class'] == 0).sum()\n",
        "    \n",
        "    fraud_rate = (fraud_txns / total_txns * 100) if total_txns > 0 else 0\n",
        "    genuine_rate = (genuine_txns / total_txns * 100) if total_txns > 0 else 0\n",
        "    \n",
        "    risk_metrics.append({\n",
        "        'Risk_Level': risk_level,\n",
        "        'Total_Transactions': total_txns,\n",
        "        'Fraud_Count': fraud_txns,\n",
        "        'Genuine_Count': genuine_txns,\n",
        "        'Fraud_Rate_Pct': fraud_rate,\n",
        "        'Genuine_Rate_Pct': genuine_rate\n",
        "    })\n",
        "\n",
        "risk_metrics_df = pd.DataFrame(risk_metrics)\n",
        "\n",
        "print(\"=\"*80)\n",
        "print(\"RISK-LEVEL FRAUD RATE ANALYSIS\")\n",
        "print(\"=\"*80)\n",
        "print(risk_metrics_df.to_string(index=False))\n",
        "\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"INTERPRETATION:\")\n",
        "print(f\"{'='*80}\")\n",
        "print(\"Fraud Rate = (Fraud Count / Total Transactions in that risk level) × 100\")\n",
        "print(\"\\nThis tells us: Of all transactions in this risk bucket, what % are actually fraud?\")\n",
        "print(\"\\nNote: This is DIFFERENT from model precision at a threshold.\")\n",
        "print(\"Model precision at 0.15 = TP / (TP + FP) for predictions ≥ 0.15\")\n",
        "print(\"Fraud rate in Medium Risk = Frauds / All txns with prob in [0.15, 0.75)\")\n",
        "\n",
        "# Visualize fraud rates\n",
        "fig, ax = plt.subplots(figsize=(10, 6))\n",
        "\n",
        "colors = ['green', 'orange', 'red']\n",
        "bars = ax.bar(risk_metrics_df['Risk_Level'], risk_metrics_df['Fraud_Rate_Pct'],\n",
        "              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)\n",
        "\n",
        "ax.set_xlabel('Risk Level', fontsize=12, fontweight='bold')\n",
        "ax.set_ylabel('Fraud Rate (%)', fontsize=12, fontweight='bold')\n",
        "ax.set_title('Actual Fraud Rate by Risk Level', fontsize=14, fontweight='bold')\n",
        "ax.grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Add value labels\n",
        "for i, (level, rate, fraud_count, total) in enumerate(zip(\n",
        "    risk_metrics_df['Risk_Level'],\n",
        "    risk_metrics_df['Fraud_Rate_Pct'],\n",
        "    risk_metrics_df['Fraud_Count'],\n",
        "    risk_metrics_df['Total_Transactions'])):\n",
        "    ax.text(i, rate, f\"{rate:.4f}%\\n({fraud_count}/{total:,})\", \n",
        "           ha='center', va='bottom', fontsize=10, fontweight='bold')\n",
        "\n",
        "plt.tight_layout()\n",
        "plt.savefig(plots_dir / 'fraud_rate_by_risk.png', dpi=150, bbox_inches='tight')\n",
        "plt.show()\n",
        "\n",
        "print(f\"\\n✅ Risk-level fraud rate analysis complete\")\n",
        "print(f\"📊 Visualization saved: {plots_dir / 'fraud_rate_by_risk.png'}\")"
    ]
})

# ============================================================================
# STEP 6.15.8 - Visualize Risk-Based Fraud Distribution
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "risk_viz_intro",
    "metadata": {},
    "source": [
        "## 6.15.8 Comprehensive Risk Visualizations\n",
        "\n",
        "Create a professional multi-panel visualization summarizing all risk-based metrics."
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "risk_viz",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.8: Comprehensive Risk Visualizations\n",
        "\n",
        "fig, axes = plt.subplots(2, 2, figsize=(16, 12))\n",
        "colors = ['green', 'orange', 'red']\n",
        "\n",
        "# Panel 1: Transaction volume by risk\n",
        "axes[0, 0].bar(risk_dist_summary['Risk_Level'], risk_dist_summary['Transaction_Count'],\n",
        "              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)\n",
        "axes[0, 0].set_xlabel('Risk Level', fontsize=11, fontweight='bold')\n",
        "axes[0, 0].set_ylabel('Transaction Count', fontsize=11, fontweight='bold')\n",
        "axes[0, 0].set_title('Transaction Volume by Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[0, 0].grid(axis='y', alpha=0.3)\n",
        "for i, (level, count, pct) in enumerate(zip(risk_dist_summary['Risk_Level'],\n",
        "                                             risk_dist_summary['Transaction_Count'],\n",
        "                                             risk_dist_summary['Percentage'])):\n",
        "    axes[0, 0].text(i, count, f\"{count:,}\\n({pct:.2f}%)\", ha='center', va='bottom', fontsize=9)\n",
        "\n",
        "# Panel 2: Fraud vs Genuine (grouped bars)\n",
        "risk_levels = ['Low Risk', 'Medium Risk', 'High Risk']\n",
        "genuine_counts = [risk_breakdown.loc[level, 'Genuine'] if level in risk_breakdown.index else 0 \n",
        "                  for level in risk_levels]\n",
        "fraud_counts = [risk_breakdown.loc[level, 'Fraud'] if level in risk_breakdown.index else 0 \n",
        "                for level in risk_levels]\n",
        "x = np.arange(len(risk_levels))\n",
        "width = 0.35\n",
        "axes[0, 1].bar(x - width/2, genuine_counts, width, label='Genuine', color='steelblue', alpha=0.8)\n",
        "axes[0, 1].bar(x + width/2, fraud_counts, width, label='Fraud', color='crimson', alpha=0.8)\n",
        "axes[0, 1].set_xlabel('Risk Level', fontsize=11, fontweight='bold')\n",
        "axes[0, 1].set_ylabel('Count', fontsize=11, fontweight='bold')\n",
        "axes[0, 1].set_title('Fraud vs Genuine by Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[0, 1].set_xticks(x)\n",
        "axes[0, 1].set_xticklabels(risk_levels)\n",
        "axes[0, 1].legend()\n",
        "axes[0, 1].grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Panel 3: Fraud capture percentage\n",
        "axes[1, 0].bar(fraud_capture_summary['Risk_Level'], fraud_capture_summary['Fraud_Capture_Pct'],\n",
        "              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)\n",
        "axes[1, 0].set_xlabel('Risk Level', fontsize=11, fontweight='bold')\n",
        "axes[1, 0].set_ylabel('Fraud Capture (%)', fontsize=11, fontweight='bold')\n",
        "axes[1, 0].set_title('Fraud Capture Rate by Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[1, 0].grid(axis='y', alpha=0.3)\n",
        "for i, (level, pct) in enumerate(zip(fraud_capture_summary['Risk_Level'],\n",
        "                                      fraud_capture_summary['Fraud_Capture_Pct'])):\n",
        "    axes[1, 0].text(i, pct, f\"{pct:.2f}%\", ha='center', va='bottom', fontsize=9, fontweight='bold')\n",
        "\n",
        "# Panel 4: Fraud rate within each risk level\n",
        "axes[1, 1].bar(risk_metrics_df['Risk_Level'], risk_metrics_df['Fraud_Rate_Pct'],\n",
        "              color=colors, alpha=0.7, edgecolor='black', linewidth=1.5)\n",
        "axes[1, 1].set_xlabel('Risk Level', fontsize=11, fontweight='bold')\n",
        "axes[1, 1].set_ylabel('Fraud Rate (%)', fontsize=11, fontweight='bold')\n",
        "axes[1, 1].set_title('Actual Fraud Rate Within Each Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[1, 1].grid(axis='y', alpha=0.3)\n",
        "for i, (level, rate) in enumerate(zip(risk_metrics_df['Risk_Level'],\n",
        "                                       risk_metrics_df['Fraud_Rate_Pct'])):\n",
        "    axes[1, 1].text(i, rate, f\"{rate:.4f}%\", ha='center', va='bottom', fontsize=9, fontweight='bold')\n",
        "\n",
        "plt.suptitle('Risk-Based Fraud Classification - Comprehensive Overview', \n",
        "            fontsize=16, fontweight='bold', y=0.995)\n",
        "plt.tight_layout()\n",
        "plt.savefig(plots_dir / 'risk_comprehensive_overview.png', dpi=150, bbox_inches='tight')\n",
        "plt.show()\n",
        "\n",
        "print(\"✅ Comprehensive risk visualization complete\")\n",
        "print(f\"📊 Visualization saved: {plots_dir / 'risk_comprehensive_overview.png'}\")"
    ]
})

# ============================================================================
# STEP 6.15.9 - Analyze Medium-Risk Transactions
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "medium_risk_intro",
    "metadata": {},
    "source": [
        "## 6.15.9 Medium-Risk Transaction Analysis\n",
        "\n",
        "Deep dive into the Medium Risk category (probability 0.15 to < 0.75).\n",
        "\n",
        "**Operational Questions:**\n",
        "- How many transactions require additional verification?\n",
        "- What is the actual fraud rate in this tier?\n",
        "- What is the probability distribution?\n",
        "- What is the manual review workload?"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "medium_risk",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.9: Medium-Risk Transaction Analysis\n",
        "\n",
        "# Extract medium risk transactions\n",
        "medium_risk_df = risk_df[risk_df['Risk_Level'] == 'Medium Risk'].copy()\n",
        "\n",
        "total_medium = len(medium_risk_df)\n",
        "genuine_medium = (medium_risk_df['Actual_Class'] == 0).sum()\n",
        "fraud_medium = (medium_risk_df['Actual_Class'] == 1).sum()\n",
        "fraud_rate_medium = (fraud_medium / total_medium * 100) if total_medium > 0 else 0\n",
        "\n",
        "print(\"=\"*80)\n",
        "print(\"MEDIUM-RISK TRANSACTION ANALYSIS\")\n",
        "print(\"=\"*80)\n",
        "print(f\"Probability Range: 0.15 to < 0.75\")\n",
        "print(f\"Recommended Action: Additional verification (SMS OTP, security questions)\")\n",
        "print(f\"\\nTransaction Counts:\")\n",
        "print(f\"  Total Medium Risk: {total_medium:,}\")\n",
        "print(f\"  Genuine: {genuine_medium:,} ({genuine_medium/total_medium*100:.2f}%)\")\n",
        "print(f\"  Fraud: {fraud_medium:,} ({fraud_rate_medium:.4f}%)\")\n",
        "\n",
        "print(f\"\\nProbability Distribution:\")\n",
        "print(f\"  Min: {medium_risk_df['Fraud_Probability'].min():.6f}\")\n",
        "print(f\"  25th percentile: {medium_risk_df['Fraud_Probability'].quantile(0.25):.6f}\")\n",
        "print(f\"  Median: {medium_risk_df['Fraud_Probability'].median():.6f}\")\n",
        "print(f\"  75th percentile: {medium_risk_df['Fraud_Probability'].quantile(0.75):.6f}\")\n",
        "print(f\"  Max: {medium_risk_df['Fraud_Probability'].max():.6f}\")\n",
        "\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"OPERATIONAL IMPLICATIONS:\")\n",
        "print(f\"{'='*80}\")\n",
        "print(f\"Manual review workload: {total_medium:,} transactions require additional verification\")\n",
        "print(f\"Verification success rate: {genuine_medium:,} genuine will pass ({genuine_medium/total_medium*100:.2f}%)\")\n",
        "print(f\"Fraud detection: {fraud_medium} frauds will be caught ({fraud_medium/fraud_medium+genuine_medium if total_medium > 0 else 0:.2f}% fraud rate)\")\n",
        "print(f\"\\nIf average verification time = 30 seconds per transaction:\")\n",
        "print(f\"  Total verification time: {total_medium * 30 / 3600:.2f} hours\")\n",
        "print(f\"  Assuming 8-hour workdays: {total_medium * 30 / 3600 / 8:.2f} person-days\")\n",
        "\n",
        "# Visualize medium risk probability distribution\n",
        "fig, axes = plt.subplots(1, 2, figsize=(15, 5))\n",
        "\n",
        "# Histogram by actual class\n",
        "axes[0].hist(medium_risk_df[medium_risk_df['Actual_Class'] == 0]['Fraud_Probability'],\n",
        "            bins=30, alpha=0.7, label='Genuine', color='steelblue', edgecolor='black')\n",
        "axes[0].hist(medium_risk_df[medium_risk_df['Actual_Class'] == 1]['Fraud_Probability'],\n",
        "            bins=30, alpha=0.7, label='Fraud', color='crimson', edgecolor='black')\n",
        "axes[0].axvline(0.15, color='green', linestyle='--', linewidth=2, label='Lower Bound')\n",
        "axes[0].axvline(0.75, color='red', linestyle='--', linewidth=2, label='Upper Bound')\n",
        "axes[0].set_xlabel('Fraud Probability', fontsize=12, fontweight='bold')\n",
        "axes[0].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')\n",
        "axes[0].set_title('Medium Risk: Probability Distribution by Actual Class', fontsize=13, fontweight='bold')\n",
        "axes[0].legend()\n",
        "axes[0].grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Box plot comparison\n",
        "genuine_probs = medium_risk_df[medium_risk_df['Actual_Class'] == 0]['Fraud_Probability']\n",
        "fraud_probs = medium_risk_df[medium_risk_df['Actual_Class'] == 1]['Fraud_Probability']\n",
        "axes[1].boxplot([genuine_probs, fraud_probs], labels=['Genuine', 'Fraud'],\n",
        "               patch_artist=True,\n",
        "               boxprops=dict(facecolor='lightblue', alpha=0.7),\n",
        "               medianprops=dict(color='red', linewidth=2))\n",
        "axes[1].set_ylabel('Fraud Probability', fontsize=12, fontweight='bold')\n",
        "axes[1].set_title('Medium Risk: Probability Distribution Comparison', fontsize=13, fontweight='bold')\n",
        "axes[1].grid(axis='y', alpha=0.3)\n",
        "\n",
        "plt.tight_layout()\n",
        "plt.savefig(plots_dir / 'medium_risk_analysis.png', dpi=150, bbox_inches='tight')\n",
        "plt.show()\n",
        "\n",
        "print(f\"\\n✅ Medium-risk transaction analysis complete\")\n",
        "print(f\"📊 Visualization saved: {plots_dir / 'medium_risk_analysis.png'}\")"
    ]
})

# ============================================================================
# STEP 6.15.10 - Analyze High-Risk Transactions
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "high_risk_intro",
    "metadata": {},
    "source": [
        "## 6.15.10 High-Risk Transaction Analysis\n",
        "\n",
        "Deep dive into the High Risk category (probability ≥ 0.75).\n",
        "\n",
        "**Operational Questions:**\n",
        "- How many transactions are flagged for investigation?\n",
        "- What is the precision in this tier?\n",
        "- What percentage of flagged transactions are actually fraud?\n",
        "- How should these be handled operationally?"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "high_risk",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.10: High-Risk Transaction Analysis\n",
        "\n",
        "# Extract high risk transactions\n",
        "high_risk_df = risk_df[risk_df['Risk_Level'] == 'High Risk'].copy()\n",
        "\n",
        "total_high = len(high_risk_df)\n",
        "genuine_high = (high_risk_df['Actual_Class'] == 0).sum()\n",
        "fraud_high = (high_risk_df['Actual_Class'] == 1).sum()\n",
        "precision_high = (fraud_high / total_high * 100) if total_high > 0 else 0\n",
        "\n",
        "print(\"=\"*80)\n",
        "print(\"HIGH-RISK TRANSACTION ANALYSIS\")\n",
        "print(\"=\"*80)\n",
        "print(f\"Probability Range: ≥ 0.75\")\n",
        "print(f\"Recommended Action: Block transaction, flag for fraud analyst review\")\n",
        "print(f\"\\nTransaction Counts:\")\n",
        "print(f\"  Total High Risk: {total_high:,}\")\n",
        "print(f\"  Fraud (True Positives): {fraud_high:,} ({precision_high:.2f}%)\")\n",
        "print(f\"  Genuine (False Positives): {genuine_high:,} ({genuine_high/total_high*100:.2f}%)\")\n",
        "\n",
        "print(f\"\\nPrecision in High-Risk Tier: {precision_high:.2f}%\")\n",
        "print(f\"  Interpretation: {precision_high:.2f}% of blocked transactions are actually fraud\")\n",
        "\n",
        "print(f\"\\nProbability Distribution:\")\n",
        "if total_high > 0:\n",
        "    print(f\"  Min: {high_risk_df['Fraud_Probability'].min():.6f}\")\n",
        "    print(f\"  25th percentile: {high_risk_df['Fraud_Probability'].quantile(0.25):.6f}\")\n",
        "    print(f\"  Median: {high_risk_df['Fraud_Probability'].median():.6f}\")\n",
        "    print(f\"  75th percentile: {high_risk_df['Fraud_Probability'].quantile(0.75):.6f}\")\n",
        "    print(f\"  Max: {high_risk_df['Fraud_Probability'].max():.6f}\")\n",
        "else:\n",
        "    print(\"  No high-risk transactions in validation set\")\n",
        "\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"OPERATIONAL WORKFLOW:\")\n",
        "print(f\"{'='*80}\")\n",
        "print(f\"1. Block Transaction: Immediately prevent {total_high:,} suspicious transactions\")\n",
        "print(f\"2. Alert Fraud Team: {total_high:,} cases require manual investigation\")\n",
        "print(f\"3. Customer Contact: Verify {genuine_high:,} false positives through legitimate channels\")\n",
        "print(f\"4. Fraud Confirmed: {fraud_high:,} fraudulent transactions successfully blocked\")\n",
        "print(f\"\\nFalse Positive Impact:\")\n",
        "print(f\"  {genuine_high:,} legitimate customers will experience friction\")\n",
        "print(f\"  Requires customer service follow-up and manual review\")\n",
        "\n",
        "# Visualize high risk\n",
        "if total_high > 0:\n",
        "    fig, axes = plt.subplots(1, 2, figsize=(14, 5))\n",
        "    \n",
        "    # Pie chart of fraud vs genuine in high risk\n",
        "    axes[0].pie([fraud_high, genuine_high], labels=['Fraud (TP)', 'Genuine (FP)'],\n",
        "               autopct='%1.2f%%', colors=['crimson', 'lightcoral'],\n",
        "               startangle=90, wedgeprops={'edgecolor': 'black', 'linewidth': 1.5})\n",
        "    axes[0].set_title(f'High Risk Composition (n={total_high})\\nPrecision: {precision_high:.2f}%',\n",
        "                     fontsize=13, fontweight='bold')\n",
        "    \n",
        "    # Histogram of probabilities\n",
        "    axes[1].hist(high_risk_df[high_risk_df['Actual_Class'] == 0]['Fraud_Probability'],\n",
        "                bins=20, alpha=0.7, label=f'Genuine (FP) n={genuine_high}', \n",
        "                color='lightcoral', edgecolor='black')\n",
        "    axes[1].hist(high_risk_df[high_risk_df['Actual_Class'] == 1]['Fraud_Probability'],\n",
        "                bins=20, alpha=0.7, label=f'Fraud (TP) n={fraud_high}', \n",
        "                color='crimson', edgecolor='black')\n",
        "    axes[1].axvline(0.75, color='red', linestyle='--', linewidth=2, label='High Risk Threshold')\n",
        "    axes[1].set_xlabel('Fraud Probability', fontsize=12, fontweight='bold')\n",
        "    axes[1].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')\n",
        "    axes[1].set_title('High Risk: Probability Distribution', fontsize=13, fontweight='bold')\n",
        "    axes[1].legend()\n",
        "    axes[1].grid(axis='y', alpha=0.3)\n",
        "    \n",
        "    plt.tight_layout()\n",
        "    plt.savefig(plots_dir / 'high_risk_analysis.png', dpi=150, bbox_inches='tight')\n",
        "    plt.show()\n",
        "    \n",
        "    print(f\"\\n✅ High-risk transaction analysis complete\")\n",
        "    print(f\"📊 Visualization saved: {plots_dir / 'high_risk_analysis.png'}\")\n",
        "else:\n",
        "    print(\"\\n⚠️ No high-risk transactions in validation set - cannot create visualization\")"
    ]
})

# Add all cells to notebook
nb['cells'].extend(new_cells)

# Save the modified notebook
with open('notebooks/06_model_evaluation.ipynb', 'w') as f:
    json.dump(nb, f, indent=1)

print(f"✅ Successfully added {len(new_cells)} more cells to the notebook")
print(f"Total cells now: {len(nb['cells'])}")
