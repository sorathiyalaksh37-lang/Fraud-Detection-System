import React, { useState, useEffect } from 'react';
import { GitCompare, TrendingUp, Zap, AlertTriangle } from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import * as fraudApi from '../services/fraudApi';

export default function ModelComparison() {
  const [transaction, setTransaction] = useState({
    amount: 500.00,
    oldbalanceOrg: 2000.0,
    newbalanceOrig: 1500.0,
    oldbalanceDest: 1000.0,
    newbalanceDest: 1500.0,
    step: 1,
    type: 'TRANSFER',
    isFlaggedFraud: 0
  });

  const [v1Result, setV1Result] = useState(null);
  const [v2Result, setV2Result] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [models, setModels] = useState([]);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      const response = await fraudApi.getModels();
      setModels(response.models);
    } catch (err) {
      console.error('Failed to load models:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setTransaction({
      ...transaction,
      [name]: name === 'type' ? value : Number(value)
    });
  };

  const handleCompare = async () => {
    try {
      setLoading(true);
      setError(null);
      setV1Result(null);
      setV2Result(null);

      // Make predictions with both models
      const [v1Response, v2Response] = await Promise.all([
        fraudApi.predictSingle(transaction, 'v1'),
        fraudApi.predictSingle(transaction, 'v2')
      ]);

      setV1Result(v1Response);
      setV2Result(v2Response);
    } catch (err) {
      setError(err.message || 'Failed to compare models');
    } finally {
      setLoading(false);
    }
  };

  const getModelInfo = (version) => {
    return models.find(m => m.version === version) || {};
  };

  const getDifference = () => {
    if (!v1Result || !v2Result) return null;
    
    const probDiff = Math.abs(v1Result.fraud_probability - v2Result.fraud_probability);
    const latencyDiff = Math.abs(v1Result.latency_ms - v2Result.latency_ms);
    const agreementClass = v1Result.classification === v2Result.classification;
    const agreementRisk = v1Result.risk_tier === v2Result.risk_tier;
    
    return {
      probDiff,
      latencyDiff,
      agreementClass,
      agreementRisk,
      faster: v1Result.latency_ms < v2Result.latency_ms ? 'v1' : 'v2'
    };
  };

  const renderModelResult = (result, version, modelInfo) => {
    if (!result) return null;

    const isFraud = result.classification === 'fraud';
    const riskColor = {
      low: 'green',
      medium: 'yellow',
      high: 'red'
    }[result.risk_tier];

    return (
      <Card>
        <div className="p-6 space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-bold">{version.toUpperCase()}</h3>
              <p className="text-sm text-gray-600">{modelInfo.name}</p>
            </div>
            <Badge color={isFraud ? 'red' : 'green'}>
              {result.classification.toUpperCase()}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Fraud Probability</p>
              <p className="text-2xl font-bold">
                {(result.fraud_probability * 100).toFixed(2)}%
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-600">Risk Tier</p>
              <div className="mt-1">
                <Badge color={riskColor} className="text-lg">
                  {result.risk_tier.toUpperCase()}
                </Badge>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600">Threshold Used</p>
              <p className="text-lg font-semibold">{(result.threshold_used * 100).toFixed(0)}%</p>
            </div>

            <div>
              <p className="text-sm text-gray-600">Latency</p>
              <p className="text-lg font-semibold">{result.latency_ms.toFixed(1)} ms</p>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">Request ID: {result.request_id}</p>
          </div>
        </div>
      </Card>
    );
  };

  const diff = getDifference();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <GitCompare className="w-7 h-7 text-blue-600" />
          Model Comparison
        </h1>
        <p className="text-gray-600 mt-1">
          Compare predictions from V1 (XGBoost) and V2 (LightGBM) models
        </p>
      </div>

      {/* Input Form */}
      <Card>
        <div className="p-6 space-y-4">
          <h3 className="font-semibold text-lg">Transaction Details</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount *
              </label>
              <input
                type="number"
                name="amount"
                value={transaction.amount}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type *
              </label>
              <select
                name="type"
                value={transaction.type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="PAYMENT">PAYMENT</option>
                <option value="TRANSFER">TRANSFER</option>
                <option value="CASH_OUT">CASH_OUT</option>
                <option value="DEBIT">DEBIT</option>
                <option value="CASH_IN">CASH_IN</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Old Balance (Origin) *
              </label>
              <input
                type="number"
                name="oldbalanceOrg"
                value={transaction.oldbalanceOrg}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Balance (Origin) *
              </label>
              <input
                type="number"
                name="newbalanceOrig"
                value={transaction.newbalanceOrig}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Old Balance (Destination) *
              </label>
              <input
                type="number"
                name="oldbalanceDest"
                value={transaction.oldbalanceDest}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Balance (Destination) *
              </label>
              <input
                type="number"
                name="newbalanceDest"
                value={transaction.newbalanceDest}
                onChange={handleInputChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Step *
              </label>
              <input
                type="number"
                name="step"
                value={transaction.step}
                onChange={handleInputChange}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Is Flagged Fraud *
              </label>
              <select
                name="isFlaggedFraud"
                value={transaction.isFlaggedFraud}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                <option value="0">No</option>
                <option value="1">Yes</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleCompare}
            disabled={loading}
            className="w-full md:w-auto px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <LoadingSpinner size="small" />
                Comparing Models...
              </>
            ) : (
              <>
                <GitCompare className="w-5 h-5" />
                Compare Both Models
              </>
            )}
          </button>
        </div>
      </Card>

      {error && <ErrorMessage message={error} />}

      {/* Results */}
      {(v1Result || v2Result) && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {renderModelResult(v1Result, 'v1', getModelInfo('v1'))}
            {renderModelResult(v2Result, 'v2', getModelInfo('v2'))}
          </div>

          {/* Comparison Analysis */}
          {diff && (
            <Card>
              <div className="p-6 space-y-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  Comparison Analysis
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`p-4 rounded-lg ${diff.agreementClass ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                    <p className="text-sm font-medium text-gray-700">Classification Agreement</p>
                    <p className="text-2xl font-bold mt-1">
                      {diff.agreementClass ? '✓ Agree' : '✗ Disagree'}
                    </p>
                    {!diff.agreementClass && (
                      <p className="text-xs text-gray-600 mt-1">
                        V1: {v1Result.classification}, V2: {v2Result.classification}
                      </p>
                    )}
                  </div>

                  <div className={`p-4 rounded-lg ${diff.agreementRisk ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
                    <p className="text-sm font-medium text-gray-700">Risk Tier Agreement</p>
                    <p className="text-2xl font-bold mt-1">
                      {diff.agreementRisk ? '✓ Agree' : '⚠ Disagree'}
                    </p>
                    {!diff.agreementRisk && (
                      <p className="text-xs text-gray-600 mt-1">
                        V1: {v1Result.risk_tier}, V2: {v2Result.risk_tier}
                      </p>
                    )}
                  </div>

                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-medium text-gray-700">Probability Difference</p>
                    <p className="text-2xl font-bold mt-1">
                      {(diff.probDiff * 100).toFixed(2)}%
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {diff.probDiff < 0.05 ? 'Very similar' : diff.probDiff < 0.15 ? 'Moderate difference' : 'Significant difference'}
                    </p>
                  </div>

                  <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                      <Zap className="w-4 h-4" />
                      Faster Model
                    </p>
                    <p className="text-2xl font-bold mt-1">
                      {diff.faster.toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {diff.latencyDiff.toFixed(1)} ms faster
                    </p>
                  </div>
                </div>

                {/* Recommendation */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Recommendation</p>
                      <p className="text-sm text-gray-600 mt-1">
                        {diff.agreementClass && diff.agreementRisk ? (
                          `Both models agree on the prediction. ${diff.faster === 'v1' ? 'V1 (XGBoost)' : 'V2 (LightGBM)'} is faster by ${diff.latencyDiff.toFixed(1)}ms. Consider using the faster model for production workloads.`
                        ) : !diff.agreementClass ? (
                          'Models disagree on classification. This suggests the transaction falls near a decision boundary. Review the transaction manually or use ensemble voting.'
                        ) : (
                          'Models agree on classification but differ on risk tier. Consider the specific use case and risk tolerance when choosing a model.'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
