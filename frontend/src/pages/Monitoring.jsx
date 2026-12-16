import React, { useState, useEffect } from 'react';
import { Activity, AlertCircle, CheckCircle, TrendingUp, RefreshCw } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import KPICard from '../components/dashboard/KPICard';
import * as fraudApi from '../services/fraudApi';

export default function Monitoring() {
  const [summary, setSummary] = useState(null);
  const [drift, setDrift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadMonitoringData();
  }, []);

  const loadMonitoringData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [summaryResponse, driftResponse] = await Promise.all([
        fraudApi.getMonitoringSummary(),
        fraudApi.getDriftMetrics()
      ]);

      setSummary(summaryResponse);
      setDrift(driftResponse);
    } catch (err) {
      setError(err.message || 'Failed to load monitoring data');
    } finally {
      setLoading(false);
    }
  };

  const getDriftStatusColor = (status) => {
    const colors = {
      stable: 'green',
      moderate: 'yellow',
      significant: 'red',
      unknown: 'gray'
    };
    return colors[status] || 'gray';
  };

  const getDriftStatusIcon = (status) => {
    if (status === 'stable') return <CheckCircle className="w-5 h-5" />;
    if (status === 'warning') return <AlertCircle className="w-5 h-5" />;
    return <AlertCircle className="w-5 h-5" />;
  };

  const formatDriftChartData = () => {
    if (!drift || !drift.drift_metrics || drift.drift_metrics.length === 0) {
      return [];
    }

    return drift.drift_metrics.map(metric => ({
      feature: metric.feature,
      psi: metric.psi_value,
      status: metric.status
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorMessage message={error} />
      </div>
    );
  }

  const driftChartData = formatDriftChartData();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-7 h-7 text-blue-600" />
            System Monitoring
          </h1>
          <p className="text-gray-600 mt-1">
            Real-time performance metrics and drift detection
          </p>
        </div>

        <button
          onClick={loadMonitoringData}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <KPICard
            title="Total Predictions"
            value={summary.total_predictions.toLocaleString()}
            icon={Activity}
            color="blue"
          />

          <KPICard
            title="Fraud Rate"
            value={`${(summary.fraud_rate * 100).toFixed(2)}%`}
            icon={AlertCircle}
            color={summary.fraud_rate > 0.1 ? 'red' : 'green'}
          />

          <KPICard
            title="Avg Latency"
            value={`${summary.avg_latency_ms.toFixed(1)} ms`}
            icon={TrendingUp}
            color={summary.avg_latency_ms > 100 ? 'yellow' : 'green'}
          />

          <KPICard
            title="High Risk Count"
            value={summary.risk_tier_distribution.high.toLocaleString()}
            icon={AlertCircle}
            color="red"
          />
        </div>
      )}

      {/* Drift Status Overview */}
      {drift && (
        <Card>
          <div className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold">Feature Drift Detection</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Baseline: {drift.baseline} | Window: {drift.comparison_window}
                </p>
              </div>

              <Badge color={getDriftStatusColor(drift.overall_status)} className="flex items-center gap-1">
                {getDriftStatusIcon(drift.overall_status)}
                {drift.overall_status.toUpperCase()}
              </Badge>
            </div>

            {drift.total_predictions === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p>No predictions yet. Drift detection requires historical data.</p>
                <p className="text-sm mt-2">Make some predictions to enable drift monitoring.</p>
              </div>
            ) : drift.drift_metrics.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>Drift metrics are being calculated...</p>
              </div>
            ) : (
              <>
                <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-700 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-yellow-900">⚠️ Drift Detection: Placeholder Implementation</p>
                      <p className="text-sm text-yellow-800 mt-1">
                        The PSI values shown below are <strong>placeholder values</strong> for demonstration purposes. 
                        Actual drift detection requires baseline feature distributions and proper binning implementation.
                        These values do not represent genuine drift measurements from your production data.
                      </p>
                      <p className="text-sm text-yellow-800 mt-2">
                        <strong>Required for production:</strong> Configure baseline bins, implement feature binning logic, 
                        and calculate actual PSI from historical vs recent distributions.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">About PSI (Population Stability Index)</p>
                      <p className="text-sm text-gray-600 mt-1">
                        PSI measures the shift in feature distributions. PSI &lt; 0.1 = Stable, 0.1-0.25 = Warning, &gt; 0.25 = Critical drift.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-80 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={driftChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="feature" angle={-45} textAnchor="end" height={120} />
                      <YAxis label={{ value: 'PSI Value', angle: -90, position: 'insideLeft' }} />
                      <Tooltip />
                      <Bar dataKey="psi" fill="#3b82f6" name="PSI" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          Feature
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          PSI Value
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          Interpretation
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {drift.drift_metrics.map((metric, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">
                            {metric.feature}
                          </td>
                          <td className="px-4 py-3 text-sm font-mono text-gray-900">
                            {metric.psi_value.toFixed(4)} <span className="text-xs text-yellow-600">(placeholder)</span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <Badge color={getDriftStatusColor(metric.status)}>
                              {metric.status.toUpperCase()}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {metric.status === 'stable' ? 'No significant drift detected' : 
                             metric.status === 'moderate' ? 'Moderate drift - monitor closely' :
                             'Significant drift - investigate required'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </Card>
      )}

      {/* Model Performance Distribution */}
      {summary && summary.model_usage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Model Usage</h3>
              <div className="space-y-3">
                {Object.entries(summary.model_usage).map(([model, count]) => (
                  <div key={model}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-gray-700">{model.toUpperCase()}</span>
                      <span className="text-sm text-gray-600">{count} predictions</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${(count / summary.total_predictions) * 100}%`
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Risk Distribution</h3>
              <div className="space-y-3">
                {Object.entries(summary.risk_tier_distribution).map(([risk, count]) => {
                  const color = {
                    low: 'bg-green-600',
                    medium: 'bg-yellow-500',
                    high: 'bg-red-600'
                  }[risk];

                  return (
                    <div key={risk}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-gray-700 capitalize">{risk}</span>
                        <span className="text-sm text-gray-600">{count} transactions</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`${color} h-2 rounded-full`}
                          style={{
                            width: `${(count / summary.total_predictions) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Performance Thresholds */}
      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">Performance Thresholds & Alerts</h3>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-gray-900">Average Latency</p>
                  <p className="text-sm text-gray-600">Target: &lt; 100ms</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold">
                  {summary ? `${summary.avg_latency_ms.toFixed(1)} ms` : 'N/A'}
                </p>
                <Badge color={summary && summary.avg_latency_ms < 100 ? 'green' : 'yellow'}>
                  {summary && summary.avg_latency_ms < 100 ? 'On Target' : 'Review'}
                </Badge>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3">
                {summary && summary.fraud_rate < 0.15 ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                )}
                <div>
                  <p className="font-medium text-gray-900">Fraud Detection Rate</p>
                  <p className="text-sm text-gray-600">Expected: 10-15%</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold">
                  {summary ? `${(summary.fraud_rate * 100).toFixed(2)}%` : 'N/A'}
                </p>
                <Badge color={summary && summary.fraud_rate < 0.15 ? 'green' : 'yellow'}>
                  {summary && summary.fraud_rate < 0.15 ? 'Normal' : 'Monitor'}
                </Badge>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-3">
                {drift && drift.overall_status === 'stable' ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                )}
                <div>
                  <p className="font-medium text-gray-900">Feature Drift Status</p>
                  <p className="text-sm text-gray-600">PSI threshold: &lt; 0.25</p>
                </div>
              </div>
              <div className="text-right">
                <Badge color={drift ? getDriftStatusColor(drift.overall_status) : 'gray'}>
                  {drift ? drift.overall_status.toUpperCase() : 'UNKNOWN'}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
