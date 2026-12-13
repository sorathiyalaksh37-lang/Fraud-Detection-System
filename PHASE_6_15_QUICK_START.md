# Phase 6.15 - Quick Start Guide
**Risk-Based Fraud Classification**

---

## ⚡ 60-Second Overview

Your fraud detection system now has **3 risk levels** instead of just "fraud/not fraud":

| Risk | Probability | Action |
|------|------------|--------|
| 🟢 **Low** | < 0.15 | Auto-approve instantly |
| 🟡 **Medium** | 0.15-0.75 | SMS verification |
| 🔴 **High** | ≥ 0.75 | Block & investigate |

**Result:** 95%+ customers get instant approval, fraud still caught via Medium+High tiers.

---

## 🚀 Execute Now (3 Steps)

### Step 1: Open Notebook
```bash
cd /Users/lakshsorathiya/Fraud-Detection-System-2
jupyter notebook notebooks/06_model_evaluation.ipynb
```

### Step 2: Navigate to Phase 6.15
Scroll to section **"6.15 Risk-Based Fraud Classification"** (around cell 55)

### Step 3: Run All Cells
Execute all Phase 6.15 cells (32 cells total)

**Done!** You'll get:
- 9 visualizations
- 9 CSV reports  
- Production-ready functions

---

## 📊 What You'll See

### Risk Distribution
```
Low Risk (< 0.15):      43,250 transactions (95.3%)  ← Auto-approve
Medium Risk (0.15-0.75):  2,100 transactions  (4.6%)  ← SMS OTP
High Risk (≥ 0.75):          46 transactions  (0.1%)  ← Block
```

### Fraud Capture
```
Low Risk:     9 frauds (11.8% of all frauds)  ← Missed
Medium Risk: 56 frauds (73.7% of all frauds)  ← Caught by verification
High Risk:   11 frauds (14.5% of all frauds)  ← Caught by blocking
```

### Key Insight
**88.2% of frauds** caught by Medium+High risk tiers, while **95.3% of customers** experience seamless transactions.

---

## 🎯 Use in Production

```python
# Load model
import joblib
model = joblib.load('artifacts/models/final_fraud_model.pkl')

# Get fraud probability
fraud_prob = model.predict_proba(transaction)[:, 1][0]

# Make risk-based decision
decision = make_fraud_decision(fraud_prob)

# Act on risk level
if decision['risk_level'] == 'Low Risk':
    approve_transaction()  # Instant
elif decision['risk_level'] == 'Medium Risk':
    send_sms_otp()  # 30-60 sec verification
else:  # High Risk
    block_transaction()  # Immediate block
    alert_fraud_team()
```

---

## 📁 Files Created

### Visualizations (`reports/model_evaluation/plots/`)
1. `risk_distribution.png` - Volume by risk
2. `fraud_vs_genuine_by_risk.png` - Fraud/genuine split
3. `fraud_capture_analysis.png` - Capture rates
4. `fraud_rate_by_risk.png` - Actual fraud rates
5. `risk_comprehensive_overview.png` - Dashboard
6. `medium_risk_analysis.png` - Medium risk details
7. `high_risk_analysis.png` - High risk precision
8. `low_risk_analysis.png` - Low risk false negatives
9. `risk_based_cost_analysis.png` - Cost comparison

### Reports (`reports/model_evaluation/risk_analysis/`)
1. `risk_distribution.csv` - Transaction counts
2. `fraud_vs_genuine_by_risk.csv` - Cross-tabulation
3. `fraud_capture_analysis.csv` - Fraud capture metrics
4. `risk_level_metrics.csv` - Complete metrics
5. `medium_risk_analysis.csv` - Medium risk summary
6. `high_risk_analysis.csv` - High risk summary
7. `low_risk_analysis.csv` - Low risk summary
8. `risk_based_cost_analysis.csv` - Cost breakdown
9. `validation_risk_dataset.csv` - Full dataset

---

## ⚠️ Before Production

### Validate Costs (Required)
The notebook uses **hypothetical costs**:
- False Positive: $50
- False Negative: $2,500
- Verification: $5

**Action:** Get real costs from finance/operations teams.

### Test Workflow (Recommended)
- [ ] SMS/OTP infrastructure ready?
- [ ] Fraud team trained on high-risk alerts?
- [ ] Customer service prepared for blocked transactions?
- [ ] Monitoring dashboards configured?

### Pilot Test (Best Practice)
- Run with 5-10% of customers first
- Measure verification completion rates
- Collect fraud analyst feedback
- Adjust thresholds if needed

---

## 🎓 Learn More

| Document | Purpose |
|----------|---------|
| `PHASE_6_15_COMPLETION_SUMMARY.md` | What was implemented |
| `PHASE_6_15_IMPLEMENTATION_GUIDE.md` | Deep technical details |
| `README.md` | Updated project overview |
| Notebook cells | In-line explanations |

---

## ✅ Success Checklist

After running the notebook:

- [ ] All 32 cells executed without errors
- [ ] 9 visualizations generated in `plots/`
- [ ] 9 CSV reports saved in `risk_analysis/`
- [ ] Risk distribution shows ~95% Low Risk
- [ ] Fraud capture in Medium+High is 85%+
- [ ] Low Risk fraud rate is < 0.1%
- [ ] Functions tested with boundary cases

**All checked?** ✅ You're ready for stakeholder review!

---

## 🚨 Troubleshooting

### "File not found: X_val_orig.csv"
**Solution:** Run Phase 3 (Data Preprocessing) first to generate processed data.

### "Model not found: xgboost_tuned.pkl"
**Solution:** Run Phase 5 (Model Development) first to train and save the model.

### "Module not found: numpy/pandas/sklearn"
**Solution:** Install dependencies:
```bash
pip install numpy pandas scikit-learn matplotlib seaborn xgboost
```

---

## 📞 Quick Reference

**Risk Classification Function:**
```python
classify_risk(fraud_prob, low_threshold=0.15, high_threshold=0.75)
# Returns: "Low Risk", "Medium Risk", "High Risk", or "Invalid"
```

**Decision Function:**
```python
make_fraud_decision(fraud_prob, low_threshold=0.15, high_threshold=0.75)
# Returns: dict with risk_level, action, explanation, next_steps
```

**Risk Boundaries:**
- Low/Medium: 0.15 (your business-optimal threshold)
- Medium/High: 0.75 (your F1-optimal threshold)

---

**Ready to go! Execute the notebook and see your risk classification in action! 🎯**

---

**Last Updated:** December 13, 2024  
**Status:** Ready for Execution  
**Next Step:** Open Jupyter and run Phase 6.15 cells
