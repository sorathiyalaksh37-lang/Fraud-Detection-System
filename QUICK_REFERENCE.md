# Fraud Detection Model - Quick Reference

**Last Updated:** December 13, 2024

---

## Model Details

| Property | Value |
|----------|-------|
| **Algorithm** | XGBoost Classifier (Tuned) |
| **Model File** | `artifacts/models/final_fraud_model.pkl` |
| **Threshold** | 0.15 |
| **Features** | 30 (Time, V1-V28, Amount) |
| **Scaling Required** | No |

---

## Performance Metrics (Test Set)

| Metric | Value | Interpretation |
|--------|-------|----------------|
| **Precision** | 82.80% | 83% of flagged transactions are truly fraudulent |
| **Recall** | 81.05% | Catches 81% of all fraud cases |
| **F1 Score** | 0.8191 | Balanced performance measure |
| **PR-AUC** | 0.8186 | Excellent probability calibration |
| **ROC-AUC** | 0.9743 | Outstanding discrimination ability |
| **FPR** | 0.028% | Only 28 false alarms per 100,000 genuine transactions |

---

## Business Impact (Test Set Results)

| Category | Count | Rate |
|----------|-------|------|
| **Total Transactions** | 56,746 | - |
| **Genuine** | 56,651 | 99.83% |
| **Fraudulent** | 95 | 0.17% |
| **True Positives** | 77 | 81.05% of frauds caught |
| **False Positives** | 16 | 0.028% of genuine flagged |
| **True Negatives** | 56,635 | 99.97% of genuine passed |
| **False Negatives** | 18 | 18.95% of frauds missed |

---

## Cost Analysis (Hypothetical)

**Assumptions:** FP cost = $50, FN cost = $2,500

| Scenario | Cost | Notes |
|----------|------|-------|
| **Test @ 0.15** | $45,800 | Current model (16 FP × $50 + 18 FN × $2,500) |
| **Test @ 0.50** | $50,350 | Default threshold (7 FP × $50 + 20 FN × $2,500) |
| **Validation @ 0.15** | $23,150 | Training set performance (13 FP + 9 FN) |

**Savings vs Default:** $4,550 (9% reduction)

---

## Comparison vs Default Threshold

| Metric | @ 0.15 (Optimized) | @ 0.50 (Default) | Δ |
|--------|-------------------|------------------|---|
| Precision | 82.80% | 91.46% | -8.66% |
| Recall | 81.05% | 78.95% | +2.10% |
| F1 | 0.8191 | 0.8475 | -0.0284 |
| FP | 16 | 7 | +9 |
| FN | 18 | 20 | -2 |
| Cost | $45,800 | $50,350 | -$4,550 |

**Insight:** Threshold 0.15 trades slightly more false positives for catching 2 additional frauds, resulting in lower total business cost.

---

## Usage Examples

### Python
```python
import joblib
import pandas as pd

# Load model
model = joblib.load('artifacts/models/final_fraud_model.pkl')

# Predict (input must have 30 features in correct order)
X = pd.DataFrame(...)  # Your transaction features
probabilities = model.predict_proba(X)[:, 1]
predictions = (probabilities >= 0.15).astype(int)

# 0 = Genuine, 1 = Fraud
```

### Feature Order
```
Time, V1, V2, V3, V4, V5, V6, V7, V8, V9, V10, V11, V12, V13, V14, 
V15, V16, V17, V18, V19, V20, V21, V22, V23, V24, V25, V26, V27, V28, Amount
```

---

## Model Governance

| Item | Location |
|------|----------|
| Full evaluation report | `reports/model_evaluation/final_evaluation_report.md` |
| Threshold analysis | `reports/model_evaluation/threshold_analysis_xgb.csv` |
| Cost analysis | `reports/model_evaluation/business_cost_analysis.csv` |
| Test metrics | `reports/model_evaluation/final_test_vs_validation_metrics.csv` |
| Configuration | `artifacts/final_model_config.json` |
| Verification report | `PHASE_6_VERIFICATION.md` |
| Project requirements | `PROJECT_REQUIREMENTS.md` |

---

## Key Decisions

1. **Model Selection:** XGBoost chosen over Random Forest (PR-AUC 0.8801 vs 0.8743)
2. **Threshold Selection:** 0.15 chosen to minimize business cost with Precision ≥ 70%
3. **Cost Assumptions:** $50/FP and $2,500/FN (hypothetical, requires business validation)
4. **Trade-off:** Favored catching more frauds (higher recall) over perfect precision

---

## Recommendations for Production

### Pre-Deployment
- [ ] Validate cost assumptions with finance/operations teams
- [ ] Test on additional holdout data from recent time periods
- [ ] Set up real-time prediction infrastructure
- [ ] Implement monitoring dashboards (precision, recall, false alarm rate)
- [ ] Define alert thresholds for model degradation

### Post-Deployment
- [ ] A/B test against current fraud detection system
- [ ] Monitor performance weekly for first month
- [ ] Collect feedback from fraud investigation team
- [ ] Review threshold quarterly based on actual costs
- [ ] Retrain model every 6 months or when performance degrades

### Risk Mitigation
- [ ] Maintain fallback to current system
- [ ] Manual review process for high-risk predictions
- [ ] Escalation path for unusual patterns
- [ ] Regular audit of false negatives (missed frauds)

---

**Status:** ✅ Model validated and ready for deployment consideration  
**Contact:** Refer to project documentation for stakeholder information
