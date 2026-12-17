import React, { useState } from 'react';
import { GitCompare, TrendingUp, Zap, AlertTriangle, Info, ChevronDown } from 'lucide-react';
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

const ModelComparison = () => {
  const [mode, setMode] = useState('sample'); // 'sample' or 'advanced'
  const [selectedSampleId, setSelectedSampleId] = useState('sample_001');
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [v1Result, setV1Result] = useState(null);
  const [v2Result, setV2Result] = useState(null);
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
      }
      if (feature === 'Amount' && numValue < 0) {
        errors[feature] = 'Amount must be >= 0';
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
      setV1Result(null);
      setV2Result(null);
    }
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setError(null);
    setV1Result(null);
    setV2Result(null);
    if (newMode === 'sample' && !selectedSampleId) {
      handleSampleSelect('sample_001');
    } else if (newMode === 'advanced' && Object.keys(formData).length === 0) {
      const emptyData = {};
      FEATURES.forEach(f => emptyData[f] = '');
      setFormData(emptyData);
    }
  };

  const handleCompare = async (e) => {
    e.preventDefault();

    const transaction = mode === 'sample'
      ? SAMPLE_TRANSACTIONS.find(s => s.id === selectedSampleId).data
      : formData;

    // Validate advanced mode
    if (mode === 'advanced') {
      setFormData(transaction);
      if (!validateForm()) {
        setError('Please fix validation errors before submitting');
        return;
      }
    }

    setLoading(true);
    setError(null);
    setV1Result(null);
    setV2Result(null);

    try {
      const numericTransaction = {};
      FEATURES.forEach((feature) => {
        numericTransaction[feature] = parseFloat(transaction[feature]);
      });

      // Call both models in parallel
      const [v1Response, v2Response] = await Promise.all([
        predictSingle(numericTransaction, 'v1'),
        predictSingle(numericTransaction, 'v2')
      ]);

      setV1Result(v1Response);
      setV2Result(v2Response);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Comparison failed');
    } finally {
      setLoading(false);
    }
  };

  const getComparisonMetrics = () => {
    if (!v1Result || !v2Result) return null;

    const probDiff = Math.abs(v1Result.fraud_probability - v2Result.fraud_probability);
    const latencyDiff = Math.abs(v1Result.latency_ms - v2Result.latency_ms);
    const agreementClass = v1Result.classification === v2Result.classification;
    const agreementRisk = v1Result.risk_tier === v2Result.risk_tier;
    const faster = v1Result.latency_ms < v2Result.latency_ms ? 'v1' : 'v2';

    return {
      probDiff,
      latencyDiff,
      agreementClass,
      agreementRisk,
      faster
    };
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
  const comparison = getComparisonMetrics();

  const renderModelResult = (result, version) => {
    if (!result) return null;

    const isFraud = result.classification === 'fraud';
    const modelName = version === 'v1' ? 'Version 1 - XGBoost' : 'Version 2 - LightGBM';

    return (
      <Card className="h-full">
        <div className="space-y-4">
          {/* Model Header */}
          <div className="flex justify-between items-start pb-4 border-b border-gray-200">
            <div>
              <h3 className="text-lg font-bold text-gray-900">{modelName}</h3>
              <p className="text-sm text-gray-600 mt-1">{result.model_name}</p>
            </div>
            <Badge variant={isFraud ? 'red' : 'green'} className="text-sm">
              {result.classification.toUpperCase()}
            </Badge>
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
          </div>

          {/* Risk Tier */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Risk Assessment</p>
            <Badge variant={getRiskColor(result.risk_tier)} className="text-base px-3 py-1">
              {result.risk_tier.toUpperCase()} RISK
            </Badge>
          </div>

          {/* Model Details */}
          <div className="pt-4 border-t border-gray-200 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Classification Threshold</span>
              <span className="font-medium text-gray-900">{(result.threshold_used * 100).toFixed(0)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Response Time</span>
              <span className="font-medium text-gray-900">{result.latency_ms.toFixed(2)} ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Transaction Amount</span>
              <span className="font-medium text-gray-900">€{result.amount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <GitCompare className="w-8 h-8 text-blue-600" />
          Compare Fraud Detection Models
        </h1>
        <p className="mt-2 text-gray-600">
          Evaluate the same transaction using both V1 (XGBoost) and V2 (LightGBM) models side-by-side
        </p>
      </div>

      {/* Help Section */}
      <Card className="mb-6 bg-blue-50 border-blue-200">
        <button
          onClick={() => setShowHelp(!showHelp)}
          className="w-full flex items-start justify-between text-left"
        >
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Model Comparison Explained</h3>
              <p className="text-sm text-gray-600 mt-1">
                {showHelp ? 'Click to collapse' : 'Click to understand model differences'}
              </p>
            </div>
          </div>
          <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
        </button>

        {showHelp && (
          <div className="mt-4 pt-4 border-t border-blue-200 space-y-3 text-sm text-gray-700">
            <p>
              <strong>Why compare models?</strong> Different ML algorithms have different strengths. Comparing results helps you understand model behavior and choose the right one for your use case.
            </p>
            <p>
              <strong>V1 (XGBoost):</strong> Uses a 0.15 threshold (15%). More sensitive to fraud - catches more potential fraud but may have more false positives. Best for high-security scenarios where missing fraud is costly.
            </p>
            <p>
              <strong>V2 (LightGBM):</strong> Uses a 0.50 threshold (50%). Balanced approach - requires higher confidence before flagging fraud. Best for balanced precision and recall.
            </p>
            <p>
              <strong>Agreement vs Disagreement:</strong> When models agree, you can be more confident. When they disagree, the transaction may be near a decision boundary and warrants manual review.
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
            <div className="font-semibold">Use Sample Transaction</div>
            <div className="text-sm mt-1 opacity-80">Quick comparison with verified data</div>
          </button>

          <button
            onClick={() => handleModeChange('advanced')}
            className={`flex-1 py-4 px-6 rounded-lg border-2 transition-all ${
              mode === 'advanced'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="font-semibold">Advanced Input</div>
            <div className="text-sm mt-1 opacity-80">Enter all 30 features manually</div>
          </button>
        </div>
      </div>

      {/* Input Form */}
      <Card className="mb-6">
        <form onSubmit={handleCompare} className="space-y-6">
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
                    <strong>Advanced Mode:</strong> This requires all 30 original model features. These are the same features used in single prediction.
                  </div>
                </div>
              </div>

              {/* Compact Feature Grid */}
              <div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Time <span className="text-gray-500 text-xs">(seconds)</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.Time || ''}
                      onChange={(e) => handleInputChange('Time', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg ${validationErrors.Time ? 'border-red-500' : 'border-gray-300'}`}
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amount <span className="text-gray-500 text-xs">(EUR)</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={formData.Amount || ''}
                      onChange={(e) => handleInputChange('Amount', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg ${validationErrors.Amount ? 'border-red-500' : 'border-gray-300'}`}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">PCA Features (V1-V28)</h4>
                  <div className="grid grid-cols-7 gap-2">
                    {FEATURES.filter(f => f.startsWith('V')).map((feature) => (
                      <div key={feature}>
                        <label className="block text-xs text-gray-600 mb-1">{feature}</label>
                        <input
                          type="number"
                          step="any"
                          value={formData[feature] || ''}
                          onChange={(e) => handleInputChange(feature, e.target.value)}
                          className={`w-full px-2 py-1 text-sm border rounded ${validationErrors[feature] ? 'border-red-500' : 'border-gray-300'}`}
                          disabled={loading}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              <GitCompare className="w-5 h-5" />
              {loading ? 'Comparing Models...' : 'Compare Both Models'}
            </button>
          </div>
        </form>
      </Card>

      {/* Loading State */}
      {loading && (
        <Card>
          <div className="text-center py-12">
            <LoadingSpinner />
            <p className="mt-4 text-sm text-gray-600">Running predictions with both models...</p>
          </div>
        </Card>
      )}

      {/* Results */}
      {v1Result && v2Result && !loading && (
        <div className="space-y-6">
          {/* Model Results Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderModelResult(v1Result, 'v1')}
            {renderModelResult(v2Result, 'v2')}
          </div>

          {/* Comparison Analysis */}
          {comparison && (
            <Card>
              <div className="space-y-6">
                <div className="flex items-center gap-2 pb-4 border-b border-gray-200">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                  <h3 className="text-xl font-bold text-gray-900">Comparison Analysis</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Classification Agreement */}
                  <div className={`p-4 rounded-lg border-2 ${
                    comparison.agreementClass 
                      ? 'bg-green-50 border-green-300' 
                      : 'bg-red-50 border-red-300'
                  }`}>
                    <p className="text-sm font-medium text-gray-700 mb-1">Classification</p>
                    <p className="text-2xl font-bold mb-1">
                      {comparison.agreementClass ? '✓ Agree' : '✗ Disagree'}
                    </p>
                    {!comparison.agreementClass && (
                      <p className="text-xs text-gray-600">
                        V1: {v1Result.classification}, V2: {v2Result.classification}
                      </p>
                    )}
                  </div>

                  {/* Risk Agreement */}
                  <div className={`p-4 rounded-lg border-2 ${
                    comparison.agreementRisk 
                      ? 'bg-green-50 border-green-300' 
                      : 'bg-yellow-50 border-yellow-300'
                  }`}>
                    <p className="text-sm font-medium text-gray-700 mb-1">Risk Tier</p>
                    <p className="text-2xl font-bold mb-1">
                      {comparison.agreementRisk ? '✓ Agree' : '⚠ Disagree'}
                    </p>
                    {!comparison.agreementRisk && (
                      <p className="text-xs text-gray-600">
                        V1: {v1Result.risk_tier}, V2: {v2Result.risk_tier}
                      </p>
                    )}
                  </div>

                  {/* Probability Difference */}
                  <div className="p-4 rounded-lg border-2 bg-blue-50 border-blue-300">
                    <p className="text-sm font-medium text-gray-700 mb-1">Probability Δ</p>
                    <p className="text-2xl font-bold mb-1">
                      {(comparison.probDiff * 100).toFixed(2)}%
                    </p>
                    <p className="text-xs text-gray-600">
                      {comparison.probDiff < 0.05 ? 'Very similar' : 
                       comparison.probDiff < 0.15 ? 'Moderate diff' : 
                       'Significant diff'}
                    </p>
                  </div>

                  {/* Faster Model */}
                  <div className="p-4 rounded-lg border-2 bg-purple-50 border-purple-300">
                    <p className="text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                      <Zap className="w-4 h-4" />
                      Faster Model
                    </p>
                    <p className="text-2xl font-bold mb-1">
                      {comparison.faster.toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-600">
                      {comparison.latencyDiff.toFixed(1)} ms faster
                    </p>
                  </div>
                </div>

                {/* Recommendation */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex gap-3">
                      <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-gray-900 mb-2">Recommendation</p>
                        <p className="text-sm text-gray-700">
                          {comparison.agreementClass && comparison.agreementRisk ? (
                            <>
                              <strong>Strong Agreement:</strong> Both models agree on classification and risk. 
                              {comparison.faster === 'v1' ? ' V1 is faster' : ' V2 is faster'} by {comparison.latencyDiff.toFixed(1)}ms. 
                              Consider using the faster model for production workloads.
                            </>
                          ) : !comparison.agreementClass ? (
                            <>
                              <strong>Classification Disagreement:</strong> Models disagree on fraud classification. 
                              This suggests the transaction is near a decision boundary (V1 uses 15% threshold, V2 uses 50%). 
                              Manual review recommended. V1 is more sensitive (catches more fraud), V2 is more balanced.
                            </>
                          ) : (
                            <>
                              <strong>Risk Disagreement:</strong> Models agree on classification but differ on risk tier. 
                              Consider your risk tolerance when choosing a model. Use V1 for higher sensitivity or V2 for balanced approach.
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Model Thresholds Explanation */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-2">Understanding Threshold Differences</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700">
                    <div>
                      <strong>V1 (XGBoost) - Threshold: 15%</strong>
                      <p className="mt-1">More sensitive. Flags transactions as fraud if probability ≥ 15%. Better for catching potential fraud but may have more false positives.</p>
                    </div>
                    <div>
                      <strong>V2 (LightGBM) - Threshold: 50%</strong>
                      <p className="mt-1">More balanced. Requires 50%+ probability to flag fraud. Better precision but may miss some borderline cases.</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Empty State */}
      {!loading && !v1Result && !v2Result && (
        <Card>
          <div className="text-center py-12 text-gray-400">
            <GitCompare className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-sm">No comparison yet</p>
            <p className="text-xs mt-1">
              {mode === 'sample' ? 'Select a sample and click Compare' : 'Enter all features and click Compare'}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default ModelComparison;
