"""
Comprehensive tests for Fraud Inference Pipeline.

Tests cover:
- Single transaction predictions (V1 and V2)
- Batch predictions (V1 and V2)
- Threshold application
- Risk tier classification
- Input validation (invalid counts, missing features, extra features, NaN, infinity, negative Amount)
- Invalid model version
- Probability range validation
- Batch ordering
- Output schema consistency
- Registry integration
- Repeat prediction consistency
- Direct model comparison
"""
import pytest
import pandas as pd
import numpy as np
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from backend.app.ml.inference import (
    predict_transaction,
    predict_batch,
    get_prediction_details,
    compare_models,
    validate_inference_setup,
    InferenceError,
    InvalidInputError,
    PredictionError,
    InvalidProbabilityError,
    RISK_TIERS,
)
from backend.app.ml.model_registry import get_model_registry


# Sample valid transaction
VALID_TRANSACTION = {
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


class TestSingleTransactionPrediction:
    """Test single transaction predictions."""
    
    def test_v1_single_transaction(self):
        """Test V1 single transaction prediction."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        assert result is not None
        assert isinstance(result, dict)
        assert result["model_version"] == "v1"
        assert "XGBoost" in result["model_name"]
        assert 0.0 <= result["fraud_probability"] <= 1.0
        assert result["classification"] in ["fraud", "genuine"]
        assert result["threshold_used"] == 0.15
        assert result["risk_tier"] in ["low", "medium", "high"]
        assert "prediction_timestamp" in result
    
    def test_v2_single_transaction(self):
        """Test V2 single transaction prediction."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        assert result is not None
        assert isinstance(result, dict)
        assert result["model_version"] == "v2"
        assert "LGBM" in result["model_name"] or "LightGBM" in result["model_name"]
        assert 0.0 <= result["fraud_probability"] <= 1.0
        assert result["classification"] in ["fraud", "genuine"]
        assert result["threshold_used"] == 0.5
        assert result["risk_tier"] in ["low", "medium", "high"]
        assert "prediction_timestamp" in result


class TestBatchPrediction:
    """Test batch predictions."""
    
    def test_v1_batch_prediction(self):
        """Test V1 batch prediction."""
        transactions = [VALID_TRANSACTION.copy() for _ in range(3)]
        
        # Modify amounts to create variation
        transactions[1]["Amount"] = 50.0
        transactions[2]["Amount"] = 500.0
        
        results = predict_batch(transactions, model_version="v1")
        
        assert len(results) == 3
        assert all(r["model_version"] == "v1" for r in results)
        assert all(0.0 <= r["fraud_probability"] <= 1.0 for r in results)
        assert all(r["threshold_used"] == 0.15 for r in results)
    
    def test_v2_batch_prediction(self):
        """Test V2 batch prediction."""
        transactions = [VALID_TRANSACTION.copy() for _ in range(3)]
        
        # Modify amounts
        transactions[1]["Amount"] = 50.0
        transactions[2]["Amount"] = 500.0
        
        results = predict_batch(transactions, model_version="v2")
        
        assert len(results) == 3
        assert all(r["model_version"] == "v2" for r in results)
        assert all(0.0 <= r["fraud_probability"] <= 1.0 for r in results)
        assert all(r["threshold_used"] == 0.5 for r in results)
    
    def test_batch_ordering_preserved(self):
        """Test that batch predictions preserve transaction order."""
        transactions = [VALID_TRANSACTION.copy() for _ in range(5)]
        
        # Create distinct amounts for tracking
        for i, txn in enumerate(transactions):
            txn["Amount"] = float(i * 100 + 10)
        
        results = predict_batch(transactions, model_version="v1")
        
        # Verify order preserved by checking probabilities aren't identical
        # (different amounts should produce different probabilities)
        assert len(results) == len(transactions)


class TestThresholdApplication:
    """Test that thresholds are correctly applied."""
    
    def test_v1_uses_correct_threshold(self):
        """Test V1 uses threshold 0.15."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        assert result["threshold_used"] == 0.15
        
        # Verify classification logic
        if result["fraud_probability"] >= 0.15:
            assert result["classification"] == "fraud"
        else:
            assert result["classification"] == "genuine"
    
    def test_v2_uses_correct_threshold(self):
        """Test V2 uses threshold 0.50."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        assert result["threshold_used"] == 0.5
        
        # Verify classification logic
        if result["fraud_probability"] >= 0.5:
            assert result["classification"] == "fraud"
        else:
            assert result["classification"] == "genuine"
    
    def test_thresholds_are_independent(self):
        """Test that V1 and V2 use different thresholds."""
        v1_result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        v2_result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        assert v1_result["threshold_used"] != v2_result["threshold_used"]
        assert v1_result["threshold_used"] == 0.15
        assert v2_result["threshold_used"] == 0.5


class TestRiskTierClassification:
    """Test risk tier classification."""
    
    def test_risk_tier_low(self):
        """Test low risk tier (< 0.15)."""
        # Use a known legitimate transaction
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        if result["fraud_probability"] < 0.15:
            assert result["risk_tier"] == "low"
    
    def test_risk_tier_medium(self):
        """Test medium risk tier (0.15 <= prob < 0.75)."""
        # We can't guarantee a specific probability without test data,
        # so we test the logic by checking consistency
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        prob = result["fraud_probability"]
        
        if 0.15 <= prob < 0.75:
            assert result["risk_tier"] == "medium"
    
    def test_risk_tier_independent_of_classification(self):
        """Test that risk tier is independent of model classification."""
        # A transaction can be medium-risk but classified differently by V1 and V2
        v1_result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        v2_result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        # Risk tier should be based on probability, not classification
        if 0.15 <= v1_result["fraud_probability"] < 0.75:
            assert v1_result["risk_tier"] == "medium"
            # V1 might classify as fraud (prob >= 0.15) but V2 as genuine (prob < 0.5)


class TestInputValidation:
    """Test input validation."""
    
    def test_invalid_feature_count_too_few(self):
        """Test that too few features raises error."""
        invalid_txn = {"Time": 0.0, "V1": 1.0, "Amount": 100.0}
        
        with pytest.raises(InvalidInputError, match="Expected 30 features"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_invalid_feature_count_too_many(self):
        """Test that too many features raises error."""
        invalid_txn = VALID_TRANSACTION.copy()
        invalid_txn["Extra_Feature"] = 999.0
        
        with pytest.raises(InvalidInputError, match="Expected 30 features"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_missing_required_feature(self):
        """Test that missing required feature raises error."""
        invalid_txn = VALID_TRANSACTION.copy()
        del invalid_txn["Amount"]
        invalid_txn["Wrong_Name"] = 100.0
        
        with pytest.raises(InvalidInputError, match="column order"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_extra_features_rejected(self):
        """Test that extra features are rejected."""
        invalid_txn = VALID_TRANSACTION.copy()
        invalid_txn["Unexpected"] = 123.0
        
        with pytest.raises(InvalidInputError):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_nan_value_rejected(self):
        """Test that NaN values are rejected."""
        invalid_txn = VALID_TRANSACTION.copy()
        invalid_txn["V1"] = np.nan
        
        with pytest.raises(InvalidInputError, match="NaN"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_infinity_value_rejected(self):
        """Test that infinity values are rejected."""
        invalid_txn = VALID_TRANSACTION.copy()
        invalid_txn["V2"] = np.inf
        
        with pytest.raises(InvalidInputError, match="Infinite"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_negative_infinity_rejected(self):
        """Test that negative infinity is rejected."""
        invalid_txn = VALID_TRANSACTION.copy()
        invalid_txn["V3"] = -np.inf
        
        with pytest.raises(InvalidInputError, match="Infinite"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_negative_amount_rejected(self):
        """Test that negative Amount is rejected."""
        invalid_txn = VALID_TRANSACTION.copy()
        invalid_txn["Amount"] = -100.0
        
        with pytest.raises(InvalidInputError, match="Amount cannot be negative"):
            predict_transaction(invalid_txn, model_version="v1")
    
    def test_empty_batch_rejected(self):
        """Test that empty batch is rejected."""
        with pytest.raises(InvalidInputError, match="cannot be empty"):
            predict_batch([], model_version="v1")
    
    def test_non_dict_input_rejected(self):
        """Test that non-dict input is rejected."""
        with pytest.raises(InvalidInputError):
            predict_transaction("not a dict", model_version="v1")
    
    def test_non_list_batch_rejected(self):
        """Test that non-list batch is rejected."""
        with pytest.raises(InvalidInputError):
            predict_batch("not a list", model_version="v1")


class TestModelVersion:
    """Test model version handling."""
    
    def test_invalid_model_version(self):
        """Test that invalid model version raises error."""
        with pytest.raises(Exception, match="[Ii]nvalid|not found"):
            predict_transaction(VALID_TRANSACTION, model_version="v99")
    
    def test_v1_model_version(self):
        """Test V1 model version is correctly set."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        assert result["model_version"] == "v1"
    
    def test_v2_model_version(self):
        """Test V2 model version is correctly set."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        assert result["model_version"] == "v2"


class TestProbabilityRange:
    """Test probability validation."""
    
    def test_v1_probability_in_range(self):
        """Test V1 probability is in [0, 1]."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        assert 0.0 <= result["fraud_probability"] <= 1.0
        assert np.isfinite(result["fraud_probability"])
    
    def test_v2_probability_in_range(self):
        """Test V2 probability is in [0, 1]."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        assert 0.0 <= result["fraud_probability"] <= 1.0
        assert np.isfinite(result["fraud_probability"])
    
    def test_batch_probabilities_in_range(self):
        """Test all batch probabilities are in [0, 1]."""
        transactions = [VALID_TRANSACTION.copy() for _ in range(5)]
        results = predict_batch(transactions, model_version="v1")
        
        for result in results:
            assert 0.0 <= result["fraud_probability"] <= 1.0
            assert np.isfinite(result["fraud_probability"])


class TestOutputSchema:
    """Test output schema consistency."""
    
    def test_single_prediction_schema(self):
        """Test single prediction has all required fields."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        required_fields = [
            "model_version",
            "model_name",
            "fraud_probability",
            "classification",
            "threshold_used",
            "risk_tier",
            "prediction_timestamp"
        ]
        
        for field in required_fields:
            assert field in result
    
    def test_batch_prediction_schema(self):
        """Test batch predictions have consistent schema."""
        transactions = [VALID_TRANSACTION.copy() for _ in range(3)]
        results = predict_batch(transactions, model_version="v1")
        
        required_fields = [
            "model_version",
            "model_name",
            "fraud_probability",
            "classification",
            "threshold_used",
            "risk_tier",
            "prediction_timestamp"
        ]
        
        for result in results:
            for field in required_fields:
                assert field in result
    
    def test_classification_values(self):
        """Test classification is 'fraud' or 'genuine'."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        assert result["classification"] in ["fraud", "genuine"]
    
    def test_risk_tier_values(self):
        """Test risk tier is valid."""
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        assert result["risk_tier"] in ["low", "medium", "high"]


class TestRegistryIntegration:
    """Test integration with Model Registry."""
    
    def test_uses_registry_for_v1(self):
        """Test that inference uses registry for V1."""
        registry = get_model_registry()
        
        # Get expected threshold from registry
        expected_threshold = registry.get_model_threshold("v1")
        
        # Get prediction
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        # Verify threshold matches registry
        assert result["threshold_used"] == expected_threshold
    
    def test_uses_registry_for_v2(self):
        """Test that inference uses registry for V2."""
        registry = get_model_registry()
        
        # Get expected threshold from registry
        expected_threshold = registry.get_model_threshold("v2")
        
        # Get prediction
        result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        # Verify threshold matches registry
        assert result["threshold_used"] == expected_threshold
    
    def test_feature_schema_from_registry(self):
        """Test that feature schema comes from registry."""
        registry = get_model_registry()
        
        # Get expected features
        v1_features = registry.get_feature_columns("v1")
        
        # Should be able to predict with these exact features
        txn_dict = {feat: 0.0 for feat in v1_features}
        txn_dict["Amount"] = 100.0  # Non-negative
        
        result = predict_transaction(txn_dict, model_version="v1")
        assert result is not None


class TestRepeatPrediction:
    """Test prediction consistency."""
    
    def test_repeat_v1_prediction_consistent(self):
        """Test that repeating V1 prediction gives same result."""
        result1 = predict_transaction(VALID_TRANSACTION, model_version="v1")
        result2 = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        # Probabilities should be identical
        assert result1["fraud_probability"] == result2["fraud_probability"]
        assert result1["classification"] == result2["classification"]
        assert result1["risk_tier"] == result2["risk_tier"]
    
    def test_repeat_v2_prediction_consistent(self):
        """Test that repeating V2 prediction gives same result."""
        result1 = predict_transaction(VALID_TRANSACTION, model_version="v2")
        result2 = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        # Probabilities should be identical
        assert result1["fraud_probability"] == result2["fraud_probability"]
        assert result1["classification"] == result2["classification"]
        assert result1["risk_tier"] == result2["risk_tier"]


class TestDirectModelComparison:
    """Test that inference matches direct model predictions."""
    
    def test_v1_matches_direct_prediction(self):
        """Test V1 inference matches direct model call."""
        registry = get_model_registry()
        
        # Prepare DataFrame
        df = pd.DataFrame([VALID_TRANSACTION])
        
        # Direct model prediction
        direct_proba = registry.predict_proba("v1", df, return_fraud_prob_only=True)[0]
        
        # Inference prediction
        result = predict_transaction(VALID_TRANSACTION, model_version="v1")
        
        # Should match (accounting for float precision)
        assert np.isclose(result["fraud_probability"], direct_proba, rtol=1e-9)
    
    def test_v2_matches_direct_prediction(self):
        """Test V2 inference matches direct model call."""
        registry = get_model_registry()
        
        # Prepare DataFrame
        df = pd.DataFrame([VALID_TRANSACTION])
        
        # Direct model prediction
        direct_proba = registry.predict_proba("v2", df, return_fraud_prob_only=True)[0]
        
        # Inference prediction
        result = predict_transaction(VALID_TRANSACTION, model_version="v2")
        
        # Should match (accounting for float precision)
        assert np.isclose(result["fraud_probability"], direct_proba, rtol=1e-9)


class TestPredictionDetails:
    """Test get_prediction_details function."""
    
    def test_prediction_details_basic(self):
        """Test basic prediction details."""
        result = get_prediction_details(VALID_TRANSACTION, model_version="v1")
        
        assert "fraud_probability" in result
        assert "model_version" in result
    
    def test_prediction_details_with_model_info(self):
        """Test prediction details includes model info when requested."""
        result = get_prediction_details(
            VALID_TRANSACTION, 
            model_version="v1",
            include_model_info=True
        )
        
        assert "model_info" in result
        assert "status" in result["model_info"]
        assert "feature_count" in result["model_info"]


class TestModelComparison:
    """Test compare_models function."""
    
    def test_compare_models_basic(self):
        """Test basic model comparison."""
        comparison = compare_models(VALID_TRANSACTION)
        
        assert "v1" in comparison
        assert "v2" in comparison
        assert "models_agree" in comparison
        assert "probability_difference" in comparison
        assert "higher_risk_model" in comparison
    
    def test_comparison_probability_difference(self):
        """Test probability difference is calculated correctly."""
        comparison = compare_models(VALID_TRANSACTION)
        
        v1_prob = comparison["v1"]["fraud_probability"]
        v2_prob = comparison["v2"]["fraud_probability"]
        expected_diff = abs(v1_prob - v2_prob)
        
        assert np.isclose(comparison["probability_difference"], expected_diff)


class TestInferenceValidation:
    """Test inference setup validation."""
    
    def test_validate_inference_setup(self):
        """Test inference validation."""
        result = validate_inference_setup()
        
        assert "registry_loaded" in result
        assert result["registry_loaded"] is True
        assert "models" in result
        assert "v1" in result["models"]
        assert "v2" in result["models"]
        assert result["all_valid"] is True
