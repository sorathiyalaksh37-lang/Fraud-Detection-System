import React, { useState } from 'react';
import { Upload, Download, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { predictBatch } from '../services/fraudApi';

const REQUIRED_COLUMNS = [
  'Time',
  'V1',
  'V2',
  'V3',
  'V4',
  'V5',
  'V6',
  'V7',
  'V8',
  'V9',
  'V10',
  'V11',
  'V12',
  'V13',
  'V14',
  'V15',
  'V16',
  'V17',
  'V18',
  'V19',
  'V20',
  'V21',
  'V22',
  'V23',
  'V24',
  'V25',
  'V26',
  'V27',
  'V28',
  'Amount',
];

const BatchPrediction = () => {
  const [file, setFile] = useState(null);
  const [modelVersion, setModelVersion] = useState('v1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [parseError, setParseError] = useState(null);

  const parseCSV = (text) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV file must contain at least a header and one data row');
    }

    const headers = lines[0].split(',').map((h) => h.trim());

    // Validate headers
    const missingColumns = REQUIRED_COLUMNS.filter((col) => !headers.includes(col));
    if (missingColumns.length > 0) {
      throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
    }

    // Parse data rows
    const transactions = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length !== headers.length) {
        throw new Error(`Row ${i} has incorrect number of columns`);
      }

      const transaction = {};
      headers.forEach((header, index) => {
        if (REQUIRED_COLUMNS.includes(header)) {
          const value = parseFloat(values[index]);
          if (isNaN(value)) {
            throw new Error(`Invalid numeric value for ${header} in row ${i}`);
          }
          if (!isFinite(value)) {
            throw new Error(`Non-finite value for ${header} in row ${i}`);
          }
          if (header === 'Time' && value < 0) {
            throw new Error(`Negative Time value in row ${i}`);
          }
          if (header === 'Amount' && value < 0) {
            throw new Error(`Negative Amount value in row ${i}`);
          }
          transaction[header] = value;
        }
      });

      transactions.push(transaction);
    }

    if (transactions.length > 1000) {
      throw new Error(`Too many transactions (${transactions.length}). Maximum is 1000.`);
    }

    return transactions;
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) {
      return;
    }

    if (!selectedFile.name.endsWith('.csv')) {
      setParseError('Please select a CSV file');
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setParseError(null);
    setError(null);
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError('Please select a CSV file');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setParseError(null);

    try {
      // Read and parse CSV
      const text = await file.text();
      const transactions = parseCSV(text);

      // Send to API
      const response = await predictBatch(transactions, modelVersion);
      setResult(response);
    } catch (err) {
      if (err.message && !err.response) {
        setParseError(err.message);
      } else {
        setError(err.response?.data?.detail || err.message || 'Batch prediction failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadResults = () => {
    if (!result) return;

    // Create CSV content
    const headers = [
      'request_id',
      'fraud_probability',
      'classification',
      'risk_tier',
      'model_version',
      'threshold_used',
      'amount',
      'latency_ms',
      'prediction_timestamp',
    ];

    const rows = result.predictions.map((pred) => [
      pred.request_id,
      pred.fraud_probability,
      pred.classification,
      pred.risk_tier,
      pred.model_version,
      pred.threshold_used,
      pred.amount,
      pred.latency_ms,
      pred.prediction_timestamp,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fraud_predictions_${result.batch_id}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const downloadTemplate = () => {
    const headers = REQUIRED_COLUMNS.join(',');
    const sampleRow = [
      '0.0',
      '-1.36',
      '-0.07',
      '2.54',
      '1.38',
      '-0.34',
      '0.46',
      '0.24',
      '0.10',
      '0.36',
      '0.09',
      '-0.55',
      '-0.62',
      '-0.99',
      '-0.31',
      '1.47',
      '-0.47',
      '0.21',
      '0.03',
      '0.40',
      '0.25',
      '-0.02',
      '0.28',
      '-0.11',
      '0.07',
      '0.13',
      '-0.19',
      '0.13',
      '-0.02',
      '149.62',
    ].join(',');

    const csvContent = `${headers}\n${sampleRow}`;
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'batch_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Instructions */}
      <Card>
        <div className="flex items-start">
          <Upload className="w-5 h-5 text-primary-500 mt-0.5 mr-3 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-sm font-medium text-gray-900">Batch Prediction</h3>
            <p className="mt-1 text-sm text-gray-600">
              Upload a CSV file with up to 1000 transactions. The file must contain all 30 required
              features: Time, V1-V28, and Amount.
            </p>
            <button onClick={downloadTemplate} className="mt-2 btn btn-secondary text-sm">
              <Download className="w-4 h-4 mr-2" />
              Download Template
            </button>
          </div>
        </div>
      </Card>

      {/* Upload Form */}
      <Card title="Upload CSV File" subtitle="Select model and upload transaction data">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Model Selection */}
          <div>
            <label className="label">Model Version</label>
            <select
              value={modelVersion}
              onChange={(e) => setModelVersion(e.target.value)}
              className="input"
              disabled={loading}
            >
              <option value="v1">Version 1 (XGBoost, threshold 0.15)</option>
              <option value="v2">Version 2 (LightGBM, threshold 0.50)</option>
            </select>
          </div>

          {/* File Upload */}
          <div>
            <label className="label">CSV File</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary-400 transition-colors">
              <div className="space-y-1 text-center">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500"
                  >
                    <span>Upload a file</span>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      accept=".csv"
                      className="sr-only"
                      onChange={handleFileChange}
                      disabled={loading}
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-xs text-gray-500">CSV file up to 1000 transactions</p>
              </div>
            </div>
            {file && (
              <p className="mt-2 text-sm text-gray-600">
                Selected: <span className="font-medium">{file.name}</span>
              </p>
            )}
          </div>

          {/* Parse Error */}
          {parseError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <AlertCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-medium text-red-800">CSV Validation Error</h4>
                  <p className="text-sm text-red-700 mt-1">{parseError}</p>
                </div>
              </div>
            </div>
          )}

          {/* API Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || !file}
              className="btn btn-primary"
            >
              {loading ? 'Processing...' : 'Predict Batch'}
            </button>
          </div>
        </form>
      </Card>

      {/* Loading State */}
      {loading && (
        <Card>
          <LoadingSpinner text="Processing batch predictions..." />
        </Card>
      )}

      {/* Results */}
      {result && (
        <>
          {/* Summary */}
          <Card
            title="Batch Results"
            subtitle={`Batch ID: ${result.batch_id}`}
            action={
              <button onClick={downloadResults} className="btn btn-secondary text-sm">
                <Download className="w-4 h-4 mr-2" />
                Download Results
              </button>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {result.total_transactions}
                </p>
              </div>
              <div className="bg-red-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Fraud Detected</p>
                <p className="text-2xl font-bold text-red-600 mt-1">{result.fraud_count}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Genuine</p>
                <p className="text-2xl font-bold text-green-600 mt-1">{result.genuine_count}</p>
              </div>
              <div className="bg-primary-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Avg Probability</p>
                <p className="text-2xl font-bold text-primary-600 mt-1">
                  {(result.avg_fraud_probability * 100).toFixed(2)}%
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="text-sm">
                <span className="text-gray-600">Average Latency:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {result.avg_latency_ms.toFixed(2)} ms
                </span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Fraud Rate:</span>
                <span className="ml-2 font-semibold text-gray-900">
                  {((result.fraud_count / result.total_transactions) * 100).toFixed(2)}%
                </span>
              </div>
            </div>
          </Card>

          {/* Individual Predictions */}
          <Card title="Individual Predictions" subtitle="Detailed results for each transaction">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Probability
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Classification
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Risk Tier
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Latency
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {result.predictions.map((pred, index) => (
                    <tr key={pred.request_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        {(pred.fraud_probability * 100).toFixed(4)}%
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {pred.classification === 'fraud' ? (
                          <Badge variant="danger">Fraud</Badge>
                        ) : (
                          <Badge variant="success">Genuine</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={pred.risk_tier}>{pred.risk_tier.toUpperCase()}</Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        ${pred.amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                        {pred.latency_ms.toFixed(2)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Required Columns */}
      <Card title="Required CSV Columns" subtitle="All 30 columns must be present">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
          {REQUIRED_COLUMNS.map((col) => (
            <div
              key={col}
              className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-1 rounded"
            >
              {col}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default BatchPrediction;
