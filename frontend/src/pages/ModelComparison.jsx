import { useEffect, useState } from 'react';
import {
  GitCompare,
  TrendingUp,
  Zap,
  Info,
  Upload,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  ChevronDown,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Tooltip from '../components/common/Tooltip';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { compareModels, getVerifiedSamples } from '../services/fraudApi';
import {
  REQUIRED_FEATURES,
  PCA_FEATURES,
  getFeatureDescription,
  parseTransactionsCSV,
} from '../data/sampleTransactions';

const createEmptyForm = () => {
  const empty = {};
  REQUIRED_FEATURES.forEach((f) => {
    empty[f] = '';
  });
  return empty;
};

const ModelComparison = () => {
  const [inputMode, setInputMode] = useState('sample'); // 'sample' | 'csv' | 'manual'
  const [samplesState, setSamplesState] = useState({
    loading: true,
    available: false,
    samples: [],
    message: '',
  });
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [csvTxn, setCsvTxn] = useState(null);
  const [csvInfo, setCsvInfo] = useState('');
  const [formData, setFormData] = useState(createEmptyForm);
  const [validationErrors, setValidationErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [error, setError] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSamples = async () => {
      try {
        const res = await getVerifiedSamples();
        if (!active) return;
        const list = res.samples || [];
        setSamplesState({
          loading: false,
          available: Boolean(res.available && list.length > 0),
          samples: list,
          message: res.message || '',
        });
        if (res.available && list.length > 0) {
          setSelectedSampleId(list[0].id);
        }
      } catch (err) {
        if (!active) return;
        setSamplesState({
          loading: false,
          available: false,
          samples: [],
          message: 'Verified sample dataset could not be loaded from backend.',
        });
      }
    };
    loadSamples();
    return () => {
      active = false;
    };
  }, []);

  const selectedSample = samplesState.samples.find((s) => s.id === selectedSampleId) || null;

  const handleModeSwitch = (nextMode) => {
    setInputMode(nextMode);
    setError(null);
    setComparison(null);
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setCsvTxn(null);
    setCsvInfo('');
    try {
      const text = await file.text();
      const rows = parseTransactionsCSV(text, { maxRows: 1000 });
      const first = rows[0];
      setCsvTxn(first);
      setCsvInfo(
        `Validated row 1 of ${rows.length} from "${file.name}" (Amount €${first.Amount.toFixed(2)}, Time ${first.Time}s).`
      );
      const stringified = {};
      REQUIRED_FEATURES.forEach((f) => {
        stringified[f] = String(first[f]);
      });
      setFormData(stringified);
    } catch (err) {
      setError(`CSV validation error: ${err.message}`);
    }
  };

  const handleManualChange = (feature, value) => {
    setFormData((prev) => ({ ...prev, [feature]: value }));
    if (validationErrors[feature]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[feature];
        return next;
      });
    }
  };

  const validateManualForm = () => {
    const errors = {};
    REQUIRED_FEATURES.forEach((feature) => {
      const raw = String(formData[feature] ?? '').trim();
      if (raw === '') {
        errors[feature] = 'Required';
        return;
      }
      const lower = raw.toLowerCase();
      if (['nan', 'inf', '-inf', 'infinity', '-infinity'].includes(lower)) {
        errors[feature] = 'Must be finite';
        return;
      }
      const numVal = Number(raw);
      if (Number.isNaN(numVal) || !Number.isFinite(numVal)) {
        errors[feature] = 'Invalid number';
        return;
      }
      if ((feature === 'Time' || feature === 'Amount') && numVal < 0) {
        errors[feature] = `${feature} >= 0`;
      }
    });
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCompare = async (e) => {
    e.preventDefault();
    setError(null);
    setComparison(null);

    let payload = null;
    if (inputMode === 'sample') {
      if (!samplesState.available || !selectedSample) {
        setError('No verified sample is available. Upload a CSV row or use Advanced Manual Input.');
        return;
      }
      payload = selectedSample.features;
    } else if (inputMode === 'csv') {
      if (!csvTxn) {
        setError('Please upload a valid 30-feature CSV file first.');
        return;
      }
      payload = csvTxn;
    } else {
      if (!validateManualForm()) {
        setError('Please fix the highlighted fields before comparing.');
        return;
      }
      payload = {};
      REQUIRED_FEATURES.forEach((f) => {
        payload[f] = Number(formData[f]);
      });
    }

    setLoading(true);
    try {
      const response = await compareModels(payload);
      setComparison(response);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Model comparison request failed.');
    } finally {
      setLoading(false);
    }
  };

  const v1 = comparison?.v1 || null;
  const v2 = comparison?.v2 || null;

  const renderModelCard = (res, version) => {
    if (!res) return null;
    const isFraud = res.classification === 'fraud';
    const title = version === 'v1' ? 'MODEL V1 — XGBoost' : 'MODEL V2 — LightGBM';
    const latency = typeof res.latency_ms === 'number' ? `${res.latency_ms.toFixed(2)} ms` : 'N/A';

    return (
      <Card>
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-gray-200">
            <div>
              <h3 className="text-base font-bold text-gray-900">{title}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{res.model_name}</p>
            </div>
            <Badge variant={isFraud ? 'danger' : 'success'} size="md">
              {res.classification.toUpperCase()}
            </Badge>
          </div>

          <div>
            <div className="flex justify-between items-baseline mb-1.5">
              <span className="text-sm font-medium text-gray-700">Fraud Probability</span>
              <span className="text-2xl font-bold font-mono text-gray-900">
                {(res.fraud_probability * 100).toFixed(4)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5">
              <div
                className={`h-2.5 rounded-full ${
                  res.fraud_probability >= 0.75
                    ? 'bg-red-500'
                    : res.fraud_probability >= 0.15
                    ? 'bg-yellow-500'
                    : 'bg-green-500'
                }`}
                style={{
                  width: `${Math.max(Math.min(res.fraud_probability * 100, 100), 1)}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100 text-xs">
            <div>
              <span className="text-gray-500 block">Threshold</span>
              <span className="font-mono font-semibold text-gray-900">
                {res.threshold_used.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block">Risk Tier</span>
              <div className="mt-0.5">
                <Badge variant={res.risk_tier} size="sm">
                  {res.risk_tier.toUpperCase()}
                </Badge>
              </div>
            </div>
            <div>
              <span className="text-gray-500 block">Latency</span>
              <span className="font-mono font-semibold text-gray-900">{latency}</span>
            </div>
          </div>
        </div>
      </Card>
    );
  };

  const renderLatencySummary = () => {
    if (!v1 || !v2) return 'N/A';
    if (typeof v1.latency_ms === 'number' && typeof v2.latency_ms === 'number') {
      const diff = Math.abs(v1.latency_ms - v2.latency_ms).toFixed(2);
      const faster = v1.latency_ms <= v2.latency_ms ? 'V1' : 'V2';
      return `${faster} (${diff} ms faster)`;
    }
    return `${(comparison?.total_latency_ms || 0).toFixed(2)} ms total`;
  };

  return (
    <div className="space-y-6">
      {/* Page Header Banner */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <GitCompare className="w-6 h-6 text-primary-600" />
            Compare Fraud Detection Models
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Evaluate the same valid transaction using both registered ML models.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowHelp(!showHelp)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-2 rounded-lg hover:bg-blue-100 self-start md:self-auto"
        >
          <Info className="w-4 h-4" />
          Why models may disagree
          <ChevronDown className={`w-4 h-4 transition-transform ${showHelp ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {showHelp && (
        <Card className="bg-blue-50 border-blue-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-700 leading-relaxed">
            <div>
              <p className="font-semibold text-gray-900">V1 (XGBoost · Threshold 0.15)</p>
              <p className="mt-1">
                Uses the 30 original features and flags fraud when probability &gt;= 15%. Designed as
                a fraud-capture baseline that favors catching more suspicious cases.
              </p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">V2 (LightGBM · Threshold 0.50)</p>
              <p className="mt-1">
                Transforms the same 30 valid inputs inside a scikit-learn pipeline into 33
                engineered features and flags fraud at &gt;= 50%. Designed for higher precision and
                fewer false alarms.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Input Mode Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            id: 'sample',
            title: '1. Select Verified Sample',
            desc: 'Approved anonymized test dataset transaction',
          },
          {
            id: 'csv',
            title: '2. Upload Transaction Row (CSV)',
            desc: 'Validate & score row 1 of a 30-column CSV',
          },
          {
            id: 'manual',
            title: '3. Advanced Manual Input',
            desc: 'Edit all 30 features (Time, V1–V28, Amount)',
          },
        ].map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => handleModeSwitch(tab.id)}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              inputMode === tab.id
                ? 'border-primary-600 bg-primary-50/70'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <p className="text-sm font-semibold text-gray-900">{tab.title}</p>
            <p className="text-xs text-gray-600 mt-0.5">{tab.desc}</p>
          </button>
        ))}
      </div>

      {/* Input Card */}
      <Card
        title="Valid 30-Feature Transaction Input"
        subtitle="Calls POST /api/v1/predict/compare with identical validated features for V1 and V2"
      >
        <form onSubmit={handleCompare} className="space-y-5">
          {inputMode === 'sample' && (
            <div className="space-y-4">
              {samplesState.loading ? (
                <LoadingSpinner text="Loading verified historical samples..." />
              ) : !samplesState.available ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900">
                    <p className="font-semibold">Sample Dataset Not Configured</p>
                    <p className="mt-1">{samplesState.message}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="compare-sample" className="label">
                      Choose Verified Sample Transaction
                    </label>
                    <select
                      id="compare-sample"
                      value={selectedSampleId}
                      onChange={(e) => {
                        setSelectedSampleId(e.target.value);
                        setComparison(null);
                      }}
                      className="input bg-white"
                      disabled={loading}
                    >
                      {samplesState.samples.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.id} — {s.title} (€{s.amount_eur.toFixed(2)})
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedSample && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div>
                        <span className="font-semibold text-gray-900">{selectedSample.title}</span>
                        <p className="text-gray-600 mt-0.5">{selectedSample.summary}</p>
                      </div>
                      <div className="flex gap-6">
                        <div>
                          <span className="text-gray-500 block">Time</span>
                          <span className="font-mono font-semibold text-gray-900">
                            {selectedSample.time_seconds} s
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 block">Amount</span>
                          <span className="font-mono font-semibold text-gray-900">
                            €{selectedSample.amount_eur.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {inputMode === 'csv' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-primary-400 transition-colors">
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <label className="cursor-pointer inline-flex items-center px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700">
                  Select CSV File (30 required columns)
                  <input type="file" accept=".csv" onChange={handleCsvUpload} className="sr-only" />
                </label>
                <p className="text-xs text-gray-500 mt-2">
                  Uses the exact first data row (`Time`, `V1`–`V28`, `Amount`) without altering values.
                </p>
              </div>
              {csvInfo && (
                <div className="bg-green-50 border border-green-200 text-green-800 text-xs px-4 py-3 rounded-lg flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{csvInfo}</span>
                </div>
              )}
            </div>
          )}

          {inputMode === 'manual' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {['Time', 'Amount'].map((field) => (
                  <div key={field}>
                    <label htmlFor={`cmp-${field}`} className="label flex items-center">
                      {field === 'Time' ? 'Time (seconds >= 0)' : 'Amount (EUR >= 0)'}
                      <Tooltip text={getFeatureDescription(field)} />
                    </label>
                    <input
                      id={`cmp-${field}`}
                      type="number"
                      step="any"
                      min="0"
                      value={formData[field]}
                      onChange={(e) => handleManualChange(field, e.target.value)}
                      className={`input ${
                        validationErrors[field] ? 'border-red-500 ring-1 ring-red-500' : ''
                      }`}
                    />
                    {validationErrors[field] && (
                      <p className="mt-1 text-xs text-red-600">{validationErrors[field]}</p>
                    )}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">
                  Anonymized PCA Features (V1–V28)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                  {PCA_FEATURES.map((f) => (
                    <div key={f}>
                      <label htmlFor={`cmp-${f}`} className="block text-[11px] font-medium text-gray-700 mb-0.5">
                        {f}
                      </label>
                      <input
                        id={`cmp-${f}`}
                        type="number"
                        step="any"
                        value={formData[f]}
                        onChange={(e) => handleManualChange(f, e.target.value)}
                        className={`w-full px-2 py-1 text-xs border rounded ${
                          validationErrors[f] ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-300'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || (inputMode === 'sample' && !samplesState.available)}
              className="btn btn-primary px-6 py-2.5 font-semibold flex items-center gap-2"
            >
              <GitCompare className="w-4 h-4" />
              {loading ? 'Comparing Models...' : 'Compare Models'}
            </button>
          </div>
        </form>
      </Card>

      {loading && (
        <Card>
          <LoadingSpinner text="Running side-by-side comparison..." />
        </Card>
      )}

      {comparison && v1 && v2 && !loading && (
        <div className="space-y-6">
          {/* Side-by-side Model Results */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderModelCard(v1, 'v1')}
            {renderModelCard(v2, 'v2')}
          </div>

          {/* Comparison Summary */}
          <Card title="Comparison Summary" subtitle="Side-by-side agreement and delta breakdown">
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div
                  className={`p-3.5 rounded-lg border ${
                    comparison.models_agree
                      ? 'bg-green-50 border-green-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <p className="text-xs font-medium text-gray-600">Classification Agreement</p>
                  <p className="text-lg font-bold text-gray-900 mt-1">
                    {comparison.models_agree ? 'Agree' : 'Disagree'}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    V1: {v1.classification} · V2: {v2.classification}
                  </p>
                </div>

                <div
                  className={`p-3.5 rounded-lg border ${
                    v1.risk_tier === v2.risk_tier
                      ? 'bg-green-50 border-green-200'
                      : 'bg-yellow-50 border-yellow-200'
                  }`}
                >
                  <p className="text-xs font-medium text-gray-600">Risk-Tier Agreement</p>
                  <p className="text-lg font-bold text-gray-900 mt-1">
                    {v1.risk_tier === v2.risk_tier ? 'Agree' : 'Differ'}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    V1: {v1.risk_tier} · V2: {v2.risk_tier}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg border bg-blue-50 border-blue-200">
                  <p className="text-xs font-medium text-gray-600">Probability Difference</p>
                  <p className="text-lg font-bold font-mono text-gray-900 mt-1">
                    {(comparison.probability_difference * 100).toFixed(4)}%
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Higher score: {comparison.higher_risk_model.toUpperCase()}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg border bg-gray-50 border-gray-200">
                  <p className="text-xs font-medium text-gray-600">Threshold Difference</p>
                  <p className="text-lg font-bold font-mono text-gray-900 mt-1">
                    {(Math.abs(v2.threshold_used - v1.threshold_used) * 100).toFixed(0)} pts
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">V1: 0.15 vs V2: 0.50</p>
                </div>

                <div className="p-3.5 rounded-lg border bg-purple-50 border-purple-200">
                  <p className="text-xs font-medium text-gray-600 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" />
                    Latency Comparison
                  </p>
                  <p className="text-base font-bold text-gray-900 mt-1">
                    {renderLatencySummary()}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Total: {(comparison.total_latency_ms || 0).toFixed(2)} ms
                  </p>
                </div>
              </div>

              {/* Neutral Explanation */}
              <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 flex items-start gap-3">
                <TrendingUp className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-gray-700 leading-relaxed space-y-1">
                  <p className="font-semibold text-gray-900">Interpretation Note</p>
                  {comparison.models_agree ? (
                    <p>
                      Both models reach the same classification (
                      <strong>{v1.classification.toUpperCase()}</strong>) on this single transaction.
                      Because single transactions cannot establish overall model superiority, refer
                      to Phase 8.5 benchmark evaluations when deciding between fraud-capture (V1) and
                      false-alarm reduction (V2).
                    </p>
                  ) : (
                    <p>
                      V1 ({v1.classification}, prob {(v1.fraud_probability * 100).toFixed(2)}% at
                      threshold 15%) and V2 ({v2.classification}, prob{' '}
                      {(v2.fraud_probability * 100).toFixed(2)}% at threshold 50%) disagree on this
                      transaction. Disagreement typically reflects either differing decision thresholds
                      (0.15 vs. 0.50) or V2&apos;s engineered feature pipeline response. Manual review
                      is recommended for borderline cases rather than assuming one model is always
                      correct.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ModelComparison;
