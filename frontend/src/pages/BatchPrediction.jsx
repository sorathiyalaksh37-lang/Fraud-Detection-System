import { useEffect, useState } from 'react';
import {
  Upload,
  Download,
  AlertCircle,
  CheckCircle,
  FileText,
  Layers,
  Info,
  Play,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { predictBatch, getVerifiedSamples } from '../services/fraudApi';
import {
  REQUIRED_FEATURES,
  parseTransactionsCSV,
  downloadCSVTemplate,
} from '../data/sampleTransactions';

const WORKFLOW_STEPS = [
  { num: 1, label: 'Template' },
  { num: 2, label: 'Columns' },
  { num: 3, label: 'Upload CSV' },
  { num: 4, label: 'Preview' },
  { num: 5, label: 'Validate' },
  { num: 6, label: 'Select Model' },
  { num: 7, label: 'Run Analysis' },
  { num: 8, label: 'Review' },
  { num: 9, label: 'Export' },
];

const BatchPrediction = () => {
  const [samples, setSamples] = useState([]);
  const [file, setFile] = useState(null);
  const [parsedRows, setParsedRows] = useState(null);
  const [parseError, setParseError] = useState(null);
  const [modelVersion, setModelVersion] = useState('v1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showColumns, setShowColumns] = useState(false);

  useEffect(() => {
    let active = true;
    getVerifiedSamples()
      .then((res) => {
        if (active && res.available && Array.isArray(res.samples)) {
          setSamples(res.samples);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setResult(null);
    setError(null);
    setParseError(null);
    setParsedRows(null);

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setFile(null);
      setParseError('Please upload a file with a .csv extension.');
      return;
    }

    setFile(selectedFile);
    try {
      const text = await selectedFile.text();
      const rows = parseTransactionsCSV(text, { maxRows: 1000 });
      setParsedRows(rows);
    } catch (err) {
      setParseError(err.message || 'CSV validation failed.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!parsedRows || parsedRows.length === 0) {
      setError('Upload and validate a valid CSV file before running batch analysis.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await predictBatch(parsedRows, modelVersion);
      setResult(response);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Batch prediction request failed.');
    } finally {
      setLoading(false);
    }
  };

  const downloadResults = () => {
    if (!result) return;
    const headers = [
      'row_number',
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
    const rows = result.predictions.map((pred, index) => [
      index + 1,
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
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fraudguard_batch_${result.batch_id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  // Compute current guided step (1-9)
  const activeStep = result
    ? 8
    : loading
    ? 7
    : parsedRows
    ? 6
    : parseError
    ? 5
    : 1;

  const riskCounts = result
    ? result.predictions.reduce(
        (acc, p) => {
          acc[p.risk_tier] = (acc[p.risk_tier] || 0) + 1;
          return acc;
        },
        { low: 0, medium: 0, high: 0 }
      )
    : { low: 0, medium: 0, high: 0 };

  return (
    <div className="space-y-6">
      {/* Page Title & Guided Progress */}
      <Card>
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Layers className="w-6 h-6 text-primary-600" />
                Bulk Transaction Analysis
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Upload a CSV containing multiple transactions and analyze them using your selected fraud detection model.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadCSVTemplate(samples)}
              className="btn btn-secondary text-sm inline-flex items-center gap-2 self-start md:self-auto"
            >
              <Download className="w-4 h-4" />
              Step 1: Download CSV Template
            </button>
          </div>

          {/* 9-Step Progress Strip */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 pt-3 border-t border-gray-100">
            {WORKFLOW_STEPS.map((s) => {
              const completed = s.num < activeStep || (s.num === 8 && Boolean(result));
              const current = s.num === activeStep;
              return (
                <div
                  key={s.num}
                  className={`px-2 py-1.5 rounded-lg border text-center text-xs ${
                    completed
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : current
                      ? 'bg-primary-50 border-primary-300 text-primary-800 font-semibold'
                      : 'bg-gray-50 border-gray-200 text-gray-500'
                  }`}
                >
                  <span className="font-mono font-bold">{s.num}.</span> {s.label}
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Step 2: Required Columns */}
      <Card
        title="Step 2: Understand Required Columns"
        subtitle="Your CSV must include these exact 30 column names in numeric, finite format (max 1,000 rows)"
        action={
          <button
            type="button"
            onClick={() => setShowColumns(!showColumns)}
            className="text-xs font-semibold text-primary-600 hover:text-primary-700"
          >
            {showColumns ? 'Hide column list' : 'Show all 30 columns'}
          </button>
        }
      >
        <div className="text-xs text-gray-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <span>
            Required header columns: <strong>Time</strong> (&gt;= 0), <strong>V1–V28</strong>{' '}
            (finite PCA numbers), and <strong>Amount</strong> (&gt;= 0). Invalid rows are never
            silently dropped; row numbers and exact validation errors are reported immediately.
          </span>
        </div>
        {showColumns && (
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-10 gap-2">
            {REQUIRED_FEATURES.map((col) => (
              <span
                key={col}
                className="text-xs font-mono bg-gray-100 text-gray-800 px-2 py-1 rounded text-center"
              >
                {col}
              </span>
            ))}
          </div>
        )}
      </Card>

      {/* Steps 3–7: Upload, Preview, Validate, Model, Run */}
      <Card
        title="Steps 3–7: Upload, Preview, Validate & Run Analysis"
        subtitle="Files are validated client-side before sending the ordered batch to the backend API"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 3: File Dropzone */}
          <div>
            <label className="label">Step 3: Upload CSV File</label>
            <label
              htmlFor="batch-csv-input"
              className="mt-1 flex flex-col items-center justify-center px-6 py-7 border-2 border-dashed border-gray-300 rounded-xl hover:border-primary-400 cursor-pointer bg-gray-50/50 transition-colors"
            >
              <Upload className="w-10 h-10 text-gray-400 mb-2" />
              <span className="text-sm font-semibold text-primary-600">
                {file ? `Selected: ${file.name}` : 'Click to choose a CSV file'}
              </span>
              <span className="text-xs text-gray-500 mt-1">
                Up to 1,000 rows · 30 columns required (Time, V1–V28, Amount)
              </span>
              <input
                id="batch-csv-input"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="sr-only"
                disabled={loading}
              />
            </label>
          </div>

          {/* Step 5: Validation Feedback */}
          {parseError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-red-900">
                  Step 5 Validation Failed (No rows skipped)
                </h4>
                <p className="text-sm text-red-800 mt-0.5">{parseError}</p>
              </div>
            </div>
          )}

          {parsedRows && !parseError && (
            <>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-green-900">
                  <p className="font-semibold">
                    Step 5 Validation Passed — {parsedRows.length.toLocaleString()} valid
                    transaction(s) ready
                  </p>
                  <p className="text-xs text-green-800 mt-0.5">
                    All 30 columns verified numeric & finite, Time &gt;= 0, Amount &gt;= 0, and original row ordering preserved.
                  </p>
                </div>
              </div>

              {/* Step 4: Preview Table */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-500" />
                  Step 4: Preview Records (First {Math.min(parsedRows.length, 5)} of {parsedRows.length})
                </h4>
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200 text-xs">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">Row #</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">Time (s)</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">Amount (€)</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">V1</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">V2</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">V14</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-500">V17</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {parsedRows.slice(0, 5).map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-mono text-gray-700">{idx + 1}</td>
                          <td className="px-3 py-2 font-mono text-gray-700">{row.Time}</td>
                          <td className="px-3 py-2 font-semibold text-gray-900">
                            €{row.Amount.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 font-mono text-gray-600">{row.V1.toFixed(4)}</td>
                          <td className="px-3 py-2 font-mono text-gray-600">{row.V2.toFixed(4)}</td>
                          <td className="px-3 py-2 font-mono text-gray-600">{row.V14.toFixed(4)}</td>
                          <td className="px-3 py-2 font-mono text-gray-600">{row.V17.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* Step 6: Model Selection */}
          <div>
            <label htmlFor="batch-model-select" className="label">
              Step 6: Select Model Version
            </label>
            <select
              id="batch-model-select"
              value={modelVersion}
              onChange={(e) => setModelVersion(e.target.value)}
              className="input bg-white"
              disabled={loading}
            >
              <option value="v1">Version 1 — XGBoost (Threshold 0.15, fraud-capture baseline)</option>
              <option value="v2">Version 2 — LightGBM (Threshold 0.50, false-alarm reduction)</option>
            </select>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Step 7: Submit */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || !parsedRows || Boolean(parseError)}
              className="btn btn-primary px-6 py-2.5 font-semibold inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              {loading ? 'Running Batch Analysis...' : 'Step 7: Run Fraud Detection'}
            </button>
          </div>
        </form>
      </Card>

      {loading && (
        <Card>
          <LoadingSpinner text="Scoring batch transactions and persisting audit logs..." />
        </Card>
      )}

      {/* Steps 8 & 9: Results & Download */}
      {result && !loading && (
        <div className="space-y-6">
          <Card
            title="Step 8: Batch Analysis Summary"
            subtitle={`Batch ID: ${result.batch_id} · Avg latency: ${result.avg_latency_ms.toFixed(2)} ms/row`}
            action={
              <button
                type="button"
                onClick={downloadResults}
                className="btn btn-primary text-sm inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Step 9: Download CSV Results
              </button>
            }
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="p-3.5 rounded-lg bg-gray-50 border border-gray-200">
                <p className="text-xs text-gray-600">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{result.total_transactions}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200">
                <p className="text-xs text-red-700">Fraud Predictions</p>
                <p className="text-2xl font-bold text-red-700 mt-1">{result.fraud_count}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-green-50 border border-green-200">
                <p className="text-xs text-green-700">Genuine Predictions</p>
                <p className="text-2xl font-bold text-green-700 mt-1">{result.genuine_count}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-green-50/60 border border-green-200">
                <p className="text-xs text-gray-600">Low Risk (&lt;15%)</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{riskCounts.low}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-yellow-50 border border-yellow-200">
                <p className="text-xs text-yellow-800">Medium Risk (15–75%)</p>
                <p className="text-2xl font-bold text-yellow-800 mt-1">{riskCounts.medium}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-red-50/60 border border-red-200">
                <p className="text-xs text-red-800">High Risk (&gt;=75%)</p>
                <p className="text-2xl font-bold text-red-800 mt-1">{riskCounts.high}</p>
              </div>
            </div>
          </Card>

          <Card
            title="Transaction-Level Results"
            subtitle="Preserves exact input CSV row order"
          >
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Row #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Fraud Probability
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Classification
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Risk Tier
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Latency
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {result.predictions.map((pred, idx) => (
                    <tr key={pred.request_id} className="hover:bg-gray-50">
                      <td className="px-4 py-2.5 font-mono text-gray-700">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-gray-900">
                        €{pred.amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-gray-900">
                        {(pred.fraud_probability * 100).toFixed(4)}%
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={pred.classification === 'fraud' ? 'danger' : 'success'} size="sm">
                          {pred.classification.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={pred.risk_tier} size="sm">
                          {pred.risk_tier.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-500">
                        {pred.latency_ms.toFixed(2)} ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default BatchPrediction;
