import { useEffect, useState } from 'react';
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
import { Info, RefreshCw, TrendingUp } from 'lucide-react';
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
  v1: '#ea580c',
  v2: '#2563eb',
};

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);
  const [recentHistory, setRecentHistory] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, historyData] = await Promise.all([
        getMonitoringSummary(),
        getPredictionHistory({ page: 1, pageSize: 200 }),
      ]);
      setSummary(summaryData);
      setRecentHistory(historyData?.predictions || []);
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
    return <LoadingSpinner size="large" text="Loading live prediction analytics..." />;
  }

  if (error) {
    return <ErrorMessage error={error} onRetry={fetchData} />;
  }

  const total = summary?.total_predictions || 0;
  const fraudRate = summary?.fraud_rate || 0;
  const fraudCount = total > 0 ? Math.round(total * fraudRate) : 0;
  const genuineCount = Math.max(total - fraudCount, 0);

  const fraudVsGenuine = [
    { name: 'Fraud Flagged', value: fraudCount },
    { name: 'Genuine', value: genuineCount },
  ];

  const riskDistribution = [
    { name: 'Low (<15%)', key: 'low', value: summary?.risk_tier_distribution?.low || 0 },
    { name: 'Medium (15–75%)', key: 'medium', value: summary?.risk_tier_distribution?.medium || 0 },
    { name: 'High (>=75%)', key: 'high', value: summary?.risk_tier_distribution?.high || 0 },
  ];

  const modelDistribution = Object.entries(summary?.model_version_distribution || {}).map(
    ([version, count]) => ({
      name: `${version.toUpperCase()} (${version === 'v1' ? 'XGBoost' : 'LightGBM'})`,
      version,
      value: count,
    })
  );

  // Recent Activity grouped by date
  const activityMap = {};
  recentHistory.forEach((pred) => {
    const d = new Date(pred.timestamp_utc);
    const key = d.toISOString().slice(0, 10);
    if (!activityMap[key]) {
      activityMap[key] = { date: key, fraud: 0, genuine: 0 };
    }
    if (pred.predicted_class === 'fraud') {
      activityMap[key].fraud += 1;
    } else {
      activityMap[key].genuine += 1;
    }
  });
  const timeSeriesData = Object.values(activityMap).sort((a, b) => a.date.localeCompare(b.date));

  // Probability distribution histogram (recent 200 logged predictions)
  const probabilityBins = [
    { range: '0–10%', count: 0 },
    { range: '10–20%', count: 0 },
    { range: '20–30%', count: 0 },
    { range: '30–40%', count: 0 },
    { range: '40–50%', count: 0 },
    { range: '50–60%', count: 0 },
    { range: '60–70%', count: 0 },
    { range: '70–80%', count: 0 },
    { range: '80–90%', count: 0 },
    { range: '90–100%', count: 0 },
  ];
  recentHistory.forEach((pred) => {
    const binIndex = Math.min(Math.max(Math.floor(pred.fraud_probability * 10), 0), 9);
    probabilityBins[binIndex].count += 1;
  });

  return (
    <div className="space-y-6">
      {/* Live Data vs Benchmark Distinction Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3 text-xs sm:text-sm text-blue-900">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Live API Prediction History Only:</strong> These charts summarize actual
            predictions submitted through FraudGuard endpoints (`/api/v1/monitoring/summary` &amp;
            `/api/v1/history`), NOT offline Phase 8.5 dataset evaluation metrics (PR-AUC 0.8186 for
            V1 / 0.8252 for V2 on 56,746 historical test rows).
          </div>
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="btn btn-secondary text-xs inline-flex items-center gap-1.5 flex-shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Top Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <p className="text-xs text-gray-500">Logged Predictions</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{total.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <p className="text-xs text-gray-500">Observed Fraud Rate</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{(fraudRate * 100).toFixed(2)}%</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <p className="text-xs text-gray-500">Mean Fraud Probability</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {((summary?.avg_fraud_probability || 0) * 100).toFixed(2)}%
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <p className="text-xs text-gray-500">Sample Window Loaded</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{recentHistory.length} rows</p>
        </div>
      </div>

      {/* Row 1: Fraud vs Genuine & Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Fraud vs Genuine" subtitle="Binary classification counts from API history">
          {total === 0 ? (
            <div className="h-[280px] flex flex-col items-center justify-center text-gray-500 text-sm">
              <TrendingUp className="w-8 h-8 text-gray-300 mb-2" />
              No logged predictions yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={fraudVsGenuine}
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {fraudVsGenuine.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.name.includes('Fraud') ? COLORS.fraud : COLORS.genuine}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Risk-Tier Distribution" subtitle="Low (<15%), Medium (15–75%), High (>=75%)">
          {total === 0 ? (
            <div className="h-[280px] flex flex-col items-center justify-center text-gray-500 text-sm">
              <TrendingUp className="w-8 h-8 text-gray-300 mb-2" />
              No risk tier records yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={riskDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" name="Transactions">
                  {riskDistribution.map((entry) => (
                    <Cell key={entry.key} fill={COLORS[entry.key]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Row 2: Model Usage & Probability Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Model Usage" subtitle="API predictions per model version">
          {modelDistribution.length === 0 ? (
            <div className="h-[280px] flex flex-col items-center justify-center text-gray-500 text-sm">
              <TrendingUp className="w-8 h-8 text-gray-300 mb-2" />
              No model usage logged yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={modelDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" name="Predictions">
                  {modelDistribution.map((entry) => (
                    <Cell
                      key={entry.version}
                      fill={entry.version === 'v1' ? COLORS.v1 : COLORS.v2}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card
          title="Probability Distribution"
          subtitle={`Score distribution across latest ${recentHistory.length} logged prediction(s)`}
        >
          {recentHistory.length === 0 ? (
            <div className="h-[280px] flex flex-col items-center justify-center text-gray-500 text-sm">
              <TrendingUp className="w-8 h-8 text-gray-300 mb-2" />
              Probability histogram populates once predictions are logged.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={probabilityBins}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Transactions" fill="#ea580c" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Row 3: Activity Over Time */}
      <Card title="Prediction Activity Over Time" subtitle="Daily fraud vs genuine counts (UTC)">
        {timeSeriesData.length === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center text-gray-500 text-sm">
            No time-series prediction activity recorded yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={timeSeriesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="genuine" name="Genuine" stroke={COLORS.genuine} strokeWidth={2} />
              <Line type="monotone" dataKey="fraud" name="Fraud" stroke={COLORS.fraud} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>
    </div>
  );
};

export default Analytics;
