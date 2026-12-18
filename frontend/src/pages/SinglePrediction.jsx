import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  FileSearch,
  HelpCircle,
  Lightbulb,
  ChevronDown,
  AlertTriangle,
  Upload,
  Info,
  Clock,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Tooltip from '../components/common/Tooltip';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { predictSingle, getVerifiedSamples } from '../services/fraudApi';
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

const SinglePrediction = () => {
  const [mode, setMode] = useState('sample'); // 'sample' | 'advanced'
  const [samplesState, setSamplesState] = useState({
    loading: true,
    available: false,
    samples: [],
    message: '',
    error: null,
  });
  const [selectedSampleId, setSelectedSampleId] = useState('');
  const [formData, setFormData] = useState(createEmptyForm);
  const [modelVersion, setModelVersion] = useState('v1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [csvImportMsg, setCsvImportMsg] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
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
          error: null,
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
          message: 'Verified sample dataset could not be retrieved from the backend.',
          error: err.message,
        });
      }
    };
    loadSamples();
    return () => {
      active = false;
    };
  }, []);

  const selectedSample = samplesState.samples.find((s) => s.id === selectedSampleId) || null;

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError(null);
    setResult(null);
    setCsvImportMsg(null);
  };

  const handleSampleSelect = (sampleId) => {
    setSelectedSampleId(sampleId);
    setError(null);
    setResult(null);
  };

  const handleInputChange = (feature, value) => {
    setFormData((prev) => ({ ...prev, [feature]: value }));
    if (validationErrors[feature]) {
      setValidationErrors((prev) => {
        const updated = { ...prev };
        delete updated[feature];
        return updated;
      });
    }
  };

  const handleCsvRowImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setCsvImportMsg(null);
    try {
      const text = await file.text();
      const rows = parseTransactionsCSV(text, { maxRows: 1000 });
      const firstRow = rows[0];
      const stringified = {};
      REQUIRED_FEATURES.forEach((f) => {
        stringified[f] = String(firstRow[f]);
      });
      setFormData(stringified);
      setValidationErrors({});
      setResult(null);
      setCsvImportMsg(
        `Loaded row 1 of ${rows.length} from "${file.name}" into all 30 model inputs.`
      );
    } catch (err) {
      setError(`CSV import error: ${err.message}`);
    }
  };

  const loadSampleIntoAdvanced = () => {
    if (!selectedSample) return;
    const populated = {};
    REQUIRED_FEATURES.forEach((f) => {
      populated[f] = String(selectedSample.features[f]);
    });
    setFormData(populated);
    setValidationErrors({});
    setError(null);
    setCsvImportMsg(`Pre-filled values from verified sample ${selectedSample.id}.`);
  };

  const validateAdvancedForm = () => {
    const errors = {};
    REQUIRED_FEATURES.forEach((feature) => {
      const raw = String(formData[feature] ?? '').trim();
      if (raw === '') {
        errors[feature] = 'Required';
        return;
      }
      const lower = raw.toLowerCase();
      if (['nan', 'inf', '-inf', 'infinity', '-infinity'].includes(lower)) {
        errors[feature] = 'Must be finite (no NaN or Infinity)';
        return;
      }
      const numVal = Number(raw);
      if (Number.isNaN(numVal) || !Number.isFinite(numVal)) {
        errors[feature] = 'Must be a finite number';
        return;
      }
      if ((feature === 'Time' || feature === 'Amount') && numVal < 0) {
        errors[feature] = `${feature} must be >= 0`;
      }
    });
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    let payload = null;
    if (mode === 'sample') {
      if (!samplesState.available || !selectedSample) {
        setError('No verified historical sample is available. Switch to Advanced Model Testing.');
        return;
      }
      payload = selectedSample.features;
    } else {
      if (!validateAdvancedForm()) {
        setError('Please fix the highlighted validation errors before submitting.');
        return;
      }
      payload = {};
      REQUIRED_FEATURES.forEach((f) => {
        payload[f] = Number(formData[f]);
      });
    }

    setLoading(true);
    try {
      const response = await predictSingle(payload, modelVersion);
      setResult(response);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Prediction request failed.');
    } finally {
      setLoading(false);
    }
  };

  const probabilityExplanation = (res) => {
    const pct = (res.fraud_probability * 100).toFixed(2);
    const threshPct = (res.threshold_used * 100).toFixed(0);
    if (res.classification === 'fraud') {
      return `The model estimates a ${pct}% probability that this pattern matches historical fraud, which meets or exceeds the ${res.model_version.toUpperCase()} threshold (${threshPct}%), triggering a Fraud alert.`;
    }
    return `The model estimates a ${pct}% probability of fraud, which is below the ${res.model_version.toUpperCase()} threshold (${threshPct}%), classifying the transaction as Genuine.`;
  };

  return (
    <div className="space-y-6">
      {/* Collapsible User Guide */}
      <Card className="bg-blue-50/70 border-blue-200">
        <button
          type="button"
          onClick={() => setShowHelp(!showHelp)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                Why does this model require V1–V28 instead of merchant or cardholder name?
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {showHelp ? 'Hide explanation' : 'Click to read how features, thresholds and risk tiers work'}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-gray-500 transition-transform flex-shrink-0 ${
              showHelp ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showHelp && (
          <div className="mt-4 pt-4 border-t border-blue-200 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700">
            <div>
              <p className="font-semibold text-gray-900">Anonymized PCA Features (V1–V28)</p>
              <p className="mt-1 text-xs leading-relaxed">
                For privacy protection, the Credit Card Fraud dataset transformed original banking
                attributes into 28 numeric Principal Components (V1–V28). These cannot be generated
                or guessed from merchant category or transaction type alone, so FraudGuard never
                fabricates them.
              </p>
            </div>
            <div>
              <p className="font-semibold text-gray-900">Probability vs. Threshold vs. Risk Tier</p>
              <p className="mt-1 text-xs leading-relaxed">
                The model outputs a continuous probability (0–100%). Binary classification compares
                that score against the model threshold (0.15 for V1 XGBoost; 0.50 for V2 LightGBM).
                Risk tiers (Low &lt;15%, Medium 15–75%, High &gt;=75%) provide an application-level
                triage summary independent of model thresholds.
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => handleModeChange('sample')}
          className={`p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3 ${
            mode === 'sample'
              ? 'border-primary-600 bg-primary-50/70 shadow-sm'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div
            className={`p-2.5 rounded-lg flex-shrink-0 ${
              mode === 'sample' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Mode A: Try a Sample Transaction</p>
            <p className="text-xs text-gray-600 mt-1">
              Select a verified anonymized transaction from the saved test dataset — no manual PCA
              entry needed.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('advanced')}
          className={`p-4 rounded-xl border-2 text-left transition-all flex items-start gap-3 ${
            mode === 'advanced'
              ? 'border-primary-600 bg-primary-50/70 shadow-sm'
              : 'border-gray-200 bg-white hover:border-gray-300'
          }`}
        >
          <div
            className={`p-2.5 rounded-lg flex-shrink-0 ${
              mode === 'advanced' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            <FileSearch className="w-5 h-5" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Mode B: Advanced Model Testing</p>
            <p className="text-xs text-gray-600 mt-1">
              Inspect or enter all 30 original features (Time, V1–V28, Amount) or import a valid
              CSV row.
            </p>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Input Form Column */}
        <div className="lg:col-span-2">
          <Card
            title={mode === 'sample' ? 'Verified Historical Sample' : '30-Feature Model Input'}
            subtitle={
              mode === 'sample'
                ? 'Choose a historical anonymized transaction and select a model version'
                : 'Exact model schema: Time, V1–V28 (PCA components), and Amount'
            }
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Model Selector */}
              <div>
                <label className="label flex items-center">
                  Model Version
                  <Tooltip text="V1 (XGBoost, threshold 0.15) prioritizes catching fraud; V2 (LightGBM, threshold 0.50) prioritizes fewer false alarms." />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'v1',
                      title: 'Version 1 — XGBoost',
                      detail: 'Threshold 0.15 · 30 original features',
                    },
                    {
                      id: 'v2',
                      title: 'Version 2 — LightGBM',
                      detail: 'Threshold 0.50 · 33 engineered features (via pipeline)',
                    },
                  ].map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setModelVersion(m.id)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        modelVersion === m.id
                          ? 'border-primary-600 bg-primary-50/60 ring-1 ring-primary-500'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <p className="text-sm font-semibold text-gray-900">{m.title}</p>
                      <p className="text-xs text-gray-600 mt-0.5">{m.detail}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* MODE A: Verified Historical Sample */}
              {mode === 'sample' && (
                <div className="space-y-4">
                  {samplesState.loading ? (
                    <LoadingSpinner text="Loading verified historical samples..." />
                  ) : !samplesState.available ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-amber-900 space-y-1.5">
                        <p className="font-semibold">Sample Dataset Not Configured</p>
                        <p className="text-xs leading-relaxed">
                          {samplesState.message ||
                            'No verified historical test dataset is available on this server. FraudGuard does not fabricate fake sample transactions.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleModeChange('advanced')}
                          className="mt-1 inline-flex items-center px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
                        >
                          Switch to Advanced Model Testing
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label htmlFor="sample-select" className="label">
                          Select Verified Historical Transaction
                        </label>
                        <select
                          id="sample-select"
                          value={selectedSampleId}
                          onChange={(e) => handleSampleSelect(e.target.value)}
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
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-mono font-semibold text-primary-700 bg-primary-50 px-2 py-0.5 rounded">
                                {selectedSample.id}
                              </span>
                              <h4 className="text-sm font-semibold text-gray-900 mt-1">
                                {selectedSample.title}
                              </h4>
                            </div>
                            <Badge variant="info" size="sm">
                              Historical Anonymized Record
                            </Badge>
                          </div>

                          <p className="text-xs text-gray-600">{selectedSample.summary}</p>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-200 text-xs">
                            <div>
                              <span className="text-gray-500 block">Sample Row ID</span>
                              <span className="font-mono font-semibold text-gray-900">
                                Row #{selectedSample.row_index}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 block">Transaction Amount</span>
                              <span className="font-semibold text-gray-900">
                                €{selectedSample.amount_eur.toFixed(2)}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 block">Time (Elapsed)</span>
                              <span className="font-semibold text-gray-900">
                                {selectedSample.time_seconds.toLocaleString()} s
                              </span>
                            </div>
                          </div>

                          <div className="flex items-start gap-2 pt-2 border-t border-gray-200 text-xs text-gray-500">
                            <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                            <span>
                              This sample is loaded directly from{' '}
                              <code className="font-mono text-gray-700">
                                {selectedSample.dataset_source}
                              </code>
                              . All 28 anonymized PCA components (V1–V28) are included automatically.
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* MODE B: Advanced Model Testing */}
              {mode === 'advanced' && (
                <div className="space-y-5">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="text-xs text-blue-900">
                      <strong>30-Feature Contract:</strong> Enter numeric finite values manually or
                      import row 1 from a valid 30-column CSV file.
                    </div>
                    <div className="flex flex-wrap gap-2 flex-shrink-0">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-300 rounded-md text-xs font-semibold text-blue-700 hover:bg-blue-100">
                        <Upload className="w-3.5 h-3.5" />
                        Import CSV Row
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleCsvRowImport}
                          className="sr-only"
                        />
                      </label>
                      {samplesState.available && selectedSample && (
                        <button
                          type="button"
                          onClick={loadSampleIntoAdvanced}
                          className="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-xs font-medium text-gray-700 hover:bg-gray-100"
                        >
                          Fill from Sample
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(createEmptyForm());
                          setValidationErrors({});
                          setCsvImportMsg(null);
                        }}
                        className="px-3 py-1.5 bg-white border border-gray-300 rounded-md text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {csvImportMsg && (
                    <div className="bg-green-50 border border-green-200 text-green-800 text-xs px-3 py-2 rounded-lg">
                      {csvImportMsg}
                    </div>
                  )}

                  {/* Group 1: Transaction Context */}
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">
                      1. Transaction Context (Non-Anonymized)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {['Time', 'Amount'].map((field) => (
                        <div key={field}>
                          <label htmlFor={`adv-${field}`} className="label flex items-center">
                            {field === 'Time' ? 'Time (seconds elapsed)' : 'Amount (EUR)'}
                            <Tooltip text={getFeatureDescription(field)} />
                          </label>
                          <input
                            id={`adv-${field}`}
                            type="number"
                            step="any"
                            min="0"
                            value={formData[field]}
                            onChange={(e) => handleInputChange(field, e.target.value)}
                            className={`input ${
                              validationErrors[field] ? 'border-red-500 ring-1 ring-red-500' : ''
                            }`}
                            disabled={loading}
                          />
                          {validationErrors[field] && (
                            <p className="mt-1 text-xs text-red-600">{validationErrors[field]}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Group 2: Anonymized PCA Components */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h4 className="text-sm font-semibold text-gray-900 flex items-center">
                        2. Anonymized PCA Components (V1–V28)
                        <Tooltip text="V1-V28 are Principal Component Analysis transformations from original card data. Values must be finite numeric values." />
                      </h4>
                      <span className="text-xs text-gray-500">All 28 components required</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                      {PCA_FEATURES.map((feature) => (
                        <div key={feature}>
                          <label
                            htmlFor={`adv-${feature}`}
                            className="block text-xs font-medium text-gray-700 mb-1"
                            title={getFeatureDescription(feature)}
                          >
                            {feature}
                          </label>
                          <input
                            id={`adv-${feature}`}
                            type="number"
                            step="any"
                            value={formData[feature]}
                            onChange={(e) => handleInputChange(feature, e.target.value)}
                            className={`w-full px-2 py-1.5 text-xs border rounded-md focus:ring-2 focus:ring-primary-500 ${
                              validationErrors[feature]
                                ? 'border-red-500 ring-1 ring-red-500'
                                : 'border-gray-300'
                            }`}
                            disabled={loading}
                          />
                          {validationErrors[feature] && (
                            <p className="mt-0.5 text-[11px] text-red-600">
                              {validationErrors[feature]}
                            </p>
                          )}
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
                  disabled={loading || (mode === 'sample' && !samplesState.available)}
                  className="btn btn-primary px-6 py-2.5 font-semibold"
                >
                  {loading ? 'Analyzing...' : 'Analyze Transaction'}
                </button>
              </div>
            </form>
          </Card>
        </div>

        {/* Result Column */}
        <div className="space-y-5">
          {loading && (
            <Card>
              <LoadingSpinner text="Running model inference..." />
            </Card>
          )}

          {result && !loading && (
            <Card title="Analysis Result">
              <div className="space-y-5">
                {/* Classification Banner */}
                <div
                  className={`text-center p-5 rounded-xl border ${
                    result.classification === 'fraud'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-green-50 border-green-200'
                  }`}
                >
                  {result.classification === 'fraud' ? (
                    <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-2" />
                  ) : (
                    <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-2" />
                  )}
                  <p className="text-xs font-medium uppercase tracking-wider text-gray-600">
                    Classification
                  </p>
                  <p
                    className={`text-2xl font-bold mt-0.5 ${
                      result.classification === 'fraud' ? 'text-red-700' : 'text-green-700'
                    }`}
                  >
                    {result.classification.toUpperCase()}
                  </p>
                </div>

                {/* Probability Score */}
                <div>
                  <div className="flex justify-between items-baseline mb-1.5">
                    <span className="text-sm font-medium text-gray-700">Fraud Probability</span>
                    <span className="text-2xl font-bold text-gray-900 font-mono">
                      {(result.fraud_probability * 100).toFixed(4)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        result.fraud_probability >= 0.75
                          ? 'bg-red-500'
                          : result.fraud_probability >= 0.15
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                      }`}
                      style={{
                        width: `${Math.max(Math.min(result.fraud_probability * 100, 100), 1)}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                    {probabilityExplanation(result)}
                  </p>
                </div>

                {/* Metadata Grid */}
                <div className="pt-4 border-t border-gray-200 space-y-2.5 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Application Risk Tier</span>
                    <Badge variant={result.risk_tier} size="md">
                      {result.risk_tier.toUpperCase()} RISK
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Selected Model</span>
                    <span className="font-semibold text-gray-900 text-right">
                      {result.model_version.toUpperCase()} ({result.model_version === 'v1' ? 'XGBoost' : 'LightGBM'})
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Model Threshold</span>
                    <span className="font-mono font-semibold text-gray-900">
                      {result.threshold_used.toFixed(2)} ({(result.threshold_used * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Latency</span>
                    <span className="font-mono font-medium text-gray-900">
                      {typeof result.latency_ms === 'number'
                        ? `${result.latency_ms.toFixed(2)} ms`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Timestamp</span>
                    <span className="text-xs text-gray-700 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {new Date(result.prediction_timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {!loading && !result && (
            <Card>
              <div className="text-center py-8 text-gray-500">
                <FileSearch className="w-10 h-10 mx-auto mb-2.5 text-gray-300" />
                <p className="text-sm font-medium text-gray-700">Ready for Analysis</p>
                <p className="text-xs text-gray-500 mt-1">
                  Select a verified sample or enter 30 features and click Analyze Transaction.
                </p>
              </div>
            </Card>
          )}

          {/* Distinction Reference */}
          <Card title="Understanding the Output" subtitle="Three distinct concepts">
            <div className="space-y-3 text-xs text-gray-600 leading-relaxed">
              <div>
                <p className="font-semibold text-gray-900">1. Fraud Probability (0%–100%)</p>
                <p>Continuous confidence score estimated by the ML model for this feature pattern.</p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">2. Classification Threshold</p>
                <p>
                  Binary cutoff: V1 triggers Fraud at <strong>&gt;= 15% (0.15)</strong>; V2 triggers
                  Fraud at <strong>&gt;= 50% (0.50)</strong>.
                </p>
              </div>
              <div>
                <p className="font-semibold text-gray-900">3. Application Risk Tier</p>
                <p>
                  Independent severity bands: <strong>Low</strong> (&lt;15%),{' '}
                  <strong>Medium</strong> (15%–75%), <strong>High</strong> (&gt;=75%).
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SinglePrediction;
