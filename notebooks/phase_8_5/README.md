# Phase 8.5: Leakage-Safe Model Development

This folder contains Jupyter notebooks implementing Phase 8.5 of the Financial Fraud Detection System, focused on establishing a rigorous, leakage-free baseline for model development.

## 📋 Overview

**Goal**: Develop baseline models with strict leakage prevention, using proper cross-validation and preprocessing practices to ensure reliable performance estimates.

**Data**: Development pool (226,980 transactions, 378 frauds, ~0.17% fraud rate)

**Validation Strategy**: 5-fold stratified cross-validation with pre-generated fold indices

## 📓 Notebooks

### 08_5_04_baseline_models.ipynb
**Purpose**: Train baseline models with leakage-safe preprocessing

**Models Trained**:
- Logistic Regression (class_weight='balanced')
- Random Forest (100 estimators, class_weight='balanced')
- XGBoost (100 estimators, scale_pos_weight optimized)
- LightGBM (100 estimators, class_weight='balanced')

**Feature Configurations**:
1. **original_30**: Time, V1-V28, Amount (30 features)
2. **engineered_33**: original_30 + Amount_log, Time_day_sin, Time_day_cos (33 features)

**Key Features**:
- Train/validation split (80/20) for initial evaluation
- Leakage-safe preprocessing (fit scalers on train only)
- Comprehensive metrics: ROC-AUC, PR-AUC, F1, Precision, Recall
- Model persistence and performance comparison

**Outputs**:
- `artifacts/experiments/phase_8_5/models/*.pkl` - Trained model pipelines
- `reports/phase_8_5/baseline_models/*.png` - Performance visualizations

---

### 08_5_05_cross_validation.ipynb
**Purpose**: Perform 5-fold stratified cross-validation for robust performance assessment

**Key Features**:
- Use pre-generated fold indices from `artifacts/v2/splits/cv_fold_indices.json`
- Leakage-safe preprocessing within each fold
- Out-of-fold (OOF) predictions generation
- Fold-wise and aggregated metrics
- Performance stability analysis (coefficient of variation)

**Analyses**:
- Fold-wise performance visualization
- Mean performance with standard deviation
- OOF predictions comparison
- Statistical validation of cross-validation results

**Outputs**:
- `artifacts/experiments/phase_8_5/cv_results/cv_results.json` - Detailed CV results
- `artifacts/experiments/phase_8_5/cv_results/cv_summary.csv` - Performance summary
- `artifacts/experiments/phase_8_5/cv_results/oof_predictions.csv` - OOF predictions
- `artifacts/experiments/phase_8_5/cv_results/stability_analysis.csv` - Stability metrics
- `reports/phase_8_5/cv_analysis/*.png` - CV visualizations

---

### 08_5_06_model_comparison.ipynb
**Purpose**: Compare all models to identify best candidates for hyperparameter tuning

**Key Analyses**:
1. **Performance Comparison**: ROC-AUC, PR-AUC, F1-Score across all configurations
2. **Statistical Testing**: Paired t-tests between top models
3. **Feature Engineering Impact**: Compare original_30 vs engineered_33
4. **Bias-Variance Analysis**: Assess model complexity tradeoffs
5. **Multi-Criteria Ranking**: Composite score (PR-AUC 50%, ROC-AUC 25%, Stability 15%, F1 10%)

**Visualizations**:
- Comprehensive dashboard with 6-panel comparison
- ROC and Precision-Recall curves
- Feature engineering impact charts
- Bias-variance tradeoff scatter plot
- Statistical comparison results

**Outputs**:
- `reports/phase_8_5/model_comparison/comparison_dashboard.png`
- `reports/phase_8_5/model_comparison/roc_pr_curves.png`
- `reports/phase_8_5/model_comparison/feature_engineering_impact.png`
- `reports/phase_8_5/model_comparison/bias_variance_tradeoff.png`
- `reports/phase_8_5/model_comparison/final_model_ranking.csv`
- `reports/phase_8_5/model_comparison/model_comparison_report.md`

---

### 08_5_07_hyperparameter_tuning.ipynb
**Purpose**: Optimize hyperparameters for top 2-3 models using Bayesian optimization

**Optimization Method**: Optuna with MedianPruner
- **Trials**: 100 per model
- **Objective**: Maximize mean CV PR-AUC
- **Strategy**: Bayesian optimization with early stopping

**Hyperparameter Search Spaces**:

**XGBoost**:
- n_estimators: [100, 500]
- max_depth: [3, 10]
- learning_rate: [0.01, 0.3] (log scale)
- subsample: [0.6, 1.0]
- colsample_bytree: [0.6, 1.0]
- min_child_weight: [1, 10]
- gamma: [0, 5]
- reg_alpha: [1e-8, 10] (log scale)
- reg_lambda: [1e-8, 10] (log scale)

**LightGBM**:
- n_estimators: [100, 500]
- max_depth: [3, 10]
- learning_rate: [0.01, 0.3] (log scale)
- subsample: [0.6, 1.0]
- colsample_bytree: [0.6, 1.0]
- min_child_samples: [10, 100]
- num_leaves: [20, 200]
- reg_alpha: [1e-8, 10] (log scale)
- reg_lambda: [1e-8, 10] (log scale)

**Random Forest**:
- n_estimators: [100, 500]
- max_depth: [5, 30]
- min_samples_split: [2, 20]
- min_samples_leaf: [1, 10]
- max_features: ['sqrt', 'log2', None]

**Logistic Regression**:
- C: [1e-4, 100] (log scale)
- penalty: ['l1', 'l2']
- solver: 'saga'

**Outputs**:
- `artifacts/experiments/phase_8_5/tuned_models/*.pkl` - Tuned model pipelines
- `artifacts/experiments/phase_8_5/tuned_models/best_hyperparameters.json` - Best parameters
- `reports/phase_8_5/hyperparameter_tuning/tuning_comparison.csv`
- `reports/phase_8_5/hyperparameter_tuning/*_optimization_history.html` - Interactive Optuna plots
- `reports/phase_8_5/hyperparameter_tuning/*_param_importance.html`
- `reports/phase_8_5/hyperparameter_tuning/*_parallel_coordinate.html`
- `reports/phase_8_5/hyperparameter_tuning/hyperparameter_tuning_report.md`

---

## 🎯 Methodology

### Leakage Prevention Strategy

1. **Data Splitting**:
   - Pre-generated CV fold indices (Phase 8.5.2)
   - Stratified folds maintain fraud rate across splits
   - Test set held out until final evaluation

2. **Preprocessing**:
   - Scalers fit on training data only
   - Feature engineering applied consistently
   - Pipeline encapsulation prevents information leakage

3. **Cross-Validation**:
   - Use fixed fold indices across all experiments
   - Independent preprocessing per fold
   - OOF predictions for unbiased aggregation

### Feature Configurations

**original_30** (Phase 5 baseline reproduction):
- Features: Time, V1-V28, Amount
- Scaling: StandardScaler
- Target: Match Phase 5 XGBoost PR-AUC (0.874032)

**engineered_33** (Enhanced with time/amount transforms):
- Base: original_30 features
- Additional: Amount_log, Time_day_sin, Time_day_cos
- Hypothesis: Log-transform addresses amount skew, cyclical encoding captures time patterns

### Evaluation Metrics

**Primary**: PR-AUC (Precision-Recall Area Under Curve)
- Preferred for imbalanced datasets
- Focus on positive class (fraud) performance
- Interpretable: higher = better fraud detection

**Secondary**:
- ROC-AUC: Overall discrimination ability
- F1-Score: Harmonic mean of precision and recall
- Precision: Fraud detection accuracy
- Recall: Fraud capture rate

### Model Selection Criteria

**Multi-criteria composite score**:
- PR-AUC: 50% weight (primary objective)
- ROC-AUC: 25% weight (discrimination ability)
- Stability: 15% weight (1 - CV coefficient of variation)
- F1-Score: 10% weight (balanced performance)

---

## 📊 Expected Results

### Performance Benchmarks

Based on Phase 5 results, expected baseline performance:

| Model | Expected PR-AUC Range | Expected ROC-AUC Range |
|-------|----------------------|------------------------|
| XGBoost | 0.86 - 0.88 | 0.97 - 0.98 |
| LightGBM | 0.85 - 0.87 | 0.97 - 0.98 |
| Random Forest | 0.83 - 0.86 | 0.96 - 0.97 |
| Logistic Regression | 0.75 - 0.80 | 0.95 - 0.96 |

**Note**: Actual results may vary due to:
- Stricter leakage prevention
- Different CV fold composition
- Updated class balancing strategies

### Tuning Impact

Expected improvements from hyperparameter tuning:
- **Gradient Boosting** (XGBoost, LightGBM): 1-3% PR-AUC improvement
- **Random Forest**: 1-2% PR-AUC improvement
- **Logistic Regression**: 0.5-1% PR-AUC improvement

---

## 🚀 Usage

### Running Notebooks in Order

1. **08_5_04_baseline_models.ipynb**: Train baseline models
2. **08_5_05_cross_validation.ipynb**: Perform 5-fold CV
3. **08_5_06_model_comparison.ipynb**: Compare and select top models
4. **08_5_07_hyperparameter_tuning.ipynb**: Optimize selected models

### Prerequisites

```python
# Required packages (from requirements.txt)
pandas>=1.3.0
numpy>=1.21.0
scikit-learn>=1.0.0
xgboost>=1.5.0
lightgbm>=3.3.0
optuna>=3.0.0
matplotlib>=3.4.0
seaborn>=0.11.0
```

### Verification Steps

After running all notebooks:

```bash
# Check artifacts
ls artifacts/experiments/phase_8_5/models/
ls artifacts/experiments/phase_8_5/cv_results/
ls artifacts/experiments/phase_8_5/tuned_models/

# Check reports
ls reports/phase_8_5/baseline_models/
ls reports/phase_8_5/cv_analysis/
ls reports/phase_8_5/model_comparison/
ls reports/phase_8_5/hyperparameter_tuning/
```

---

## 📈 Integration with Previous Phases

### Phase 8.5.1: Experiment Audit
- **Status**: Complete
- **Output**: `reports/phase_8_5/experiment_audit.md`
- **Purpose**: Documented Phase 5 methodology and identified leakage risks

### Phase 8.5.2: Data Splitting
- **Status**: Complete
- **Output**: `artifacts/v2/splits/split_config.json`, `cv_fold_indices.json`
- **Purpose**: Created leakage-safe train/test/CV splits

### Phase 8.5.3: Preprocessing Pipeline
- **Status**: Complete
- **Output**: `src/v2_preprocessing.py`, `notebooks/phase_8_5/08_5_03_preprocessing_pipeline.ipynb`
- **Purpose**: Implemented leakage-safe preprocessing with sklearn Pipelines

### This Phase (8.5.4-8.5.7)
- **Status**: Notebooks created, ready for execution
- **Purpose**: Establish rigorous baseline and optimize top models

---

## 🔍 Quality Assurance

### Leakage Verification

Each notebook includes checks to ensure no leakage:

1. **Scaler Fit Verification**: Confirm scalers only see training data
2. **Feature Engineering**: Applied consistently across train/val/test
3. **CV Independence**: Each fold uses independent preprocessing
4. **OOF Predictions**: Validate no train data contamination

### Expected Warnings/Notes

- **Class Imbalance**: Models use class weighting/scale_pos_weight
- **Convergence**: Some models may show convergence warnings (expected with 1000 max_iter)
- **Memory Usage**: Optuna optimization may require significant RAM (reduce n_trials if needed)

---

## 📝 Documentation

### Key References

1. **Phase 8.5 Overview**: `docs/phase_8_5_plan.md`
2. **V2 Preprocessing**: `src/v2_preprocessing.py`
3. **Split Configuration**: `artifacts/v2/splits/split_config.json`
4. **Comparison Report**: `reports/phase_8_5/model_comparison/model_comparison_report.md`
5. **Tuning Report**: `reports/phase_8_5/hyperparameter_tuning/hyperparameter_tuning_report.md`

### Artifact Structure

```
artifacts/
└── experiments/
    └── phase_8_5/
        ├── models/              # Baseline models (8.5.4)
        ├── cv_results/          # CV results (8.5.5)
        └── tuned_models/        # Optimized models (8.5.7)

reports/
└── phase_8_5/
    ├── baseline_models/         # Baseline visualizations
    ├── cv_analysis/            # CV visualizations
    ├── model_comparison/       # Comparison analysis
    └── hyperparameter_tuning/  # Tuning results
```

---

## ✅ Completion Checklist

- [x] Phase 8.5.1: Experiment Audit
- [x] Phase 8.5.2: Data Splitting
- [x] Phase 8.5.3: Preprocessing Pipeline
- [ ] Phase 8.5.4: Baseline Models (notebook created, needs execution)
- [ ] Phase 8.5.5: Cross-Validation (notebook created, needs execution)
- [ ] Phase 8.5.6: Model Comparison (notebook created, needs execution)
- [ ] Phase 8.5.7: Hyperparameter Tuning (notebook created, needs execution)

---

## 🎓 Learning Objectives

This phase demonstrates:

1. **Rigorous ML Methodology**: Proper train/test/CV splitting with leakage prevention
2. **Pipeline Design**: sklearn Pipeline for reproducible preprocessing
3. **Model Comparison**: Statistical testing and multi-criteria evaluation
4. **Hyperparameter Optimization**: Bayesian optimization with Optuna
5. **Performance Assessment**: OOF predictions, stability analysis, bias-variance tradeoff
6. **Documentation**: Comprehensive reporting and artifact management

---

## 📧 Contact

For questions or issues with Phase 8.5 notebooks, refer to:
- Project documentation in `docs/`
- Phase 8.5 planning document
- GitHub issues/PRs for this project

---

**Last Updated**: 2024
**Phase Status**: Notebooks Created - Ready for Execution
**Next Phase**: Test Set Evaluation and Deployment Preparation
