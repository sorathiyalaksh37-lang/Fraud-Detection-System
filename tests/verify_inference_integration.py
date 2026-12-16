"""
Integration verification for inference pipeline.

Compares inference predictions against direct model predictions
on historical test data to verify consistency.
"""
import sys
from pathlib import Path
import pandas as pd
import numpy as np

# Add project root
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from backend.app.ml.inference import predict_transaction, predict_batch
from backend.app.ml.model_registry import get_model_registry


def verify_inference_integration():
    """
    Verify inference pipeline matches direct model predictions.
    
    Uses small sample of historical test data without labels.
    """
    print("=" * 80)
    print("INFERENCE INTEGRATION VERIFICATION")
    print("=" * 80)
    print()
    
    # Load registry
    registry = get_model_registry()
    
    # Load small sample of test data
    test_data_path = project_root / "data" / "processed" / "X_test.csv"
    
    if not test_data_path.exists():
        print("⚠ Test data not found, skipping integration verification")
        print(f"  Expected: {test_data_path}")
        return
    
    # Load first 10 rows as sample
    df_test = pd.read_csv(test_data_path, nrows=10)
    
    print(f"Loaded {len(df_test)} test transactions")
    print()
    
    # Verify V1 inference
    print("=" * 80)
    print("V1 (XGBoost) VERIFICATION")
    print("=" * 80)
    
    v1_matches = []
    v1_max_diff = 0.0
    
    for idx, row in df_test.iterrows():
        transaction = row.to_dict()
        
        # Direct prediction
        df_single = pd.DataFrame([transaction])
        direct_proba = registry.predict_proba("v1", df_single, return_fraud_prob_only=True)[0]
        
        # Inference prediction
        inference_result = predict_transaction(transaction, model_version="v1")
        inference_proba = inference_result["fraud_probability"]
        
        # Compare
        diff = abs(direct_proba - inference_proba)
        v1_max_diff = max(v1_max_diff, diff)
        matches = np.isclose(direct_proba, inference_proba, rtol=1e-9, atol=1e-15)
        v1_matches.append(matches)
        
        if idx < 3:  # Print first 3
            print(f"Transaction {idx}:")
            print(f"  Direct:    {direct_proba:.15f}")
            print(f"  Inference: {inference_proba:.15f}")
            print(f"  Diff:      {diff:.2e}")
            print(f"  Match:     {matches}")
            print()
    
    v1_match_rate = sum(v1_matches) / len(v1_matches)
    print(f"V1 Match Rate: {v1_match_rate:.1%} ({sum(v1_matches)}/{len(v1_matches)})")
    print(f"V1 Max Difference: {v1_max_diff:.2e}")
    print()
    
    # Verify V2 inference
    print("=" * 80)
    print("V2 (LightGBM Pipeline) VERIFICATION")
    print("=" * 80)
    
    v2_matches = []
    v2_max_diff = 0.0
    
    for idx, row in df_test.iterrows():
        transaction = row.to_dict()
        
        # Direct prediction
        df_single = pd.DataFrame([transaction])
        direct_proba = registry.predict_proba("v2", df_single, return_fraud_prob_only=True)[0]
        
        # Inference prediction
        inference_result = predict_transaction(transaction, model_version="v2")
        inference_proba = inference_result["fraud_probability"]
        
        # Compare
        diff = abs(direct_proba - inference_proba)
        v2_max_diff = max(v2_max_diff, diff)
        matches = np.isclose(direct_proba, inference_proba, rtol=1e-9, atol=1e-15)
        v2_matches.append(matches)
        
        if idx < 3:  # Print first 3
            print(f"Transaction {idx}:")
            print(f"  Direct:    {direct_proba:.15f}")
            print(f"  Inference: {inference_proba:.15f}")
            print(f"  Diff:      {diff:.2e}")
            print(f"  Match:     {matches}")
            print()
    
    v2_match_rate = sum(v2_matches) / len(v2_matches)
    print(f"V2 Match Rate: {v2_match_rate:.1%} ({sum(v2_matches)}/{len(v2_matches)})")
    print(f"V2 Max Difference: {v2_max_diff:.2e}")
    print()
    
    # Verify batch predictions
    print("=" * 80)
    print("BATCH PREDICTION VERIFICATION")
    print("=" * 80)
    
    # Convert first 5 to list of dicts
    transactions = df_test.head(5).to_dict('records')
    
    # Batch prediction
    batch_results = predict_batch(transactions, model_version="v1")
    
    # Compare to individual predictions
    batch_match = True
    for i, (txn, batch_result) in enumerate(zip(transactions, batch_results)):
        single_result = predict_transaction(txn, model_version="v1")
        
        if not np.isclose(batch_result["fraud_probability"], single_result["fraud_probability"]):
            batch_match = False
            print(f"⚠ Batch mismatch at index {i}")
    
    if batch_match:
        print("✓ Batch predictions match individual predictions")
    print()
    
    # Verify thresholds
    print("=" * 80)
    print("THRESHOLD VERIFICATION")
    print("=" * 80)
    
    v1_threshold = registry.get_model_threshold("v1")
    v2_threshold = registry.get_model_threshold("v2")
    
    print(f"V1 Threshold (registry): {v1_threshold}")
    print(f"V2 Threshold (registry): {v2_threshold}")
    
    # Check inference uses correct thresholds
    sample_txn = transactions[0]
    v1_result = predict_transaction(sample_txn, model_version="v1")
    v2_result = predict_transaction(sample_txn, model_version="v2")
    
    print(f"V1 Threshold (inference): {v1_result['threshold_used']}")
    print(f"V2 Threshold (inference): {v2_result['threshold_used']}")
    
    threshold_match = (
        v1_result['threshold_used'] == v1_threshold and
        v2_result['threshold_used'] == v2_threshold
    )
    
    if threshold_match:
        print("✓ Thresholds match registry")
    else:
        print("✗ Threshold mismatch!")
    print()
    
    # Summary
    print("=" * 80)
    print("VERIFICATION SUMMARY")
    print("=" * 80)
    
    all_pass = (
        v1_match_rate == 1.0 and
        v2_match_rate == 1.0 and
        batch_match and
        threshold_match
    )
    
    if all_pass:
        print("✓ ALL VERIFICATIONS PASSED")
        print()
        print("  ✓ V1 inference matches direct model predictions")
        print("  ✓ V2 inference matches direct model predictions")
        print("  ✓ Batch predictions match individual predictions")
        print("  ✓ Thresholds match registry")
    else:
        print("⚠ SOME VERIFICATIONS FAILED")
        if v1_match_rate < 1.0:
            print(f"  ✗ V1 match rate: {v1_match_rate:.1%}")
        if v2_match_rate < 1.0:
            print(f"  ✗ V2 match rate: {v2_match_rate:.1%}")
        if not batch_match:
            print("  ✗ Batch prediction mismatch")
        if not threshold_match:
            print("  ✗ Threshold mismatch")
    
    print()
    print("=" * 80)
    
    return all_pass


if __name__ == "__main__":
    verify_inference_integration()
