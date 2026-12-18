import { useEffect, useState } from 'react';
import {
  Activity,
  Shield,
  AlertTriangle,
  CheckCircle,
  FileSearch,
  Upload,
  GitCompare,
  History,
  RefreshCw,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import KPICard from '../components/dashboard/KPICard';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { getMonitoringSummary, getModels, getPredictionHistory } from '../services/fraudApi';

const Overview = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);
  const [models, setModels] = useState(null);
  const [recentHistory, setRecentHistory] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, modelsData, historyData] = await Promise.all([
        getMonitoringSummary(),
        getModels(),
        getPredictionHistory({ page: 1, pageSize: 5 }),
      ]);
      setSummary(summaryData);
      setModels(modelsData);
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
    return <LoadingSpinner size="large" text="Loading FraudGuard overview..." />;
  }

  if (error) {
    return <ErrorMessage error={error} onRetry={fetchData} />;
  }

  const total = summary?.total_predictions || 0;
  const fraudRate = summary?.fraud_rate || 0;
  const fraudCount = total > 0 ? Math.round(total * fraudRate) : 0;
  const genuineCount = Math.max(total - fraudCount, 0);
  const highRiskCount = summary?.risk_tier_distribution?.high || 0;

  const pct = (count) => (total > 0 ? ((count / total) * 100).toFixed(1) : '0.0');

  return (
    <div className="space-y-6">
      {/* A. Welcome Section */}
      <div className="bg-navy-900 text-white rounded-xl p-6 shadow-sm border border-navy-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <Shield className="w-7 h-7 text-primary-500 flex-shrink-0" />
            <h1 className="text-2xl font-bold tracking-tight">FraudGuard</h1>
            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary-500/20 text-primary-300 border border-primary-500/30">
              Prototype Evaluation System
            </span>
          </div>
          <p className="text-sm sm:text-base text-gray-200 max-w-2xl">
            Analyze transactions, identify potential fraud and compare machine learning model predictions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => navigate('/predict')}
            className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
          >
            <FileSearch className="w-4 h-4" />
            Check a Transaction
          </button>
          <button
            onClick={fetchData}
            className="px-3.5 py-2.5 bg-navy-800 hover:bg-navy-700 text-gray-100 text-sm font-medium rounded-lg border border-navy-700 transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* E. Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => navigate('/predict')}
          className="text-left p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:border-primary-400 hover:shadow transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary-50 text-primary-600">
              <FileSearch className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Check a transaction</p>
              <p className="text-xs text-gray-500 mt-0.5">Sample or 30-feature check</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" />
        </button>

        <button
          onClick={() => navigate('/batch')}
          className="text-left p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:border-primary-400 hover:shadow transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-green-50 text-green-600">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Upload transactions</p>
              <p className="text-xs text-gray-500 mt-0.5">Guided CSV bulk scoring</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" />
        </button>

        <button
          onClick={() => navigate('/compare')}
          className="text-left p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:border-primary-400 hover:shadow transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Compare models</p>
              <p className="text-xs text-gray-500 mt-0.5">V1 XGBoost vs V2 LightGBM</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" />
        </button>

        <button
          onClick={() => navigate('/history')}
          className="text-left p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:border-primary-400 hover:shadow transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-navy-100 text-navy-700">
              <History className="w-5 h-5" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">View transaction history</p>
              <p className="text-xs text-gray-500 mt-0.5">Filter, search & export logs</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all" />
        </button>
      </div>

      {/* B. KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard
          title="Total Transactions Analyzed"
          value={total.toLocaleString()}
          icon={Activity}
          color="blue"
          subtitle="All logged API evaluations"
        />
        <KPICard
          title="Fraud Predictions"
          value={fraudCount.toLocaleString()}
          icon={AlertTriangle}
          color="red"
          subtitle={`${(fraudRate * 100).toFixed(2)}% flagged as fraud`}
        />
        <KPICard
          title="Genuine Predictions"
          value={genuineCount.toLocaleString()}
          icon={CheckCircle}
          color="green"
          subtitle={`${total > 0 ? ((genuineCount / total) * 100).toFixed(2) : '0.00'}% cleared`}
        />
        <KPICard
          title="High-Risk Transactions"
          value={highRiskCount.toLocaleString()}
          icon={Shield}
          color="primary"
          subtitle="Probability >= 75%"
        />
      </div>

      {/* C. Analytics Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fraud vs Genuine */}
        <Card title="Fraud vs Genuine" subtitle="Classification split across all predictions">
          {total === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              No transactions analyzed yet. Run a prediction to populate live splits.
            </p>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-700">Genuine</span>
                  <span className="font-semibold text-gray-900">
                    {genuineCount.toLocaleString()} ({pct(genuineCount)}%)
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div
                    className="bg-green-500 h-2.5 rounded-full"
                    style={{ width: `${pct(genuineCount)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-700">Fraud Flagged</span>
                  <span className="font-semibold text-gray-900">
                    {fraudCount.toLocaleString()} ({pct(fraudCount)}%)
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div
                    className="bg-red-500 h-2.5 rounded-full"
                    style={{ width: `${pct(fraudCount)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Risk-tier Distribution */}
        <Card title="Risk-Tier Distribution" subtitle="Application probability bands">
          {total === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              Risk breakdown appears after the first prediction.
            </p>
          ) : (
            <div className="space-y-4">
              {[
                { key: 'low', label: 'Low Risk (< 15%)', barClass: 'bg-green-500' },
                { key: 'medium', label: 'Medium Risk (15%–75%)', barClass: 'bg-yellow-500' },
                { key: 'high', label: 'High Risk (>= 75%)', barClass: 'bg-red-500' },
              ].map((tier) => {
                const count = summary?.risk_tier_distribution?.[tier.key] || 0;
                return (
                  <div key={tier.key}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-gray-700">{tier.label}</span>
                      <span className="font-semibold text-gray-900">
                        {count.toLocaleString()} ({pct(count)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5">
                      <div
                        className={`${tier.barClass} h-2.5 rounded-full`}
                        style={{ width: `${pct(count)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Model Usage */}
        <Card title="Model Usage" subtitle="Evaluations per model version">
          {total === 0 || Object.keys(summary?.model_version_distribution || {}).length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">
              No model calls recorded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {Object.entries(summary.model_version_distribution).map(([version, count]) => (
                <div key={version}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-gray-700">
                      Model {version.toUpperCase()} ({version === 'v1' ? 'XGBoost' : 'LightGBM'})
                    </span>
                    <span className="font-semibold text-gray-900">
                      {count.toLocaleString()} ({pct(count)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div
                      className={`${version === 'v1' ? 'bg-primary-500' : 'bg-blue-600'} h-2.5 rounded-full`}
                      style={{ width: `${pct(count)}%` }}
                    />
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Mean Latency</span>
                <span className="font-semibold text-gray-700">
                  {(summary?.avg_latency_ms || 0).toFixed(2)} ms
                </span>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Prediction Activity + Available Models */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Prediction Activity */}
        <Card
          title="Recent Prediction Activity"
          subtitle="Latest 5 recorded transaction evaluations"
          action={
            <button
              onClick={() => navigate('/history')}
              className="text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              View all →
            </button>
          }
        >
          {recentHistory.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              <Clock className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              No predictions logged yet. Run a Single Check or Compare Models to see recent activity here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Model</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Prob</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2.5 font-medium text-gray-900">
                        {item.model_version.toUpperCase()}
                      </td>
                      <td className="px-3 py-2.5 text-gray-700">€{item.amount.toFixed(2)}</td>
                      <td className="px-3 py-2.5 font-mono text-gray-700">
                        {(item.fraud_probability * 100).toFixed(2)}%
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={item.predicted_class === 'fraud' ? 'danger' : 'success'} size="sm">
                          {item.predicted_class.toUpperCase()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* D. Available Models */}
        <Card title="Registered Fraud Detection Models" subtitle="Verified artifacts loaded by the backend">
          {!models ? (
            <p className="text-sm text-gray-500">Model registry metadata unavailable.</p>
          ) : (
            <div className="space-y-4">
              {models.models.map((model) => (
                <div
                  key={model.version}
                  className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">
                        Version {model.version.toUpperCase()} — {model.algorithm}
                      </h4>
                      <p className="text-xs text-gray-600 mt-0.5">{model.name}</p>
                    </div>
                    <Badge variant={model.version === 'v1' ? 'warning' : 'info'} size="sm">
                      Threshold {model.threshold.toFixed(2)}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3 text-xs pt-3 border-t border-gray-100">
                    <div>
                      <span className="text-gray-500 block">Focus</span>
                      <span className="font-semibold text-gray-800">
                        {model.version === 'v1' ? 'Fraud capture' : 'False-alarm reduction'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Test PR-AUC</span>
                      <span className="font-semibold text-gray-800">
                        {model.test_pr_auc ? model.test_pr_auc.toFixed(4) : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Artifact SHA</span>
                      <span className="font-mono text-gray-700">{model.sha256_prefix.slice(0, 8)}…</span>
                    </div>
                  </div>
                </div>
              ))}
              {models.disclaimer && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
                  {models.disclaimer}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Overview;
