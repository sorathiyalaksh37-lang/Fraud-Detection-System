import React, { useState } from 'react';
import { AlertCircle, CheckCircle, FileSearch } from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { predictSingle } from '../services/fraudApi';

const FEATURES = [
  'Time',
  'V1',
  'V2',
  'V3',
  'V4',
  'V5',
  'V6',
  'V7',
  'V8',
  'V9',
  'V10',
  'V11',
  'V12',
  'V13',
  'V14',
  'V15',
  'V16',
  'V17',
  'V18',
  'V19',
  'V20',
  'V21',
  'V22',
  'V23',
  'V24',
  'V25',
  'V26',
  'V27',
  'V28',
  'Amount',
];

const SAMPLE_TRANSACTION = {
  Time: 0.0,
  V1: -1.3598071336738,
  V2: -0.0727811733098497,
  V3: 2.53634673796914,
  V4: 1.37815522427443,
  V5: -0.338320769942518,
  V6: 0.462387777762292,
  V7: 0.239598554061257,
  V8: 0.0986979012610507,
  V9: 0.363786969611213,
  V10: 0.0907941719789316,
  V11: -0.551599533260813,
  V12: -0.617800855762348,
  V13: -0.991389847235408,
  V14: -0.311169353699879,
  V15: 1.46817697209427,
  V16: -0.470400525259478,
  V17: 0.207971241929242,
  V18: 0.0257905801985591,
  V19: 0.403992960255733,
  V20: 0.251412098239705,
  V21: -0.018306777944153,
  V22: 0.277837575558899,
  V23: -0.110473910188767,
  V24: 0.0669280749146731,
  V25: 0.128539358273528,
  V26: -0.189114843888824,
  V27: 0.133558376740387,
  V28: -0.0210530534538215,
  Amount: 149.62,
};

const SinglePrediction = () => {
  const [formData, setFormData] = useState(SAMPLE_TRANSACTION);
  const [modelVersion, setModelVersion] = useState('v1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  const validateForm = () => {
    const errors = {};

    FEATURES.forEach((feature) => {
      const value = formData[feature];

      if (value === '' || value === null || value === undefined) {
        errors[feature] = 'Required';
        return;
      }

      const numValue = parseFloat(value);

      if (isNaN(numValue)) {
        errors[feature] = 'Must be a number';
        return;
      }

      if (!isFinite(numValue)) {
        errors[feature] = 'Must be finite (no Infinity or NaN)';
        return;
      }

      if (feature === 'Time' && numValue < 0) {
        errors[feature] = 'Time must be >= 0';
        return;
      }

      if (feature === 'Amount' && numValue < 0) {
        errors[feature] = 'Amount must be >= 0';
        return;
      }
    });

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (feature, value) => {
    setFormData((prev) => ({
      ...prev,
      [feature]: value,
    }));
    // Clear validation error for this field
    if (validationErrors[feature]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[feature];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      setError('Please fix validation errors before submitting');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Convert all values to numbers
      const transaction = {};
      FEATURES.forEach((feature) => {
        transaction[feature] = parseFloat(formData[feature]);
      });

      const response = await predictSingle(transaction, modelVersion);
      setResult(response);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const loadSampleData = () => {
    setFormData(SAMPLE_TRANSACTION);
    setValidationErrors({});
    setError(null);
  };

  const clearForm = () => {
    const emptyData = {};
    FEATURES.forEach((feature) => {
      emptyData[feature] = '';
    });
    setFormData(emptyData);
    setValidationErrors({});
    setError(null);
    setResult(null);
  };

  const getRiskColor = (riskTier) => {
    switch (riskTier) {
      case 'low':
        return 'green';
      case 'medium':
        return 'yellow';
      case 'high':
        return 'red';
      default:
        return 'gray';
    }
  };

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <Card>
        <div className="flex items-start">
          <FileSearch className="w-5 h-5 text-primary-500 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-medium text-gray-900">Single Transaction Prediction</h3>
            <p className="mt-1 text-sm text-gray-600">
              Enter all 30 required features for fraud detection. The model requires Time, V1-V28
              (PCA anonymized features), and Amount. All values must be numeric and finite.
            </p>
            <div className="mt-2 flex gap-2">
              <button onClick={loadSampleData} className="btn btn-secondary text-sm">
                Load Sample
              </button>
              <button onClick={clearForm} className="btn btn-secondary text-sm">
                Clear Form
              </button>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-2">
          <Card title="Transaction Input" subtitle="Enter all 30 features">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Model Selection */}
              <div>
                <label className="label">Model Version</label>
                <select
                  value={modelVersion}
                  onChange={(e) => setModelVersion(e.target.value)}
                  className="input"
                >
                  <option value="v1">Version 1 (XGBoost, threshold 0.15)</option>
                  <option value="v2">Version 2 (LightGBM, threshold 0.50)</option>
                </select>
              </div>

              {/* Feature Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {FEATURES.map((feature) => (
                  <div key={feature}>
                    <label className="label">{feature}</label>
                    <input
                      type="number"
                      step="any"
                      value={formData[feature]}
                      onChange={(e) => handleInputChange(feature, e.target.value)}
                      className={`input ${validationErrors[feature] ? 'border-red-500' : ''}`}
                      disabled={loading}
                    />
                    {validationErrors[feature] && (
                      <p className="mt-1 text-xs text-red-600">{validationErrors[feature]}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex">
                    <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end">
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? 'Predicting...' : 'Predict Fraud'}
                </button>
              </div>
            </form>
          </Card>
        </div>

        {/* Result Panel */}
        <div>
          {loading && (
            <Card>
              <LoadingSpinner text="Processing prediction..." />
            </Card>
          )}

          {result && (
            <Card title="Prediction Result">
              <div className="space-y-4">
                {/* Classification */}
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  {result.classification === 'fraud' ? (
                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-2" />
                  ) : (
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                  )}
                  <p className="text-sm text-gray-600 mb-1">Classification</p>
                  <p className="text-2xl font-bold text-gray-900 capitalize">
                    {result.classification}
                  </p>
                </div>

                {/* Fraud Probability */}
                <div>
                  <p className="text-sm text-gray-600 mb-2">Fraud Probability</p>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-2xl font-bold text-gray-900">
                      {(result.fraud_probability * 100).toFixed(4)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-red-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${result.fraud_probability * 100}%` }}
                    />
                  </div>
                </div>

                {/* Risk Tier */}
                <div>
                  <p className="text-sm text-gray-600 mb-2">Risk Tier</p>
                  <Badge variant={getRiskColor(result.risk_tier)} size="lg">
                    {result.risk_tier.toUpperCase()}
                  </Badge>
                </div>

                {/* Model Info */}
                <div className="pt-4 border-t border-gray-200 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Model</span>
                    <span className="font-medium text-gray-900">{result.model_version}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Threshold</span>
                    <span className="font-medium text-gray-900">{result.threshold_used}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Latency</span>
                    <span className="font-medium text-gray-900">
                      {result.latency_ms.toFixed(2)} ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Amount</span>
                    <span className="font-medium text-gray-900">
                      ${result.amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Request ID</span>
                    <span className="font-mono text-xs text-gray-900">
                      {result.request_id.substring(0, 8)}...
                    </span>
                  </div>
                </div>

                {/* Timestamp */}
                <div className="pt-2 text-xs text-gray-500">
                  Predicted at: {new Date(result.prediction_timestamp).toLocaleString()}
                </div>
              </div>
            </Card>
          )}

          {!loading && !result && (
            <Card>
              <div className="text-center py-8 text-gray-500">
                <FileSearch className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p className="text-sm">Enter transaction details and click Predict</p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Risk Tier Information */}
      <Card title="Risk Tier Information" subtitle="Application-level risk classification">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-green-200 bg-green-50 rounded-lg p-4">
            <Badge variant="low" size="sm">
              LOW RISK
            </Badge>
            <p className="mt-2 text-sm text-gray-700">
              Fraud probability &lt; 0.15 (15%)
            </p>
          </div>
          <div className="border border-yellow-200 bg-yellow-50 rounded-lg p-4">
            <Badge variant="medium" size="sm">
              MEDIUM RISK
            </Badge>
            <p className="mt-2 text-sm text-gray-700">
              Fraud probability 0.15 - 0.75 (15% - 75%)
            </p>
          </div>
          <div className="border border-red-200 bg-red-50 rounded-lg p-4">
            <Badge variant="high" size="sm">
              HIGH RISK
            </Badge>
            <p className="mt-2 text-sm text-gray-700">
              Fraud probability ≥ 0.75 (75%+)
            </p>
          </div>
        </div>
        <div className="mt-4 text-sm text-gray-600">
          <strong>Note:</strong> Risk tiers are independent of model classification thresholds. V1
          uses threshold 0.15 and V2 uses threshold 0.50 for binary fraud/genuine classification.
        </div>
      </Card>
    </div>
  );
};

export default SinglePrediction;
