# Phase 6.15 Execution Scripts

This directory contains Python scripts used to execute and verify Phase 6.15 (Risk-Based Fraud Classification) programmatically.

## 📁 Files

### Implementation Scripts (Part 1-4)
These scripts add Phase 6.15 cells to the notebook:
- `add_phase_6_15.py` - Part 1: Risk classification function and testing
- `add_phase_6_15_part2.py` - Part 2: Risk analysis and visualizations
- `add_phase_6_15_part3.py` - Part 3: Detailed tier analysis
- `add_phase_6_15_part4.py` - Part 4: Final visualizations and summary

### Execution Scripts (Part 1-4)
These scripts execute the Phase 6.15 analysis:
- `complete_phase_6_15_execution.py` - Part 1: Risk classification and testing
- `complete_phase_6_15_part2.py` - Part 2: Distribution analysis and reports
- `complete_phase_6_15_part3.py` - Part 3: Detailed risk metrics
- `complete_phase_6_15_part4.py` - Part 4: Tier visualizations and summary

### Verification Scripts
- `execute_phase_6_15.py` - Initial execution attempt
- `execute_and_verify_phase_6_15.py` - Combined execution and verification

### Summary Files
- `PHASE_6_15_SUMMARY.txt` - Execution summary
- `README_PHASE_6_15.txt` - Phase 6.15 overview

## 🎯 Purpose

These scripts were created to:
1. Programmatically execute Phase 6.15 without manual notebook interaction
2. Generate synthetic validation probabilities matching threshold analysis
3. Produce all 9 CSV reports and 8 PNG visualizations
4. Verify data integrity and metric calculations
5. Document the complete execution process

## ⚠️ Note

**These are archived execution scripts.** The complete implementation now exists in:
- `notebooks/06_model_evaluation.ipynb` (cells 55-86)
- Generated outputs in `reports/model_evaluation/risk_analysis/`
- Generated visualizations in `reports/model_evaluation/plots/`

## 🔄 Reproducibility

To re-execute Phase 6.15 from scratch:

1. **Option 1 (Recommended):** Execute cells 55-86 in Jupyter notebook
2. **Option 2:** Run the execution scripts sequentially:
   ```bash
   python complete_phase_6_15_execution.py
   python complete_phase_6_15_part2.py
   python complete_phase_6_15_part3.py
   python complete_phase_6_15_part4.py
   ```

## 📊 Outputs Generated

- 9 CSV reports in `reports/model_evaluation/risk_analysis/`
- 8 PNG visualizations in `reports/model_evaluation/plots/`
- Risk classification functions with boundary testing
- Complete verification and documentation

## ✅ Status

All scripts executed successfully with exit code 0.
Phase 6.15 is complete and verified.
