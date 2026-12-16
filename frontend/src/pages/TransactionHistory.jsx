import React, { useState, useEffect } from 'react';
import { History, Filter, Download, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import * as fraudApi from '../services/fraudApi';

export default function TransactionHistory() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const totalPages = Math.ceil(total / pageSize);
  
  // Filters
  const [filters, setFilters] = useState({
    modelVersion: '',
    riskLevel: '',
    startDate: '',
    endDate: ''
  });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadHistory();
  }, [page, pageSize, appliedFilters]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        page,
        page_size: pageSize,
        ...appliedFilters
      };
      
      const response = await fraudApi.getHistory(params);
      setPredictions(response.predictions);
      setTotal(response.total);
    } catch (err) {
      setError(err.message || 'Failed to load transaction history');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    const applied = {};
    if (filters.modelVersion) applied.model_version = filters.modelVersion;
    if (filters.riskLevel) applied.risk_level = filters.riskLevel;
    if (filters.startDate) applied.start_date = new Date(filters.startDate).toISOString();
    if (filters.endDate) applied.end_date = new Date(filters.endDate).toISOString();
    
    setAppliedFilters(applied);
    setPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({
      modelVersion: '',
      riskLevel: '',
      startDate: '',
      endDate: ''
    });
    setAppliedFilters({});
    setPage(1);
  };

  const downloadCSV = () => {
    if (predictions.length === 0) return;
    
    const headers = [
      'ID', 'Request ID', 'Timestamp', 'Model Version', 'Model Name',
      'Fraud Probability', 'Classification', 'Risk Level', 'Amount', 'Latency (ms)'
    ];
    
    const rows = predictions.map(p => [
      p.id,
      p.request_id,
      p.timestamp_utc,
      p.model_version,
      p.model_name,
      p.fraud_probability.toFixed(6),
      p.predicted_class,
      p.risk_level,
      p.amount.toFixed(2),
      p.latency_ms.toFixed(2)
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transaction_history_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getClassBadgeColor = (classification) => {
    return classification === 'fraud' ? 'red' : 'green';
  };

  const getRiskBadgeColor = (risk) => {
    const colors = {
      low: 'green',
      medium: 'yellow',
      high: 'red'
    };
    return colors[risk] || 'gray';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <History className="w-7 h-7 text-blue-600" />
            Transaction History
          </h1>
          <p className="text-gray-600 mt-1">
            View and filter all prediction records
          </p>
        </div>
        
        <div className="flex gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          
          <button
            onClick={downloadCSV}
            disabled={predictions.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          
          <button
            onClick={loadHistory}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <Card>
          <div className="p-4 space-y-4">
            <h3 className="font-semibold text-lg">Filter Options</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Model Version
                </label>
                <select
                  value={filters.modelVersion}
                  onChange={(e) => setFilters({ ...filters, modelVersion: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Versions</option>
                  <option value="v1">V1 - XGBoost</option>
                  <option value="v2">V2 - LightGBM</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Risk Level
                </label>
                <select
                  value={filters.riskLevel}
                  onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Risk Levels</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={applyFilters}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Apply Filters
              </button>
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Summary */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-700">
            Showing <span className="font-semibold">{predictions.length}</span> of{' '}
            <span className="font-semibold">{total}</span> transactions
            {Object.keys(appliedFilters).length > 0 && (
              <span className="ml-2 text-blue-600">
                ({Object.keys(appliedFilters).length} filter{Object.keys(appliedFilters).length !== 1 ? 's' : ''} applied)
              </span>
            )}
          </span>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-700">Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm"
            >
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <Card>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <LoadingSpinner size="large" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorMessage message={error} />
          </div>
        ) : predictions.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600">No transactions found</p>
            {Object.keys(appliedFilters).length > 0 && (
              <button
                onClick={clearFilters}
                className="mt-3 text-blue-600 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Model
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Probability
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Classification
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Risk
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Latency
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {predictions.map((prediction) => (
                  <tr key={prediction.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">
                      #{prediction.id}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatTimestamp(prediction.timestamp_utc)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium text-gray-900">{prediction.model_version.toUpperCase()}</div>
                      <div className="text-xs text-gray-500">{prediction.model_name}</div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      ${prediction.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-900">
                      {(prediction.fraud_probability * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge color={getClassBadgeColor(prediction.predicted_class)}>
                        {prediction.predicted_class.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Badge color={getRiskBadgeColor(prediction.risk_level)}>
                        {prediction.risk_level.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {prediction.latency_ms.toFixed(1)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {!loading && predictions.length > 0 && (
        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-700">
            Page <span className="font-semibold">{page}</span> of{' '}
            <span className="font-semibold">{totalPages}</span>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              First
            </button>
            
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
              className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              Last
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
