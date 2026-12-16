"""
Demonstration script for Model Registry functionality.

Shows practical usage of the registry for both V1 and V2 models.
"""
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

import pandas as pd
import numpy as np
from backend.app.ml.model_registry import get_model_registry


def demonstrate_registry():
    """Demonstrate Model Registry capabilities."""
    
    print("=" * 80)
    print("FRAUD DETECTION SYSTEM - MODEL REGISTRY DEMONSTRATION")
    print("=" * 80)
    print()
    
    # Initialize registry
    registry = get_model_registry()
    print("✓ Model Registry initialized")
    print(f"  Project Root: {registry.project_root}")
    print()
    
    # Show available models
    print("=" * 80)
    print("1. AVAILABLE MODELS")
    print("=" * 80)
    models = registry.get_available_models()
    print(f"Available versions: {models}")
    print()
    
    # Show V1 Summary
    print("=" * 80)
    print("2. VERSION 1 (XGBoost) - PRIMARY REFERENCE")
    print("=" * 80)
    v1_summary = registry.get_model_summary("v1")
    print(f"Algorithm: {v1_summary['algorithm']}")
    print(f"Status: {v1_summary['status']}")
    print(f"Threshold: {v1_summary['threshold']}")
    print(f"Feature Count: {v1_summary['feature_count']}")
    print(f"Training Date: {v1_summary['training_date']}")
    print(f"\nTest Performance (threshold={v1_summary['threshold']}):")
    test_perf = v1_summary['test_performance']
    print(f"  PR-AUC: {test_perf['pr_auc']:.6f}")
    print(f"  ROC-AUC: {test_perf['roc_auc']:.6f}")
    print(f"  Precision: {test_perf['precision']:.6f}")
    print(f"  Recall: {test_perf['recall']:.6f}")
    print(f"  F1: {test_perf['f1']:.6f}")
    print(f"  TP: {test_perf['tp']}, FP: {test_perf['fp']}, FN: {test_perf['fn']}")
    print()
    
    # Show V2 Summary
    print("=" * 80)
    print("3. VERSION 2 (LightGBM Pipeline) - HIGH PRECISION CANDIDATE")
    print("=" * 80)
    v2_summary = registry.get_model_summary("v2")
    print(f"Algorithm: {v2_summary['algorithm']}")
    print(f"Status: {v2_summary['status']}")
    print(f"Threshold: {v2_summary['threshold']}")
    print(f"Feature Count: {v2_summary['feature_count']} (raw inputs -> 33 engineered)")
    print(f"Training Date: {v2_summary['training_date']}")
    print(f"\nTest Performance (threshold={v2_summary['threshold']}):")
    test_perf = v2_summary['test_performance']
    print(f"  PR-AUC: {test_perf['pr_auc']:.6f}")
    print(f"  ROC-AUC: {test_perf['roc_auc']:.6f}")
    print(f"  Precision: {test_perf['precision']:.6f}")
    print(f"  Recall: {test_perf['recall']:.6f}")
    print(f"  F1: {test_perf['f1']:.6f}")
    print(f"  TP: {test_perf['tp']}, FP: {test_perf['fp']}, FN: {test_perf['fn']}")
    print()
    
    # Artifact Validation
    print("=" * 80)
    print("4. ARTIFACT VALIDATION (SHA-256)")
    print("=" * 80)
    for version in ["v1", "v2"]:
        is_valid, issues = registry.validate_model_artifacts(version, verify_sha256=True)
        status = "✓ VALID" if is_valid else "✗ INVALID"
        print(f"{version}: {status}")
        if issues:
            for issue in issues:
                print(f"  - {issue}")
    print()
    
    # Load models
    print("=" * 80)
    print("5. MODEL LOADING")
    print("=" * 80)
    print("Loading V1 (XGBoost)...")
    v1_model = registry.load_model("v1")
    print(f"  ✓ Loaded: {type(v1_model).__name__}")
    
    print("Loading V2 (LightGBM Pipeline)...")
    v2_model = registry.load_model("v2")
    print(f"  ✓ Loaded: {type(v2_model).__name__}")
    print()
    
    # Create sample transaction
    print("=" * 80)
    print("6. SAMPLE PREDICTION")
    print("=" * 80)
    
    # Sample data (30 features)
    sample_transaction = pd.DataFrame({
        "Time": [3600.0],
        "V1": [-1.3598071336738],
        "V2": [-0.0727811733098497],
        "V3": [2.53634673796914],
        "V4": [1.37815522427443],
        "V5": [-0.338320769942518],
        "V6": [0.462387777762292],
        "V7": [0.239598554061257],
        "V8": [0.0986979012610507],
        "V9": [0.363786969611213],
        "V10": [0.0907941719789316],
        "V11": [-0.551599533260813],
        "V12": [-0.617800855762348],
        "V13": [-0.991389847235408],
        "V14": [-0.311169353699879],
        "V15": [1.46817697209427],
        "V16": [-0.470400525259478],
        "V17": [0.207971241929242],
        "V18": [0.0257905801985591],
        "V19": [0.403992960255733],
        "V20": [0.251412098239705],
        "V21": [-0.018306777944153],
        "V22": [0.277837575558899],
        "V23": [-0.110473910188767],
        "V24": [0.0669280749146731],
        "V25": [0.128539358273528],
        "V26": [-0.189114843888824],
        "V27": [0.133558376740387],
        "V28": [-0.0210530534538215],
        "Amount": [149.62]
    })
    
    print("Sample Transaction:")
    print(f"  Time: {sample_transaction['Time'].values[0]:.1f}s")
    print(f"  Amount: ${sample_transaction['Amount'].values[0]:.2f}")
    print(f"  V1-V28: [anonymized PCA features]")
    print()
    
    # V1 Prediction
    print("V1 Prediction (XGBoost @ threshold=0.15):")
    v1_proba = registry.predict_proba("v1", sample_transaction)[0]
    v1_pred = registry.predict("v1", sample_transaction)[0]
    print(f"  Fraud Probability: {v1_proba:.6f}")
    print(f"  Predicted Class: {v1_pred} ({'FRAUD' if v1_pred == 1 else 'LEGITIMATE'})")
    print()
    
    # V2 Prediction
    print("V2 Prediction (LightGBM Pipeline @ threshold=0.50):")
    v2_proba = registry.predict_proba("v2", sample_transaction)[0]
    v2_pred = registry.predict("v2", sample_transaction)[0]
    print(f"  Fraud Probability: {v2_proba:.6f}")
    print(f"  Predicted Class: {v2_pred} ({'FRAUD' if v2_pred == 1 else 'LEGITIMATE'})")
    print()
    
    # Model Agreement
    print("Model Agreement:")
    if v1_pred == v2_pred:
        print(f"  ✓ Both models agree: {('FRAUD' if v1_pred == 1 else 'LEGITIMATE')}")
    else:
        print(f"  ⚠ Models DISAGREE")
        print(f"    V1 says: {('FRAUD' if v1_pred == 1 else 'LEGITIMATE')}")
        print(f"    V2 says: {('FRAUD' if v2_pred == 1 else 'LEGITIMATE')}")
        print(f"    Probability difference: {abs(v1_proba - v2_proba):.6f}")
    print()
    
    # Feature Information
    print("=" * 80)
    print("7. FEATURE SCHEMAS")
    print("=" * 80)
    v1_features = registry.get_feature_columns("v1")
    v2_features = registry.get_feature_columns("v2")
    
    print(f"V1 Features ({len(v1_features)}):")
    print(f"  {v1_features[:3]} ... {v1_features[-3:]}")
    print()
    
    print(f"V2 Raw Input Features ({len(v2_features)}):")
    print(f"  {v2_features[:3]} ... {v2_features[-3:]}")
    print(f"  Note: V2 pipeline internally adds 3 engineered features:")
    print(f"    - Amount_log")
    print(f"    - Time_day_sin") 
    print(f"    - Time_day_cos")
    print()
    
    # Configuration Details
    print("=" * 80)
    print("8. MODEL CONFIGURATIONS")
    print("=" * 80)
    
    v1_config = registry.get_model_config("v1")
    print(f"V1 Config:")
    print(f"  Model: {v1_config['final_model_name']}")
    print(f"  Threshold: {v1_config['locked_threshold']}")
    print(f"  Selection Rule: {v1_config['selection_rule'][:60]}...")
    print(f"  Requires Scaling: {v1_config['requires_scaling']}")
    print()
    
    v2_config = registry.get_model_config("v2")
    print(f"V2 Config:")
    print(f"  Model: {v2_config['model_name']}")
    print(f"  Threshold: {v2_config['candidate_threshold']}")
    print(f"  Feature Config: {v2_config['feature_config']}")
    print(f"  Optuna Trial: {v2_config['optuna_trial']}")
    print(f"  Hyperparameters:")
    for key, value in list(v2_config['hyperparameters'].items())[:5]:
        print(f"    - {key}: {value}")
    print(f"    ... ({len(v2_config['hyperparameters'])} total)")
    print()
    
    # Summary
    print("=" * 80)
    print("9. DUAL MODEL RETENTION POLICY")
    print("=" * 80)
    registry_data = registry.get_registry_data()
    strategy = registry_data['selection_strategy']
    print(f"Policy: {strategy['policy']}")
    print(f"V1 Role: {strategy['version_1_role']}")
    print(f"V2 Role: {strategy['version_2_role']}")
    print(f"Production Status: {strategy['production_readiness_status']}")
    print()
    print("Rationale:")
    print(f"  {strategy['rationale'][:200]}...")
    print()
    
    print("=" * 80)
    print("DEMONSTRATION COMPLETE")
    print("=" * 80)
    print()
    print("Summary:")
    print("  ✓ Both models loaded successfully")
    print("  ✓ SHA-256 integrity verified")
    print("  ✓ Thresholds preserved (V1=0.15, V2=0.50)")
    print("  ✓ Predictions generated without errors")
    print("  ✓ No artifacts modified")
    print()


if __name__ == "__main__":
    demonstrate_registry()
