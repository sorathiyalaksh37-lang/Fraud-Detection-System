#!/usr/bin/env python3
"""
Phase 9.5 - Frontend Integration Testing
Tests all API endpoints that the frontend uses
"""

import sys
sys.path.insert(0, '.')

from backend.app.db.database import engine, Base
Base.metadata.create_all(bind=engine)

from backend.app.main import app
from fastapi.testclient import TestClient
import json

client = TestClient(app)

# Sample transaction with all 30 features
SAMPLE_TRANSACTION = {
    "Time": 0.0,
    "V1": -1.3598071336738,
    "V2": -0.0727811733098497,
    "V3": 2.53634673796914,
    "V4": 1.37815522427443,
    "V5": -0.338320769942518,
    "V6": 0.462387777762292,
    "V7": 0.239598554061257,
    "V8": 0.0986979012610507,
    "V9": 0.363786969611213,
    "V10": 0.0907941719789316,
    "V11": -0.551599533260813,
    "V12": -0.617800855762348,
    "V13": -0.991389847235408,
    "V14": -0.311169353699879,
    "V15": 1.46817697209427,
    "V16": -0.470400525259478,
    "V17": 0.207971241929242,
    "V18": 0.0257905801985591,
    "V19": 0.403992960255733,
    "V20": 0.251412098239705,
    "V21": -0.018306777944153,
    "V22": 0.277837575558899,
    "V23": -0.110473910188767,
    "V24": 0.0669280749146731,
    "V25": 0.128539358273528,
    "V26": -0.189114843888824,
    "V27": 0.133558376740387,
    "V28": -0.0210530534538215,
    "Amount": 149.62
}

print("=" * 70)
print("PHASE 9.5 - FRONTEND INTEGRATION TESTS")
print("=" * 70)

test_results = {
    "passed": 0,
    "failed": 0,
    "total": 0
}

def test(name, condition, details=""):
    """Record test result"""
    test_results["total"] += 1
    if condition:
        test_results["passed"] += 1
        print(f"✓ {name}")
        if details:
            print(f"  {details}")
    else:
        test_results["failed"] += 1
        print(f"✗ {name}")
        if details:
            print(f"  {details}")

print("\n--- Backend Health and Readiness ---")

# Test 1: Health Check
r = client.get('/health')
test(
    "GET /health returns 200",
    r.status_code == 200,
    f"Status: {r.json().get('status')}"
)

# Test 2: Readiness Check
r = client.get('/ready')
test(
    "GET /ready returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    data = r.json()
    test(
        "V1 model is loaded",
        data.get('models_loaded', {}).get('v1') == 'loaded',
        f"V1 status: {data.get('models_loaded', {}).get('v1')}"
    )
    test(
        "V2 model is loaded",
        data.get('models_loaded', {}).get('v2') == 'loaded',
        f"V2 status: {data.get('models_loaded', {}).get('v2')}"
    )
    test(
        "Database is connected",
        data.get('database_status') == 'connected',
        f"DB status: {data.get('database_status')}"
    )

# Test 3: Models Endpoint
print("\n--- Model Information ---")
r = client.get('/api/v1/models')
test(
    "GET /api/v1/models returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    data = r.json()
    test(
        "Returns 2 models",
        len(data.get('models', [])) == 2,
        f"Count: {len(data.get('models', []))}"
    )
    
    models = {m['version']: m for m in data.get('models', [])}
    test(
        "V1 model info present",
        'v1' in models,
        f"Name: {models.get('v1', {}).get('name', 'N/A')}"
    )
    test(
        "V2 model info present",
        'v2' in models,
        f"Name: {models.get('v2', {}).get('name', 'N/A')}"
    )
    
    if 'v1' in models:
        test(
            "V1 threshold is 0.15",
            models['v1'].get('threshold') == 0.15,
            f"Threshold: {models['v1'].get('threshold')}"
        )
    
    if 'v2' in models:
        test(
            "V2 threshold is 0.50",
            models['v2'].get('threshold') == 0.5,
            f"Threshold: {models['v2'].get('threshold')}"
        )

# Test 4: Single Prediction V1
print("\n--- Single Transaction Prediction ---")
r = client.post('/api/v1/predict?model_version=v1', json=SAMPLE_TRANSACTION)
test(
    "POST /api/v1/predict (V1) returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "V1 prediction has classification",
        'classification' in result,
        f"Classification: {result.get('classification')}"
    )
    test(
        "V1 prediction has fraud_probability",
        'fraud_probability' in result,
        f"Probability: {result.get('fraud_probability', 0):.6f}"
    )
    test(
        "V1 prediction has risk_tier",
        'risk_tier' in result,
        f"Risk tier: {result.get('risk_tier')}"
    )
    test(
        "V1 prediction has request_id",
        'request_id' in result and len(result['request_id']) > 0
    )

# Test 5: Single Prediction V2
r = client.post('/api/v1/predict?model_version=v2', json=SAMPLE_TRANSACTION)
test(
    "POST /api/v1/predict (V2) returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "V2 prediction has classification",
        'classification' in result,
        f"Classification: {result.get('classification')}"
    )
    test(
        "V2 prediction has fraud_probability",
        'fraud_probability' in result,
        f"Probability: {result.get('fraud_probability', 0):.6f}"
    )

# Test 6: Batch Prediction
print("\n--- Batch Prediction ---")
batch_data = {
    "transactions": [SAMPLE_TRANSACTION, SAMPLE_TRANSACTION],
    "model_version": "v1"
}
r = client.post('/api/v1/predict/batch', json=batch_data)
test(
    "POST /api/v1/predict/batch returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "Batch prediction returns results array",
        'results' in result and isinstance(result['results'], list)
    )
    test(
        "Batch prediction processes 2 transactions",
        len(result.get('results', [])) == 2,
        f"Count: {len(result.get('results', []))}"
    )

# Test 7: Model Comparison
print("\n--- Model Comparison ---")
r = client.post('/api/v1/predict/compare', json=SAMPLE_TRANSACTION)
test(
    "POST /api/v1/predict/compare returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "Comparison has v1_prediction",
        'v1_prediction' in result
    )
    test(
        "Comparison has v2_prediction",
        'v2_prediction' in result
    )

# Test 8: Transaction History
print("\n--- Transaction History ---")
r = client.get('/api/v1/history?page=1&page_size=10')
test(
    "GET /api/v1/history returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "History has total count",
        'total' in result
    )
    test(
        "History has predictions array",
        'predictions' in result and isinstance(result['predictions'], list)
    )
    print(f"  Total predictions in DB: {result.get('total', 0)}")

# Test 9: Monitoring Summary
print("\n--- Monitoring Endpoints ---")
r = client.get('/api/v1/monitoring/summary')
test(
    "GET /api/v1/monitoring/summary returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "Summary has total_predictions",
        'total_predictions' in result
    )
    test(
        "Summary has fraud_rate",
        'fraud_rate' in result
    )
    test(
        "Summary has risk_tier_distribution",
        'risk_tier_distribution' in result
    )

# Test 10: Drift Monitoring
r = client.get('/api/v1/monitoring/drift?window_hours=24')
test(
    "GET /api/v1/monitoring/drift returns 200",
    r.status_code == 200
)
if r.status_code == 200:
    result = r.json()
    test(
        "Drift response has overall_status",
        'overall_status' in result
    )
    test(
        "Drift response has drift_metrics array",
        'drift_metrics' in result and isinstance(result['drift_metrics'], list)
    )
    # Check if drift metrics are placeholders
    if len(result.get('drift_metrics', [])) > 0:
        print(f"  ⚠️  Drift metrics are PLACEHOLDERS (PSI values: 0.05, 0.08)")
        print(f"  ⚠️  Requires baseline configuration for production use")

# Test 11: Invalid Model Version
print("\n--- Error Handling ---")
r = client.post('/api/v1/predict?model_version=v3', json=SAMPLE_TRANSACTION)
test(
    "Invalid model version returns 400",
    r.status_code == 400,
    f"Status: {r.status_code}"
)

# Test 12: Missing Features
invalid_tx = {"Time": 0, "Amount": 100}
r = client.post('/api/v1/predict?model_version=v1', json=invalid_tx)
test(
    "Incomplete transaction returns 422",
    r.status_code == 422,
    f"Status: {r.status_code}"
)

# Test 13: Negative Amount
negative_tx = SAMPLE_TRANSACTION.copy()
negative_tx["Amount"] = -100.0
r = client.post('/api/v1/predict?model_version=v1', json=negative_tx)
test(
    "Negative amount is handled",
    r.status_code in [200, 400, 422],
    f"Status: {r.status_code}"
)

# Summary
print("\n" + "=" * 70)
print(f"TEST SUMMARY")
print("=" * 70)
print(f"Total Tests: {test_results['total']}")
print(f"Passed: {test_results['passed']} ✓")
print(f"Failed: {test_results['failed']} ✗")
print(f"Success Rate: {100 * test_results['passed'] / test_results['total']:.1f}%")

if test_results['failed'] == 0:
    print("\n✓ All frontend integration tests passed!")
    sys.exit(0)
else:
    print(f"\n✗ {test_results['failed']} test(s) failed")
    sys.exit(1)
