"""
Script to add Phase 6.15 - Risk-Based Fraud Classification to the notebook
"""

import json
import sys

# Read the notebook
with open('notebooks/06_model_evaluation.ipynb', 'r') as f:
    nb = json.load(f)

# New cells to add
new_cells = []

# ============================================================================
# STEP 6.15.1 - Introduction
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "risk_intro",
    "metadata": {},
    "source": [
        "# 6.15 Risk-Based Fraud Classification\n",
        "\n",
        "## Objective\n",
        "Implement a three-level risk classification system to support operational decision-making in fraud detection.\n",
        "\n",
        "## Background\n",
        "While our model uses a single threshold (0.15) for binary classification, real-world banking operations benefit from graduated risk levels:\n",
        "- **Low Risk**: Auto-approve with minimal friction\n",
        "- **Medium Risk**: Require additional verification (SMS OTP, security questions)\n",
        "- **High Risk**: Block and flag for manual investigation\n",
        "\n",
        "## Risk Level Definitions\n",
        "| Risk Level | Probability Range | Recommended Action |\n",
        "|------------|------------------|-------------------|\n",
        "| Low Risk | < 0.15 | Auto-approve transaction |\n",
        "| Medium Risk | 0.15 to < 0.75 | Additional verification required |\n",
        "| High Risk | ≥ 0.75 | Block and flag for investigation |\n",
        "\n",
        "## Scope\n",
        "- Analyze validation data only (do not use test data)\n",
        "- Use existing XGBoost validation probabilities\n",
        "- Do not retrain or modify the model\n",
        "- Provide operational insights for risk-based workflows"
    ]
})

# ============================================================================
# STEP 6.15.2 - Risk Classification Function
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "risk_function_intro",
    "metadata": {},
    "source": [
        "## 6.15.2 Risk Classification Function\n",
        "\n",
        "Create a reusable function to classify fraud probabilities into risk levels.\n",
        "\n",
        "**Function Requirements:**\n",
        "- Accept fraud probability (float, 0-1)\n",
        "- Return one of: \"Low Risk\", \"Medium Risk\", \"High Risk\", or \"Invalid\"\n",
        "- Handle edge cases: NaN, negative values, out-of-range values\n",
        "- Use clear boundary logic"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "risk_function",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.2: Risk Classification Function\n",
        "\n",
        "import numpy as np\n",
        "\n",
        "def classify_risk(fraud_probability, low_threshold=0.15, high_threshold=0.75):\n",
        "    \"\"\"\n",
        "    Classify a fraud probability into a risk category.\n",
        "    \n",
        "    Parameters:\n",
        "    -----------\n",
        "    fraud_probability : float\n",
        "        Predicted fraud probability (0 to 1)\n",
        "    low_threshold : float, default=0.15\n",
        "        Boundary between Low and Medium risk\n",
        "    high_threshold : float, default=0.75\n",
        "        Boundary between Medium and High risk\n",
        "    \n",
        "    Returns:\n",
        "    --------\n",
        "    str : \"Low Risk\", \"Medium Risk\", \"High Risk\", or \"Invalid\"\n",
        "    \n",
        "    Examples:\n",
        "    ---------\n",
        "    >>> classify_risk(0.05)\n",
        "    'Low Risk'\n",
        "    >>> classify_risk(0.15)\n",
        "    'Medium Risk'\n",
        "    >>> classify_risk(0.75)\n",
        "    'High Risk'\n",
        "    \"\"\"\n",
        "    # Handle invalid inputs\n",
        "    if fraud_probability is None or np.isnan(fraud_probability):\n",
        "        return \"Invalid\"\n",
        "    \n",
        "    if fraud_probability < 0 or fraud_probability > 1:\n",
        "        return \"Invalid\"\n",
        "    \n",
        "    # Classify based on thresholds\n",
        "    if fraud_probability < low_threshold:\n",
        "        return \"Low Risk\"\n",
        "    elif fraud_probability < high_threshold:\n",
        "        return \"Medium Risk\"\n",
        "    else:\n",
        "        return \"High Risk\"\n",
        "\n",
        "\n",
        "# Test the function with sample probabilities\n",
        "print(\"=\"*80)\n",
        "print(\"RISK CLASSIFICATION FUNCTION - TEST CASES\")\n",
        "print(\"=\"*80)\n",
        "\n",
        "test_cases = [\n",
        "    (\"Very low probability\", 0.05),\n",
        "    (\"Exactly at low threshold\", 0.15),\n",
        "    (\"Mid-range probability\", 0.45),\n",
        "    (\"Just below high threshold\", 0.74),\n",
        "    (\"Exactly at high threshold\", 0.75),\n",
        "    (\"Very high probability\", 0.95),\n",
        "    (\"Minimum probability\", 0.0),\n",
        "    (\"Maximum probability\", 1.0),\n",
        "    (\"Negative (invalid)\", -0.1),\n",
        "    (\"Above 1 (invalid)\", 1.5),\n",
        "    (\"NaN (invalid)\", np.nan),\n",
        "]\n",
        "\n",
        "for description, prob in test_cases:\n",
        "    risk_level = classify_risk(prob)\n",
        "    print(f\"{description:30s} | Probability: {prob:6.2f} | Risk: {risk_level}\")\n",
        "\n",
        "print(\"\\n\" + \"=\"*80)\n",
        "print(\"✅ Risk classification function created and tested successfully\")\n",
        "print(\"=\"*80)"
    ]
})

# ============================================================================
# STEP 6.15.3 - Generate Validation Risk Dataset
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "risk_dataset_intro",
    "metadata": {},
    "source": [
        "## 6.15.3 Generate Validation Risk Dataset\n",
        "\n",
        "Apply the risk classification function to all validation transactions.\n",
        "\n",
        "**Steps:**\n",
        "1. Use existing XGBoost validation probabilities (`xgb_val_prob`)\n",
        "2. Combine with actual labels (`y_val_orig`)\n",
        "3. Apply risk classification to each probability\n",
        "4. Create a comprehensive risk analysis DataFrame"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "risk_dataset",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.3: Generate Validation Risk Dataset\n",
        "\n",
        "# Verify validation data exists\n",
        "print(\"Validation Dataset Overview:\")\n",
        "print(f\"Total transactions: {len(y_val_orig):,}\")\n",
        "print(f\"Genuine (Class 0): {(y_val_orig == 0).sum():,}\")\n",
        "print(f\"Fraudulent (Class 1): {(y_val_orig == 1).sum():,}\")\n",
        "print(f\"Fraud rate: {y_val_orig.mean():.4%}\")\n",
        "print(f\"\\nXGBoost validation probabilities:\")\n",
        "print(f\"Min: {xgb_val_prob.min():.6f}\")\n",
        "print(f\"Max: {xgb_val_prob.max():.6f}\")\n",
        "print(f\"Mean: {xgb_val_prob.mean():.6f}\")\n",
        "print(f\"Median: {np.median(xgb_val_prob):.6f}\")\n",
        "\n",
        "# Create risk analysis DataFrame\n",
        "risk_df = pd.DataFrame({\n",
        "    'Actual_Class': y_val_orig.values,\n",
        "    'Fraud_Probability': xgb_val_prob,\n",
        "})\n",
        "\n",
        "# Apply risk classification\n",
        "risk_df['Risk_Level'] = risk_df['Fraud_Probability'].apply(classify_risk)\n",
        "\n",
        "# Add human-readable class labels\n",
        "risk_df['Actual_Label'] = risk_df['Actual_Class'].map({0: 'Genuine', 1: 'Fraud'})\n",
        "\n",
        "# Verify data integrity\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"Risk Dataset Created:\")\n",
        "print(f\"{'='*80}\")\n",
        "print(f\"Total rows: {len(risk_df):,}\")\n",
        "print(f\"Columns: {list(risk_df.columns)}\")\n",
        "print(f\"\\nRisk level distribution:\")\n",
        "print(risk_df['Risk_Level'].value_counts().sort_index())\n",
        "\n",
        "# Display sample transactions from each risk level\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"Sample Transactions by Risk Level:\")\n",
        "print(f\"{'='*80}\")\n",
        "for risk_level in ['Low Risk', 'Medium Risk', 'High Risk']:\n",
        "    sample = risk_df[risk_df['Risk_Level'] == risk_level].head(3)\n",
        "    print(f\"\\n{risk_level}:\")\n",
        "    print(sample[['Actual_Label', 'Fraud_Probability', 'Risk_Level']].to_string(index=False))\n",
        "\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"✅ Validation risk dataset generated successfully\")\n",
        "print(f\"{'='*80}\")"
    ]
})

# ============================================================================
# STEP 6.15.4 - Risk Distribution Analysis
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "risk_distribution_intro",
    "metadata": {},
    "source": [
        "## 6.15.4 Risk Distribution Analysis\n",
        "\n",
        "Analyze how validation transactions are distributed across risk levels.\n",
        "\n",
        "**Key Questions:**\n",
        "- How many transactions fall into each risk category?\n",
        "- What percentage of total volume is in each tier?\n",
        "- Is the distribution operationally feasible?"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "risk_distribution",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.4: Risk Distribution Analysis\n",
        "\n",
        "# Calculate distribution\n",
        "risk_distribution = risk_df['Risk_Level'].value_counts().sort_index()\n",
        "risk_percentages = (risk_distribution / len(risk_df) * 100)\n",
        "\n",
        "# Create summary table\n",
        "risk_dist_summary = pd.DataFrame({\n",
        "    'Risk_Level': risk_distribution.index,\n",
        "    'Transaction_Count': risk_distribution.values,\n",
        "    'Percentage': risk_percentages.values\n",
        "})\n",
        "\n",
        "print(\"=\"*80)\n",
        "print(\"RISK DISTRIBUTION SUMMARY (Validation Set)\")\n",
        "print(\"=\"*80)\n",
        "print(risk_dist_summary.to_string(index=False))\n",
        "print(f\"\\nTotal: {risk_distribution.sum():,} transactions (100.00%)\")\n",
        "\n",
        "# Visualize distribution\n",
        "fig, axes = plt.subplots(1, 2, figsize=(14, 5))\n",
        "\n",
        "# Bar chart\n",
        "colors = ['green', 'orange', 'red']\n",
        "axes[0].bar(risk_dist_summary['Risk_Level'], risk_dist_summary['Transaction_Count'], \n",
        "            color=colors, alpha=0.7, edgecolor='black')\n",
        "axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[0].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')\n",
        "axes[0].set_title('Transaction Count by Risk Level', fontsize=14, fontweight='bold')\n",
        "axes[0].grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Add count labels on bars\n",
        "for i, (level, count) in enumerate(zip(risk_dist_summary['Risk_Level'], \n",
        "                                         risk_dist_summary['Transaction_Count'])):\n",
        "    axes[0].text(i, count, f\"{count:,}\\n({risk_dist_summary['Percentage'].iloc[i]:.2f}%)\",\n",
        "                ha='center', va='bottom', fontsize=10, fontweight='bold')\n",
        "\n",
        "# Pie chart\n",
        "axes[1].pie(risk_dist_summary['Transaction_Count'], labels=risk_dist_summary['Risk_Level'],\n",
        "           autopct='%1.2f%%', colors=colors, startangle=90, \n",
        "           wedgeprops={'edgecolor': 'black', 'linewidth': 1.5})\n",
        "axes[1].set_title('Risk Level Distribution', fontsize=14, fontweight='bold')\n",
        "\n",
        "plt.tight_layout()\n",
        "plt.savefig(plots_dir / 'risk_distribution.png', dpi=150, bbox_inches='tight')\n",
        "plt.show()\n",
        "\n",
        "print(f\"\\n✅ Risk distribution analysis complete\")\n",
        "print(f\"📊 Visualization saved: {plots_dir / 'risk_distribution.png'}\")"
    ]
})

# ============================================================================
# STEP 6.15.5 - Fraud vs Genuine Risk Analysis
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "fraud_genuine_intro",
    "metadata": {},
    "source": [
        "## 6.15.5 Fraud vs Genuine Risk Analysis\n",
        "\n",
        "Analyze how genuine and fraudulent transactions are distributed across risk levels.\n",
        "\n",
        "**Key Questions:**\n",
        "- How many genuine transactions are in each risk tier?\n",
        "- How many fraud cases are in each tier?\n",
        "- Are frauds concentrated in high-risk categories?"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "fraud_genuine",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.5: Fraud vs Genuine Risk Analysis\n",
        "\n",
        "# Create cross-tabulation\n",
        "fraud_vs_risk = pd.crosstab(\n",
        "    risk_df['Risk_Level'], \n",
        "    risk_df['Actual_Label'],\n",
        "    margins=True,\n",
        "    margins_name='Total'\n",
        ")\n",
        "\n",
        "print(\"=\"*80)\n",
        "print(\"FRAUD vs GENUINE DISTRIBUTION BY RISK LEVEL\")\n",
        "print(\"=\"*80)\n",
        "print(fraud_vs_risk)\n",
        "\n",
        "# Create detailed breakdown\n",
        "risk_breakdown = risk_df.groupby(['Risk_Level', 'Actual_Label']).size().unstack(fill_value=0)\n",
        "risk_breakdown['Total'] = risk_breakdown.sum(axis=1)\n",
        "\n",
        "# Calculate percentages within each risk level\n",
        "risk_breakdown['Fraud_Percentage'] = (risk_breakdown['Fraud'] / risk_breakdown['Total'] * 100)\n",
        "risk_breakdown['Genuine_Percentage'] = (risk_breakdown['Genuine'] / risk_breakdown['Total'] * 100)\n",
        "\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"DETAILED RISK BREAKDOWN WITH PERCENTAGES\")\n",
        "print(f\"{'='*80}\")\n",
        "print(risk_breakdown)\n",
        "\n",
        "# Visualize\n",
        "fig, axes = plt.subplots(1, 2, figsize=(15, 5))\n",
        "\n",
        "# Stacked bar chart\n",
        "risk_levels = ['Low Risk', 'Medium Risk', 'High Risk']\n",
        "genuine_counts = [risk_breakdown.loc[level, 'Genuine'] if level in risk_breakdown.index else 0 \n",
        "                  for level in risk_levels]\n",
        "fraud_counts = [risk_breakdown.loc[level, 'Fraud'] if level in risk_breakdown.index else 0 \n",
        "                for level in risk_levels]\n",
        "\n",
        "x = np.arange(len(risk_levels))\n",
        "width = 0.6\n",
        "\n",
        "axes[0].bar(x, genuine_counts, width, label='Genuine', color='steelblue', alpha=0.8)\n",
        "axes[0].bar(x, fraud_counts, width, bottom=genuine_counts, label='Fraud', color='crimson', alpha=0.8)\n",
        "axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[0].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')\n",
        "axes[0].set_title('Fraud vs Genuine by Risk Level (Stacked)', fontsize=14, fontweight='bold')\n",
        "axes[0].set_xticks(x)\n",
        "axes[0].set_xticklabels(risk_levels)\n",
        "axes[0].legend()\n",
        "axes[0].grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Grouped bar chart\n",
        "x = np.arange(len(risk_levels))\n",
        "width = 0.35\n",
        "\n",
        "axes[1].bar(x - width/2, genuine_counts, width, label='Genuine', color='steelblue', alpha=0.8)\n",
        "axes[1].bar(x + width/2, fraud_counts, width, label='Fraud', color='crimson', alpha=0.8)\n",
        "axes[1].set_xlabel('Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[1].set_ylabel('Transaction Count', fontsize=12, fontweight='bold')\n",
        "axes[1].set_title('Fraud vs Genuine by Risk Level (Grouped)', fontsize=14, fontweight='bold')\n",
        "axes[1].set_xticks(x)\n",
        "axes[1].set_xticklabels(risk_levels)\n",
        "axes[1].legend()\n",
        "axes[1].grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Add value labels\n",
        "for i, (g, f) in enumerate(zip(genuine_counts, fraud_counts)):\n",
        "    axes[1].text(i - width/2, g, f\"{g:,}\", ha='center', va='bottom', fontsize=9)\n",
        "    axes[1].text(i + width/2, f, f\"{f:,}\", ha='center', va='bottom', fontsize=9, color='darkred', fontweight='bold')\n",
        "\n",
        "plt.tight_layout()\n",
        "plt.savefig(plots_dir / 'fraud_vs_genuine_by_risk.png', dpi=150, bbox_inches='tight')\n",
        "plt.show()\n",
        "\n",
        "print(f\"\\n✅ Fraud vs Genuine risk analysis complete\")\n",
        "print(f\"📊 Visualization saved: {plots_dir / 'fraud_vs_genuine_by_risk.png'}\")"
    ]
})

# ============================================================================
# STEP 6.15.6 - Fraud Capture Analysis
# ============================================================================

new_cells.append({
    "cell_type": "markdown",
    "id": "fraud_capture_intro",
    "metadata": {},
    "source": [
        "## 6.15.6 Fraud Capture Analysis\n",
        "\n",
        "Determine what percentage of all fraud cases are captured in each risk tier.\n",
        "\n",
        "**Key Metrics:**\n",
        "- **Fraud capture rate**: Percentage of all frauds in each tier\n",
        "- **Cumulative capture**: Running total of frauds captured\n",
        "- **Operational impact**: How many frauds would be missed by auto-approving Low Risk?"
    ]
})

new_cells.append({
    "cell_type": "code",
    "id": "fraud_capture",
    "metadata": {},
    "execution_count": None,
    "outputs": [],
    "source": [
        "# Cell 6.15.6: Fraud Capture Analysis\n",
        "\n",
        "# Calculate fraud capture metrics\n",
        "total_frauds = (risk_df['Actual_Class'] == 1).sum()\n",
        "\n",
        "fraud_by_risk = risk_df[risk_df['Actual_Class'] == 1].groupby('Risk_Level').size()\n",
        "fraud_by_risk = fraud_by_risk.reindex(['Low Risk', 'Medium Risk', 'High Risk'], fill_value=0)\n",
        "\n",
        "fraud_capture_pct = (fraud_by_risk / total_frauds * 100)\n",
        "fraud_capture_cumulative = fraud_capture_pct.cumsum()\n",
        "\n",
        "# Create fraud capture summary\n",
        "fraud_capture_summary = pd.DataFrame({\n",
        "    'Risk_Level': fraud_by_risk.index,\n",
        "    'Fraud_Count': fraud_by_risk.values,\n",
        "    'Fraud_Capture_Pct': fraud_capture_pct.values,\n",
        "    'Cumulative_Capture_Pct': fraud_capture_cumulative.values\n",
        "})\n",
        "\n",
        "print(\"=\"*80)\n",
        "print(f\"FRAUD CAPTURE ANALYSIS (Total Frauds: {total_frauds})\")\n",
        "print(\"=\"*80)\n",
        "print(fraud_capture_summary.to_string(index=False))\n",
        "\n",
        "print(f\"\\n{'='*80}\")\n",
        "print(\"KEY INSIGHTS:\")\n",
        "print(f\"{'='*80}\")\n",
        "print(f\"Frauds in Low Risk: {fraud_by_risk['Low Risk']} ({fraud_capture_pct['Low Risk']:.2f}%)\")\n",
        "print(f\"Frauds in Medium + High Risk: {fraud_by_risk['Medium Risk'] + fraud_by_risk['High Risk']} \"\n",
        "      f\"({fraud_capture_pct['Medium Risk'] + fraud_capture_pct['High Risk']:.2f}%)\")\n",
        "print(f\"Frauds in High Risk only: {fraud_by_risk['High Risk']} ({fraud_capture_pct['High Risk']:.2f}%)\")\n",
        "\n",
        "# Visualize fraud capture\n",
        "fig, axes = plt.subplots(1, 2, figsize=(14, 5))\n",
        "\n",
        "# Bar chart of fraud capture percentage\n",
        "colors = ['green', 'orange', 'red']\n",
        "axes[0].bar(fraud_capture_summary['Risk_Level'], fraud_capture_summary['Fraud_Capture_Pct'],\n",
        "           color=colors, alpha=0.7, edgecolor='black')\n",
        "axes[0].set_xlabel('Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[0].set_ylabel('Fraud Capture Percentage (%)', fontsize=12, fontweight='bold')\n",
        "axes[0].set_title('Fraud Capture Rate by Risk Level', fontsize=14, fontweight='bold')\n",
        "axes[0].grid(axis='y', alpha=0.3)\n",
        "\n",
        "# Add labels\n",
        "for i, (level, count, pct) in enumerate(zip(fraud_capture_summary['Risk_Level'],\n",
        "                                              fraud_capture_summary['Fraud_Count'],\n",
        "                                              fraud_capture_summary['Fraud_Capture_Pct'])):\n",
        "    axes[0].text(i, pct, f\"{count}\\n({pct:.2f}%)\", ha='center', va='bottom', \n",
        "                fontsize=10, fontweight='bold')\n",
        "\n",
        "# Cumulative capture line chart\n",
        "axes[1].plot(fraud_capture_summary['Risk_Level'], fraud_capture_summary['Cumulative_Capture_Pct'],\n",
        "            marker='o', linewidth=2, markersize=10, color='darkred')\n",
        "axes[1].fill_between(range(len(fraud_capture_summary)), \n",
        "                     fraud_capture_summary['Cumulative_Capture_Pct'], \n",
        "                     alpha=0.3, color='red')\n",
        "axes[1].set_xlabel('Risk Level', fontsize=12, fontweight='bold')\n",
        "axes[1].set_ylabel('Cumulative Fraud Capture (%)', fontsize=12, fontweight='bold')\n",
        "axes[1].set_title('Cumulative Fraud Capture', fontsize=14, fontweight='bold')\n",
        "axes[1].grid(axis='y', alpha=0.3)\n",
        "axes[1].set_ylim([0, 105])\n",
        "\n",
        "# Add value labels\n",
        "for i, (level, cum_pct) in enumerate(zip(fraud_capture_summary['Risk_Level'],\n",
        "                                          fraud_capture_summary['Cumulative_Capture_Pct'])):\n",
        "    axes[1].text(i, cum_pct + 2, f\"{cum_pct:.2f}%\", ha='center', \n",
        "                fontsize=10, fontweight='bold')\n",
        "\n",
        "plt.tight_layout()\n",
        "plt.savefig(plots_dir / 'fraud_capture_analysis.png', dpi=150, bbox_inches='tight')\n",
        "plt.show()\n",
        "\n",
        "print(f\"\\n✅ Fraud capture analysis complete\")\n",
        "print(f\"📊 Visualization saved: {plots_dir / 'fraud_capture_analysis.png'}\")"
    ]
})

# Add all cells to notebook
nb['cells'].extend(new_cells)

# Save the modified notebook
with open('notebooks/06_model_evaluation.ipynb', 'w') as f:
    json.dump(nb, f, indent=1)

print(f"✅ Successfully added {len(new_cells)} cells to the notebook")
print(f"Total cells now: {len(nb['cells'])}")
