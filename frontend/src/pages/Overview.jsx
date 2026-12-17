import React, { useEffect, useState } from 'react';
import {
  Activity,
  Shield,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  FileSearch,
  Layers,
  GitCompare,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import KPICard from '../components/dashboard/KPICard';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { getMonitoringSummary, getModels } from '../services/fraudApi';

const Overview = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);
  const [models, setModels] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, modelsData] = await Promise.all([
        getMonitoringSummary(),
        getModels(),
      ]);
      setSummary(summaryData);
      setModels(modelsData);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <LoadingSpinner size="large" text="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage error={error} onRetry={fetchData} />;
  }

  if (!summary) {
    return (
      <div className="text-center py-12">
        <Activity className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">No data available</p>
        <p className="text-gray-400 text-sm mt-2">
          Make some predictions to see dashboard metrics
        </p>
      </div>
    );
  }

  const fraudCount = Math.round(summary.total_predictions * summary.fraud_rate);
  const genuineCount = summary.total_predictions - fraudCount;
  const fraudPercentage = (summary.fraud_rate * 100).toFixed(2);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <Shield className="w-8 h-8 text-orange-600 mr-3" />
            FraudGuard Dashboard
          </h1>
          <p className="text-gray-600 mt-1">
            Intelligent Financial Fraud Detection System
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => navigate('/predict')}
          className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-lg hover:from-blue-100 hover:to-blue-200 transition-all group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-blue-600 rounded-lg">
              <FileSearch className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4 text-left">
              <h3 className="font-bold text-gray-900">Single Prediction</h3>
              <p className="text-sm text-gray-600">Analyze one transaction</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-blue-600 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => navigate('/batch')}
          className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-green-100 border-2 border-green-200 rounded-lg hover:from-green-100 hover:to-green-200 transition-all group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-green-600 rounded-lg">
              <Layers className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4 text-left">
              <h3 className="font-bold text-gray-900">Batch Prediction</h3>
              <p className="text-sm text-gray-600">Upload CSV file</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-green-600 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => navigate('/compare')}
          className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-orange-100 border-2 border-orange-200 rounded-lg hover:from-orange-100 hover:to-orange-200 transition-all group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-orange-600 rounded-lg">
              <GitCompare className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4 text-left">
              <h3 className="font-bold text-gray-900">Model Comparison</h3>
              <p className="text-sm text-gray-600">Compare V1 vs V2</p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-orange-600 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Total Predictions"
          value={summary.total_predictions.toLocaleString()}
          icon={Activity}
          color="primary"
          subtitle="All-time predictions"
        />
        <KPICard
          title="Fraud Detected"
          value={fraudCount.toLocaleString()}
          icon={AlertTriangle}
          color="red"
          subtitle={`${fraudPercentage}% fraud rate`}
        />
        <KPICard
          title="Genuine Transactions"
          value={genuineCount.toLocaleString()}
          icon={CheckCircle}
          color="green"
          subtitle={`${(100 - parseFloat(fraudPercentage)).toFixed(2)}% genuine`}
        />
        <KPICard
          title="High Risk"
          value={summary.risk_tier_distribution?.high || 0}
          icon={Shield}
          color="red"
          subtitle="High-risk transactions"
        />
      </div>

      {/* Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Risk Tier Distribution" subtitle="Transactions by risk level">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Low Risk</span>
                <span className="text-sm font-semibold text-gray-900">
                  {summary.risk_tier_distribution?.low || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{
                    width: `${
                      ((summary.risk_tier_distribution?.low || 0) / summary.total_predictions) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Medium Risk</span>
                <span className="text-sm font-semibold text-gray-900">
                  {summary.risk_tier_distribution?.medium || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-2 rounded-full"
                  style={{
                    width: `${
                      ((summary.risk_tier_distribution?.medium || 0) / summary.total_predictions) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">High Risk</span>
                <span className="text-sm font-semibold text-gray-900">
                  {summary.risk_tier_distribution?.high || 0}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-red-500 h-2 rounded-full"
                  style={{
                    width: `${
                      ((summary.risk_tier_distribution?.high || 0) / summary.total_predictions) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card title="Model Usage" subtitle="Predictions by model version">
          <div className="space-y-4">
            {Object.entries(summary.model_version_distribution || {}).map(([version, count]) => (
              <div key={version}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Model {version.toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold text-gray-900">{count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary-500 h-2 rounded-full"
                    style={{ width: `${(count / summary.total_predictions) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Performance Metrics */}
      <Card title="Performance Metrics" subtitle="Average prediction performance">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm font-medium text-gray-600">Average Latency</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {summary.avg_latency_ms.toFixed(2)} ms
            </p>
            <p className="mt-1 text-xs text-gray-500">Mean prediction time</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">P95 Latency</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {summary.p95_latency_ms.toFixed(2)} ms
            </p>
            <p className="mt-1 text-xs text-gray-500">95th percentile</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">P99 Latency</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">
              {summary.p99_latency_ms.toFixed(2)} ms
            </p>
            <p className="mt-1 text-xs text-gray-500">99th percentile</p>
          </div>
        </div>
      </Card>

      {/* Available Models */}
      {models && (
        <Card title="Available Models" subtitle="Registered fraud detection models">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {models.models.map((model) => (
              <div
                key={model.version}
                className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">
                      Version {model.version.toUpperCase()}
                    </h4>
                    <p className="mt-1 text-xs text-gray-600">{model.name}</p>
                  </div>
                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-primary-100 text-primary-800">
                    {model.algorithm}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Threshold</p>
                    <p className="font-semibold text-gray-900">{model.threshold}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">PR-AUC</p>
                    <p className="font-semibold text-gray-900">
                      {model.test_pr_auc?.toFixed(4) || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-xs text-yellow-800">{models.disclaimer}</p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Overview;
