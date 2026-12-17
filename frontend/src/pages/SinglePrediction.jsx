import React, { useState } from 'react';
import { AlertCircle, CheckCircle, FileSearch, HelpCircle, Lightbulb, ChevronDown, AlertTriangle } from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { predictSingle } from '../services/fraudApi';
import { SAMPLE_TRANSACTIONS, getSampleOptions } from '../data/sampleTransactions';

const FEATURES = [
  'Time', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10',
  'V11', 'V12', 'V13', 'V14', 'V15', 'V16', 'V17', 'V18', 'V19', 'V20',
  'V21', 'V22', 'V23', 'V24', 'V25', 'V26', 'V27', 'V28', 'Amount'
];

const SinglePrediction = () => {
  const [mode, setMode] = useState('sample'); // 'sample' or 'advanced'
  const [selectedSampleId, setSelectedSampleId] = useState('sample_001');
  const [formData, setFormData] = useState({});
  const [modelVersion, setModelVersion] = useState('v1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [showHelp, setShowHelp] = useState(false);

  const sampleOptions = getSampleOptions();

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
        errors[feature] = 'Must be finite';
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
    setFormData((prev) => ({ ...prev, [feature]: value }));
    if (validationErrors[feature]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[feature];
        return newErrors;
      });
    }
  };

  const handleSampleSelect = (sampleId) => {
    setSelectedSampleId(sampleId);
    const sample = SAMPLE_TRANSACTIONS.find(s => s.id === sampleId);
    if (sample) {
      setFormData(sample.data);
      setValidationErrors({});
      setError(null);
      setResult(null);
    }
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setError(null);
    setResult(null);
    if (newMode === 'sample' && !selectedSampleId) {
      handleSampleSelect('sample_001');
    } else if (newMode === 'advanced' && Object.keys(formData).length === 0) {
      // Initialize empty form
      const emptyData = {};
      FEATURES.forEach(f => emptyData[f] = '');
      setFormData(emptyData);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const transaction = mode === 'sample'
      ? SAMPLE_TRANSACTIONS.find(s => s.id === selectedSampleId).data
      : formData;

    // Validate advanced mode
    if (mode === 'advanced') {
      setFormData(transaction); // Update formData with current values
      if (!validateForm()) {
        setError('Please fix validation errors before submitting');
        return;
      }
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const numericTransaction = {};
      FEATURES.forEach((feature) => {
        numericTransaction[feature] = parseFloat(transaction[feature]);
      });

      const response = await predictSingle(numericTransaction, modelVersion);
      setResult(response);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskTier) => {
    switch (riskTier) {
      case 'low': return 'green';
      case 'medium': return 'yellow';
      case 'high': return 'red';
      default: return 'gray';
    }
  };

  const selectedSample = SAMPLE_TRANSACTIONS.find(s => s.id === selectedSampleId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <FileSearch className="w-8 h-8 text-blue-600" />
          Transaction Fraud Check
        </h1>
        <p className="mt-2 text-gray-600">
          Analyze individual transactions using advanced machine learning models
        </p>
      </div>

      {/* Help Section Toggle */}
      <Card className="mb-6 bg-blue-50 border-blue-200">
        <button
          onClick={() => setShowHelp(!showHelp)}
          className="w-full flex items-start justify-between text-left"
        >
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900">How Fraud Detection Works</h3>
              <p className="text-sm text-gray-600 mt-1">
                {showHelp ? 'Click to collapse' : 'Click to learn about the prediction process'}
              </p>
            </div>
          </div>
          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
        </button>

        {showHelp && (
          <div className="mt-4 pt-4 border-t border-blue-200 space-y-3 text-sm text-gray-700">
            <p>
              <strong>What is fraud detection?</strong> Our system analyzes transaction patterns to identify potentially fraudulent credit card activity.
            </p>
            <p>
              <strong>How does it work?</strong> Two machine learning models (V1: XGBoost, V2: LightGBM) examine 30 transaction features to calculate a fraud probability score.
            </p>
            <p>
              <strong>What are V1-V28 features?</strong> These are anonymized PCA (Principal Component Analysis) features from the original credit card dataset. They cannot be derived from simple merchant names or amounts - they represent complex transaction patterns.
            </p>
            <p>
              <strong>Model Thresholds:</strong> V1 uses a 0.15 threshold (more sensitive), V2 uses 0.50 (balanced). A transaction is flagged as fraud if its probability exceeds the threshold.
            </p>
          </div>
        )}
      </Card>

      {/* Mode Selection */}
      <div className="mb-6">
        <div className="flex gap-3">
          <button
            onClick={() => handleModeChange('sample')}
            className={`flex-1 py-4 px-6 rounded-lg border-2 transition-all ${
              mode === 'sample'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            <Lightbulb className="w-6 h-6 mx-auto mb-2" />
            <div className="font-semibold">Try a Sample Transaction</div>
            <div className="text-sm mt-1 opacity-80">Use verified test data</div>
          </button>

          <button
            onClick={() => handleModeChange('advanced')}
            className={`flex-1 py-4 px-6 rounded-lg border-2 transition-all ${
              mode === 'advanced'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            <FileSearch className="w-6 h-6 mx-auto mb-2" />
            <div className="font-semibold">Advanced Model Testing</div>
            <div className="text-sm mt-1 opacity-80">Enter all 30 features manually</div>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-2">
          <Card>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Model Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Fraud Detection Model
                </label>
                <select
                  value={modelVersion}
                  onChange={(e) => setModelVersion(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="v1">Version 1 - XGBoost (Threshold: 0.15, High Sensitivity)</option>
                  <option value="v2">Version 2 - LightGBM (Threshold: 0.50, Balanced)</option>
                </select>
              </div>

              {/* Sample Mode */}
              {mode === 'sample' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Choose Sample Transaction
                    </label>
                    <select
                      value={selectedSampleId}
                      onChange={(e) => handleSampleSelect(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {sampleOptions.map(option => (
                        <option key={option.id} value={option.id}>
                          {option.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedSample && (
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <h4 className="font-medium text-gray-900 mb-2">Sample Details</h4>
                      <p className="text-sm text-gray-600 mb-3">{selectedSample.description}</p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-gray-500">Amount:</span>
                          <span className="ml-2 font-medium">€{selectedSample.data.Amount.toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Expected:</span>
                          <span className="ml-2 font-medium capitalize">{selectedSample.expected_classification}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Advanced Mode */}
              {mode === 'advanced' && (
                <div className="space-y-4">
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <div className="flex gap-2">
                      <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-yellow-800">
                        <strong>Advanced Mode:</strong> This requires all 30 original model features (Time, V1-V28, Amount). V1-V28 are PCA-transformed anonymized features that cannot be derived from simple transaction details.
                      </div>
                    </div>
                  </div>

                  {/* Feature Groups */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Transaction Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Time <span className="text-gray-500">(seconds elapsed)</span>
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={formData.Time || ''}
                          onChange={(e) => handleInputChange('Time', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg ${validationErrors.Time ? 'border-red-500' : 'border-gray-300'}`}
                          disabled={loading}
                        />
                        {validationErrors.Time && (
                          <p className="mt-1 text-xs text-red-600">{validationErrors.Time}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Amount <span className="text-gray-500">(EUR)</span>
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={formData.Amount || ''}
                          onChange={(e) => handleInputChange('Amount', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg ${validationErrors.Amount ? 'border-red-500' : 'border-gray-300'}`}
                          disabled={loading}
                        />
                        {validationErrors.Amount && (
                          <p className="mt-1 text-xs text-red-600">{validationErrors.Amount}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">
                      PCA Features (V1-V28)
                      <span className="ml-2 text-sm font-normal text-gray-500">Anonymized transaction patterns</span>
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                      {FEATURES.filter(f => f.startsWith('V')).map((feature) => (
                        <div key={feature}>
                          <label className="block text-xs font-medium text-gray-700 mb-1">{feature}</label>
                          <input
                            type="number"
                            step="any"
                            value={formData[feature] || ''}
                            onChange={(e) => handleInputChange(feature, e.target.value)}
                            className={`w-full px-2 py-1.5 text-sm border rounded ${validationErrors[feature] ? 'border-red-500' : 'border-gray-300'}`}
                            disabled={loading}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex gap-2">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Analyzing...' : 'Analyze Transaction'}
                </button>
              </div>
            </form>
          </Card>
        </div>

        {/* Result Panel */}
        <div>
          {loading && (
            <Card>
              <div className="text-center py-8">
                <LoadingSpinner />
                <p className="mt-4 text-sm text-gray-600">Processing prediction...</p>
              </div>
            </Card>
          )}

          {result && (
            <Card className="sticky top-4">
              <div className="space-y-6">
                {/* Classification Badge */}
                <div className="text-center p-6 bg-gray-50 rounded-lg">
                  {result.classification === 'fraud' ? (
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-3" />
                  ) : (
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-3" />
                  )}
                  <p className="text-sm text-gray-600 mb-2">Classification Result</p>
                  <p className={`text-3xl font-bold ${result.classification === 'fraud' ? 'text-red-600' : 'text-green-600'}`}>
                    {result.classification.toUpperCase()}
                  </p>
                </div>

                {/* Fraud Probability */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Fraud Probability</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {(result.fraud_probability * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all ${
                        result.fraud_probability >= 0.75 ? 'bg-red-500' :
                        result.fraud_probability >= 0.15 ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(result.fraud_probability * 100, 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    {result.fraud_probability < 0.15
                      ? 'Very low fraud risk'
                      : result.fraud_probability < 0.50
                      ? 'Moderate fraud risk'
                      : result.fraud_probability < 0.75
                      ? 'High fraud risk'
                      : 'Critical fraud risk'}
                  </p>
                </div>

                {/* Risk Tier */}
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Risk Assessment</p>
                  <Badge variant={getRiskColor(result.risk_tier)} className="text-lg px-4 py-2">
                    {result.risk_tier.toUpperCase()} RISK
                  </Badge>
                </div>

                {/* Model Details */}
                <div className="pt-4 border-t border-gray-200 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Model</span>
                    <span className="font-medium text-gray-900">{result.model_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Version</span>
                    <span className="font-medium text-gray-900">{result.model_version.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Threshold</span>
                    <span className="font-medium text-gray-900">{(result.threshold_used * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Response Time</span>
                    <span className="font-medium text-gray-900">{result.latency_ms.toFixed(1)} ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction Amount</span>
                    <span className="font-medium text-gray-900">€{result.amount.toFixed(2)}</span>
                  </div>
                </div>

                {/* Timestamp */}
                <div className="pt-2 text-xs text-gray-500 border-t border-gray-200">
                  <div>Analyzed: {new Date(result.prediction_timestamp).toLocaleString()}</div>
                  <div className="mt-1">Request ID: {result.request_id.substring(0, 12)}...</div>
                </div>
              </div>
            </Card>
          )}

          {!loading && !result && (
            <Card>
              <div className="text-center py-12 text-gray-400">
                <FileSearch className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-sm">No prediction yet</p>
                <p className="text-xs mt-1">
                  {mode === 'sample' ? 'Select a sample and click Analyze' : 'Enter all features and click Analyze'}
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Risk Tier Legend */}
      <Card className="mt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Understanding Risk Tiers</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border-l-4 border-green-500 bg-green-50 rounded p-4">
            <Badge variant="green" className="mb-2">LOW RISK</Badge>
            <p className="text-sm text-gray-700">Fraud probability &lt; 15%</p>
            <p className="text-xs text-gray-600 mt-2">Transaction appears legitimate with standard patterns.</p>
          </div>
          <div className="border-l-4 border-yellow-500 bg-yellow-50 rounded p-4">
            <Badge variant="yellow" className="mb-2">MEDIUM RISK</Badge>
            <p className="text-sm text-gray-700">Fraud probability 15% - 75%</p>
            <p className="text-xs text-gray-600 mt-2">Some suspicious patterns detected. Review recommended.</p>
          </div>
          <div className="border-l-4 border-red-500 bg-red-50 rounded p-4">
            <Badge variant="red" className="mb-2">HIGH RISK</Badge>
            <p className="text-sm text-gray-700">Fraud probability ≥ 75%</p>
            <p className="text-xs text-gray-600 mt-2">Strong fraud indicators. Immediate action required.</p>
          </div>
        </div>
        <div className="mt-4 text-sm text-gray-600 bg-blue-50 border border-blue-200 rounded-lg p-3">
          <strong>Note:</strong> Risk tiers are independent of model classification thresholds. V1 uses a 15% threshold (more sensitive to fraud), while V2 uses 50% (more balanced). Choose the model based on your risk tolerance.
        </div>
      </Card>
    </div>
  );
};

export default SinglePrediction;
