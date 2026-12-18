import { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Server,
  Cpu,
  Database,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import KPICard from '../components/dashboard/KPICard';
import * as fraudApi from '../services/fraudApi';

export default function Monitoring() {
  const [health, setHealth] = useState(null);
  const [readiness, setReadiness] = useState(null);
  const [summary, setSummary] = useState(null);
  const [drift, setDrift] = useState(null);
  const [driftUnavailable, setDriftUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMonitoringData = async () => {
    setLoading(true);
    setError(null);
    setDriftUnavailable(false);
    try {
      const [healthRes, readyRes, summaryRes] = await Promise.all([
        fraudApi.checkHealth(),
        fraudApi.checkReadiness(),
        fraudApi.getMonitoringSummary(),
      ]);
      setHealth(healthRes);
      setReadiness(readyRes);
      setSummary(summaryRes);

      try {
        const driftRes = await fraudApi.getDriftMetrics(24);
        setDrift(driftRes);
      } catch {
        setDrift(null);
        setDriftUnavailable(true);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonitoringData();
  }, []);

  if (loading) {
    return <LoadingSpinner size="large" text="Checking system health & monitoring metrics..." />;
  }

  if (error) {
    return <ErrorMessage error={error} onRetry={loadMonitoringData} />;
  }

  const v1Ready = readiness?.models_loaded?.v1 === 'loaded';
  const v2Ready = readiness?.models_loaded?.v2 === 'loaded';
  const dbReady = readiness?.database_status === 'connected';
  const overallHealthy = health?.status === 'healthy' && v1Ready && v2Ready && dbReady;

  const getDriftStateBadge = () => {
    if (driftUnavailable || !drift) {
      return { label: 'Monitoring Unavailable', variant: 'danger' };
    }
    switch (drift.drift_state) {
      case 'available':
        return {
          label: `Actual Drift Available (${drift.overall_status.toUpperCase()})`,
          variant:
            drift.overall_status === 'stable'
              ? 'success'
              : drift.overall_status === 'moderate'
              ? 'warning'
              : 'danger',
        };
      case 'insufficient_data':
        return { label: 'Insufficient Monitoring Data', variant: 'warning' };
      case 'baseline_not_configured':
      default:
        return { label: 'Baseline Not Configured', variant: 'info' };
    }
  };

  const driftBadge = getDriftStateBadge();

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Runtime Health & Model Readiness</h2>
          <p className="text-xs text-gray-500">
            Live status from `/health`, `/ready`, `/api/v1/monitoring/summary` and `/api/v1/monitoring/drift`
          </p>
        </div>
        <button
          type="button"
          onClick={loadMonitoringData}
          className="btn btn-secondary text-sm inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Status
        </button>
      </div>

      {/* Backend Health & Readiness Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-navy-700" />
              <span className="text-sm font-semibold text-gray-900">Backend Health</span>
            </div>
            <Badge variant={overallHealthy ? 'success' : 'warning'} size="sm">
              {overallHealthy ? 'HEALTHY' : 'DEGRADED'}
            </Badge>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Liveness: {health?.status || 'unknown'} · Readiness: {readiness?.status || 'unknown'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-primary-600" />
              <span className="text-sm font-semibold text-gray-900">Model V1 (XGBoost)</span>
            </div>
            <Badge variant={v1Ready ? 'success' : 'danger'} size="sm">
              {v1Ready ? 'LOADED' : 'ERROR'}
            </Badge>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Status: {readiness?.models_loaded?.v1 || 'unknown'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-semibold text-gray-900">Model V2 (LightGBM)</span>
            </div>
            <Badge variant={v2Ready ? 'success' : 'danger'} size="sm">
              {v2Ready ? 'LOADED' : 'ERROR'}
            </Badge>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Status: {readiness?.models_loaded?.v2 || 'unknown'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-green-600" />
              <span className="text-sm font-semibold text-gray-900">Audit Database</span>
            </div>
            <Badge variant={dbReady ? 'success' : 'danger'} size="sm">
              {dbReady ? 'CONNECTED' : 'ERROR'}
            </Badge>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            SQLite connection: {readiness?.database_status || 'unknown'}
          </p>
        </Card>
      </div>

      {/* Monitoring Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <KPICard
            title="Total Predictions"
            value={summary.total_predictions.toLocaleString()}
            icon={Activity}
            color="blue"
            subtitle="Logged prediction requests"
          />
          <KPICard
            title="Average Latency"
            value={`${summary.avg_latency_ms.toFixed(2)} ms`}
            icon={CheckCircle}
            color={summary.avg_latency_ms < 100 ? 'green' : 'primary'}
            subtitle={`P95: ${summary.p95_latency_ms.toFixed(1)} ms · P99: ${summary.p99_latency_ms.toFixed(1)} ms`}
          />
          <KPICard
            title="Observed Fraud Rate"
            value={`${(summary.fraud_rate * 100).toFixed(2)}%`}
            icon={AlertTriangle}
            color="red"
            subtitle="Share of API calls flagged as fraud"
          />
          <KPICard
            title="Monitoring Status"
            value={overallHealthy ? 'Operational' : 'Check Logs'}
            icon={Server}
            color={overallHealthy ? 'green' : 'red'}
            subtitle={`Mean prob: ${(summary.avg_fraud_probability * 100).toFixed(2)}%`}
          />
        </div>
      )}

      {/* Feature Drift Status (Zero Placeholder PSI Numbers) */}
      <Card
        title="Feature Drift Monitoring (Population Stability Index)"
        subtitle={
          drift
            ? `Baseline: ${drift.baseline} · Window: ${drift.comparison_window}`
            : 'Drift service status'
        }
        action={<Badge variant={driftBadge.variant}>{driftBadge.label}</Badge>}
      >
        {driftUnavailable || !drift ? (
          <div className="p-6 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-900">
              <p className="font-semibold">Monitoring Unavailable</p>
              <p className="text-xs mt-1">
                Could not retrieve drift telemetry from `/api/v1/monitoring/drift`. Ensure the
                backend service is reachable and retry.
              </p>
            </div>
          </div>
        ) : drift.drift_state === 'baseline_not_configured' ? (
          <div className="p-5 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900 space-y-1">
              <p className="font-semibold">Baseline Not Configured</p>
              <p className="text-xs leading-relaxed">
                {drift.status_message ||
                  'No reference feature baseline distribution is configured on this server. FraudGuard does not display placeholder or estimated PSI values.'}
              </p>
              <p className="text-xs text-blue-700">
                Predictions in current window: <strong>{drift.total_predictions}</strong>
              </p>
            </div>
          </div>
        ) : drift.drift_state === 'insufficient_data' ? (
          <div className="p-5 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-900 space-y-1">
              <p className="font-semibold">Insufficient Monitoring Data</p>
              <p className="text-xs leading-relaxed">
                {drift.status_message ||
                  `At least ${drift.minimum_samples_required || 30} predictions are needed before genuine PSI values can be computed.`}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-xs text-green-800 bg-green-50 border border-green-200 rounded-lg px-3.5 py-2.5">
              Actual drift measurement available across {drift.total_predictions} predictions in the
              active window. PSI &lt; 0.10 Stable · 0.10–0.20 Moderate · &gt;= 0.20 Significant.
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={drift.drift_metrics}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="feature" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="psi_value" name="PSI Value" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Feature</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Measured PSI</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {drift.drift_metrics.map((m) => (
                    <tr key={m.feature}>
                      <td className="px-4 py-2.5 font-medium text-gray-900">{m.feature}</td>
                      <td className="px-4 py-2.5 font-mono text-gray-900">{m.psi_value.toFixed(6)}</td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            m.status === 'stable'
                              ? 'success'
                              : m.status === 'moderate'
                              ? 'warning'
                              : 'danger'
                          }
                          size="sm"
                        >
                          {m.status.toUpperCase()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
