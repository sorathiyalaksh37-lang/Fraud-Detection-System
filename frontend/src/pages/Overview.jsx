import React, { useEffect, useState } from 'react';
import { Activity, Shield, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';
import KPICard from '../components/dashboard/KPICard';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { getMonitoringSummary, getModels } from '../services/fraudApi';

const Overview = () => {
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
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  if (error) {
    return <ErrorMessage error={error} onRetry={fetchData} />;
  }

  if (!summary) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No data available</p>
      </div>
    );
  }

  const fraudCount = Math.round(summary.total_predictions * summary.fraud_rate);
  const genuineCount = summary.total_predictions - fraudCount;
  const fraudPercentage = (summary.fraud_rate * 100).toFixed(2);

  return (
    <div className="space-y-6">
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
