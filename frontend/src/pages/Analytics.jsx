import React, { useEffect, useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { getMonitoringSummary, getPredictionHistory } from '../services/fraudApi';

const COLORS = {
  fraud: '#ef4444',
  genuine: '#22c55e',
  low: '#22c55e',
  medium: '#eab308',
  high: '#ef4444',
  v1: '#f97316',
  v2: '#3b82f6',
};

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);
  const [recentHistory, setRecentHistory] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, historyData] = await Promise.all([
        getMonitoringSummary(),
        getPredictionHistory({ page: 1, pageSize: 100 }),
      ]);
      setSummary(summaryData);
      setRecentHistory(historyData);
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
    return <LoadingSpinner text="Loading analytics..." />;
  }

  if (error) {
    return <ErrorMessage error={error} onRetry={fetchData} />;
  }

  if (!summary) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No data available for analytics</p>
      </div>
    );
  }

  // Prepare data for charts
  const fraudCount = Math.round(summary.total_predictions * summary.fraud_rate);
  const genuineCount = summary.total_predictions - fraudCount;

  const fraudVsGenuine = [
    { name: 'Fraud', value: fraudCount, percentage: (summary.fraud_rate * 100).toFixed(2) },
    {
      name: 'Genuine',
      value: genuineCount,
      percentage: ((1 - summary.fraud_rate) * 100).toFixed(2),
    },
  ];

  const riskDistribution = [
    {
      name: 'Low Risk',
      value: summary.risk_tier_distribution?.low || 0,
    },
    {
      name: 'Medium Risk',
      value: summary.risk_tier_distribution?.medium || 0,
    },
    {
      name: 'High Risk',
      value: summary.risk_tier_distribution?.high || 0,
    },
  ];

  const modelDistribution = Object.entries(summary.model_version_distribution || {}).map(
    ([version, count]) => ({
      name: `Model ${version.toUpperCase()}`,
      value: count,
    })
  );

  // Process recent history for time-based chart
  const timeBasedData = {};
  if (recentHistory?.predictions) {
    recentHistory.predictions.forEach((pred) => {
      const date = new Date(pred.timestamp_utc).toLocaleDateString();
      if (!timeBasedData[date]) {
        timeBasedData[date] = { date, fraud: 0, genuine: 0 };
      }
      if (pred.predicted_class === 'fraud') {
        timeBasedData[date].fraud += 1;
      } else {
        timeBasedData[date].genuine += 1;
      }
    });
  }

  const timeSeriesData = Object.values(timeBasedData).sort((a, b) => {
    return new Date(a.date) - new Date(b.date);
  });

  // Fraud probability distribution
  const probabilityBins = [
    { range: '0-0.1', count: 0 },
    { range: '0.1-0.2', count: 0 },
    { range: '0.2-0.3', count: 0 },
    { range: '0.3-0.4', count: 0 },
    { range: '0.4-0.5', count: 0 },
    { range: '0.5-0.6', count: 0 },
    { range: '0.6-0.7', count: 0 },
    { range: '0.7-0.8', count: 0 },
    { range: '0.8-0.9', count: 0 },
    { range: '0.9-1.0', count: 0 },
  ];

  if (recentHistory?.predictions) {
    recentHistory.predictions.forEach((pred) => {
      const prob = pred.fraud_probability;
      const binIndex = Math.min(Math.floor(prob * 10), 9);
      probabilityBins[binIndex].count += 1;
    });
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <p className="text-sm text-gray-600">Total Predictions</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {summary.total_predictions.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <p className="text-sm text-gray-600">Fraud Rate</p>
          <p className="text-2xl font-bold text-red-600 mt-1">
            {(summary.fraud_rate * 100).toFixed(2)}%
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <p className="text-sm text-gray-600">Avg Fraud Probability</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {(summary.avg_fraud_probability * 100).toFixed(3)}%
          </p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <p className="text-sm text-gray-600">Recent Predictions</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {recentHistory?.predictions?.length || 0}
          </p>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fraud vs Genuine */}
        <Card title="Fraud vs Genuine Classification" subtitle="Distribution of predictions">
          {fraudVsGenuine.some((d) => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={fraudVsGenuine}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {fraudVsGenuine.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.name === 'Fraud' ? COLORS.fraud : COLORS.genuine}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </Card>

        {/* Risk Distribution */}
        <Card title="Risk Tier Distribution" subtitle="Transactions by risk level">
          {riskDistribution.some((d) => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={riskDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#f97316">
                  {riskDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.name.includes('Low')
                          ? COLORS.low
                          : entry.name.includes('Medium')
                          ? COLORS.medium
                          : COLORS.high
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Model Distribution */}
        <Card title="Model Usage Distribution" subtitle="Predictions by model version">
          {modelDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={modelDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value">
                  {modelDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? COLORS.v1 : COLORS.v2} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </Card>

        {/* Fraud Probability Distribution */}
        <Card
          title="Fraud Probability Distribution"
          subtitle="Distribution of predicted probabilities"
        >
          {probabilityBins.some((d) => d.count > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={probabilityBins}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#f97316" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-500">
              No data available
            </div>
          )}
        </Card>
      </div>

      {/* Time Series */}
      {timeSeriesData.length > 0 && (
        <Card title="Prediction Activity Over Time" subtitle="Recent prediction trends">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timeSeriesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="fraud" stroke={COLORS.fraud} strokeWidth={2} />
              <Line type="monotone" dataKey="genuine" stroke={COLORS.genuine} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Note */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Charts display actual prediction data from the system. This is not
          the original dataset's distribution but the distribution of predictions made through the
          API.
        </p>
      </div>
    </div>
  );
};

export default Analytics;
