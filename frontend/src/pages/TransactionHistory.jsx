import { useCallback, useEffect, useState } from 'react';
import {
  History,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Eye,
  X,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import * as fraudApi from '../services/fraudApi';

export default function TransactionHistory() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);

  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    modelVersion: '',
    riskLevel: '',
    startDate: '',
    endDate: '',
  });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fraudApi.getHistory({
        page,
        pageSize,
        ...appliedFilters,
      });
      setPredictions(response.predictions || []);
      setTotal(response.total || 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedFilters]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const applyFilters = () => {
    const applied = {};
    if (filters.modelVersion) applied.modelVersion = filters.modelVersion;
    if (filters.riskLevel) applied.riskLevel = filters.riskLevel;
    if (filters.startDate) applied.startDate = new Date(filters.startDate).toISOString();
    if (filters.endDate) applied.endDate = new Date(filters.endDate).toISOString();
    setAppliedFilters(applied);
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ modelVersion: '', riskLevel: '', startDate: '', endDate: '' });
    setAppliedFilters({});
    setSearchTerm('');
    setPage(1);
  };

  const filteredPredictions = predictions.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.request_id).toLowerCase().includes(q) ||
      String(p.model_version).toLowerCase().includes(q) ||
      String(p.predicted_class).toLowerCase().includes(q) ||
      String(p.risk_level).toLowerCase().includes(q) ||
      p.amount.toFixed(2).includes(q)
    );
  });

  const downloadCSV = () => {
    if (filteredPredictions.length === 0) return;
    const headers = [
      'ID',
      'Request ID',
      'Timestamp UTC',
      'Model Version',
      'Model Name',
      'Threshold Used',
      'Fraud Probability',
      'Classification',
      'Risk Tier',
      'Amount EUR',
      'Latency ms',
    ];
    const rows = filteredPredictions.map((p) => [
      p.id,
      p.request_id,
      p.timestamp_utc,
      p.model_version,
      `"${p.model_name}"`,
      p.threshold_used ?? '',
      p.fraud_probability.toFixed(6),
      p.predicted_class,
      p.risk_level,
      p.amount.toFixed(2),
      p.latency_ms.toFixed(2),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fraudguard_history_page_${page}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (isoString) => {
    return new Date(isoString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Request ID, model, classification, risk or amount..."
              className="input pl-9 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="btn btn-secondary text-sm inline-flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters {Object.keys(appliedFilters).length > 0 && `(${Object.keys(appliedFilters).length})`}
            </button>
            <button
              type="button"
              onClick={loadHistory}
              className="btn btn-secondary text-sm inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={downloadCSV}
              disabled={filteredPredictions.length === 0}
              className="btn btn-primary text-sm inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="label">Model Version</label>
                <select
                  value={filters.modelVersion}
                  onChange={(e) => setFilters({ ...filters, modelVersion: e.target.value })}
                  className="input bg-white text-sm"
                >
                  <option value="">All Models</option>
                  <option value="v1">Version 1 (XGBoost)</option>
                  <option value="v2">Version 2 (LightGBM)</option>
                </select>
              </div>
              <div>
                <label className="label">Risk Tier</label>
                <select
                  value={filters.riskLevel}
                  onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })}
                  className="input bg-white text-sm"
                >
                  <option value="">All Risk Tiers</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="label">From Date & Time</label>
                <input
                  type="datetime-local"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="input text-sm"
                />
              </div>
              <div>
                <label className="label">To Date & Time</label>
                <input
                  type="datetime-local"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="input text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={clearFilters} className="btn btn-secondary text-sm">
                Reset
              </button>
              <button type="button" onClick={applyFilters} className="btn btn-primary text-sm">
                Apply Filters
              </button>
            </div>
          </div>
        )}
      </Card>

      {error && <ErrorMessage error={error} onRetry={loadHistory} />}

      {/* Table */}
      <Card
        title="Prediction Audit Log"
        subtitle={
          loading
            ? 'Loading records...'
            : `Showing ${filteredPredictions.length} row(s) on page ${page} (${total.toLocaleString()} total matching)`
        }
        action={
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 border border-gray-300 rounded-md bg-white"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        }
      >
        {loading ? (
          <LoadingSpinner text="Fetching prediction history..." />
        ) : filteredPredictions.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-700">No prediction records match your view</p>
            <p className="text-xs text-gray-500 mt-1">
              Run Single Check, Bulk Analysis or Model Comparison, or clear active filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Model</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fraud Probability</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Classification</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Tier</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Latency</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredPredictions.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-700">
                      {formatTimestamp(p.timestamp_utc)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-semibold text-gray-900">{p.model_version.toUpperCase()}</span>
                      <span className="block text-xs text-gray-500">{p.model_name}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900">
                      €{p.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-gray-900">
                      {(p.fraud_probability * 100).toFixed(4)}%
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={p.predicted_class === 'fraud' ? 'danger' : 'success'} size="sm">
                        {p.predicted_class.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant={p.risk_level} size="sm">
                        {p.risk_level.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-600">
                      {p.latency_ms.toFixed(2)} ms
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {total > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-between">
            <span className="text-xs text-gray-600">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="btn btn-secondary text-xs inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="btn btn-secondary text-xs inline-flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Detailed Record Modal (strictly stored DB metadata only) */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900">Stored Prediction Details</h3>
                <p className="text-xs text-gray-500">Exact audit metadata persisted in SQLite</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              {[
                ['Record ID', `#${selectedRecord.id}`],
                ['Request ID', selectedRecord.request_id],
                ['Timestamp (UTC)', formatTimestamp(selectedRecord.timestamp_utc)],
                ['Model Version', selectedRecord.model_version.toUpperCase()],
                ['Model Algorithm', selectedRecord.model_name],
                [
                  'Model Threshold',
                  selectedRecord.threshold_used !== null && selectedRecord.threshold_used !== undefined
                    ? selectedRecord.threshold_used.toFixed(2)
                    : 'Not stored',
                ],
                [
                  'Artifact SHA-256 Prefix',
                  selectedRecord.model_sha256_prefix || 'Not stored',
                ],
                ['Fraud Probability', `${(selectedRecord.fraud_probability * 100).toFixed(4)}%`],
                ['Classification', selectedRecord.predicted_class.toUpperCase()],
                ['Application Risk Tier', selectedRecord.risk_level.toUpperCase()],
                ['Transaction Amount', `€${selectedRecord.amount.toFixed(2)}`],
                ['Inference Latency', `${selectedRecord.latency_ms.toFixed(2)} ms`],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-gray-100 pb-2">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-mono text-xs sm:text-sm text-gray-900 text-right break-all">
                    {val}
                  </span>
                </div>
              ))}
              <p className="text-xs text-gray-500 pt-1">
                Note: For privacy and database minimization, raw PCA input vectors (V1–V28) are not
                persisted in the audit log table.
              </p>
            </div>
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="btn btn-primary text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
