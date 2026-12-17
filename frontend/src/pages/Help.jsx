import React, { useState } from 'react';
import {
  HelpCircle,
  Shield,
  Layers,
  TrendingUp,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  FileText,
  Lock,
} from 'lucide-react';
import Card from '../components/common/Card';

const HelpSection = ({ title, icon: Icon, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center">
          <Icon className="w-5 h-5 text-primary-600 mr-3" />
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-gray-500" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-500" />
        )}
      </button>
      {isOpen && <div className="p-4 bg-white">{children}</div>}
    </div>
  );
};

const Help = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <HelpCircle className="w-8 h-8 text-primary-600 mr-3" />
            Help & Documentation
          </h1>
          <p className="mt-2 text-gray-600">
            Learn how to use FraudGuard to detect financial fraud effectively
          </p>
        </div>
      </div>

      {/* Quick Start Guide */}
      <Card>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <CheckCircle className="w-6 h-6 text-green-600 mr-2" />
            Quick Start Guide
          </h2>
          <div className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold mr-3">
                1
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Make a Single Prediction</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Navigate to <strong>Single Prediction</strong>, select a sample transaction or
                  enter custom features, then click "Analyze Transaction"
                </p>
              </div>
            </div>

            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold mr-3">
                2
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Compare Model Versions</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Use <strong>Model Comparison</strong> to analyze how V1 (XGBoost) and V2
                  (LightGBM) classify the same transaction with different thresholds
                </p>
              </div>
            </div>

            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold mr-3">
                3
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Process Batch Predictions</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Upload a CSV file with up to 1,000 transactions to{' '}
                  <strong>Batch Prediction</strong> for bulk fraud detection
                </p>
              </div>
            </div>

            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-bold mr-3">
                4
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Monitor Performance</h4>
                <p className="text-sm text-gray-600 mt-1">
                  Review <strong>Transaction History</strong>, <strong>Analytics</strong>, and{' '}
                  <strong>Monitoring</strong> to track system performance and detect drift
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Help Sections */}
      <div className="space-y-4">
        {/* Understanding Features */}
        <HelpSection
          title="Understanding Transaction Features (V1-V28)"
          icon={Layers}
          defaultOpen={true}
        >
          <div className="space-y-4">
            <p className="text-gray-700">
              The fraud detection models use <strong>30 numerical features</strong> to analyze
              transactions:
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">Feature Breakdown</h4>
              <ul className="space-y-2 text-sm text-blue-800">
                <li className="flex items-start">
                  <span className="font-mono font-semibold mr-2">Time:</span>
                  <span>
                    Seconds elapsed since the first transaction in the dataset (e.g., 0, 100, 500)
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="font-mono font-semibold mr-2">V1-V28:</span>
                  <span>
                    Principal Component Analysis (PCA) transformed features derived from the
                    original credit card transaction data
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="font-mono font-semibold mr-2">Amount:</span>
                  <span>Transaction amount in dollars (e.g., 149.62, 2.69, 378.66)</span>
                </li>
              </ul>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-900 mb-2 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                What is PCA?
              </h4>
              <p className="text-sm text-yellow-800 mb-2">
                <strong>Principal Component Analysis (PCA)</strong> is a dimensionality reduction
                technique used to protect sensitive cardholder information.
              </p>
              <p className="text-sm text-yellow-800">
                The original features (card number, merchant, location, etc.) were transformed into
                V1-V28 to anonymize the data while preserving statistical patterns that indicate
                fraud.
              </p>
            </div>

            <div className="border-l-4 border-orange-500 bg-orange-50 p-4">
              <p className="text-sm text-gray-700">
                <strong>Important:</strong> You cannot reverse-engineer V1-V28 back to the original
                features (card numbers, merchant names, etc.). Use the provided sample transactions
                or upload real PCA-transformed data.
              </p>
            </div>
          </div>
        </HelpSection>

        {/* Model Information */}
        <HelpSection title="Model Versions & Thresholds" icon={TrendingUp}>
          <div className="space-y-4">
            <p className="text-gray-700">
              FraudGuard uses two machine learning models trained on credit card fraud data:
            </p>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="border border-orange-200 bg-orange-50 rounded-lg p-4">
                <h4 className="font-bold text-orange-900 mb-2">Version 1 (V1) - XGBoost</h4>
                <ul className="space-y-1 text-sm text-gray-700">
                  <li>
                    <strong>Algorithm:</strong> XGBoost
                  </li>
                  <li>
                    <strong>Threshold:</strong> 0.15 (15%)
                  </li>
                  <li>
                    <strong>Behavior:</strong> More sensitive, catches more fraud but may have more
                    false positives
                  </li>
                  <li>
                    <strong>Use Case:</strong> High-security scenarios where missing fraud is costly
                  </li>
                </ul>
              </div>

              <div className="border border-blue-200 bg-blue-50 rounded-lg p-4">
                <h4 className="font-bold text-blue-900 mb-2">Version 2 (V2) - LightGBM</h4>
                <ul className="space-y-1 text-sm text-gray-700">
                  <li>
                    <strong>Algorithm:</strong> LightGBM
                  </li>
                  <li>
                    <strong>Threshold:</strong> 0.50 (50%)
                  </li>
                  <li>
                    <strong>Behavior:</strong> More conservative, fewer false positives but may miss
                    some fraud
                  </li>
                  <li>
                    <strong>Use Case:</strong> Customer-friendly scenarios where user experience
                    matters
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-2">Understanding Thresholds</h4>
              <p className="text-sm text-gray-700 mb-2">
                The model outputs a <strong>fraud probability</strong> between 0.0 (definitely
                genuine) and 1.0 (definitely fraud). The threshold determines classification:
              </p>
              <ul className="space-y-1 text-sm text-gray-700">
                <li>
                  • <strong>V1 Threshold (0.15):</strong> If probability ≥ 0.15 → Classify as Fraud
                </li>
                <li>
                  • <strong>V2 Threshold (0.50):</strong> If probability ≥ 0.50 → Classify as Fraud
                </li>
              </ul>
            </div>
          </div>
        </HelpSection>

        {/* Risk Tiers */}
        <HelpSection title="Risk Tier Classification" icon={Shield}>
          <div className="space-y-4">
            <p className="text-gray-700">
              Every transaction is assigned a risk tier based on the fraud probability:
            </p>

            <div className="space-y-3">
              <div className="flex items-start">
                <div className="w-20 flex-shrink-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                    LOW
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-700">
                    <strong>Probability &lt; 0.3:</strong> Very unlikely to be fraud. Transaction
                    appears normal and can be processed with minimal review.
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-20 flex-shrink-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                    MEDIUM
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-700">
                    <strong>0.3 ≤ Probability &lt; 0.7:</strong> Moderate fraud risk. Consider
                    additional verification, monitoring, or manual review.
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-20 flex-shrink-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                    HIGH
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-700">
                    <strong>Probability ≥ 0.7:</strong> High fraud risk. Transaction should be
                    blocked, flagged for investigation, or require strong authentication.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-l-4 border-blue-500 bg-blue-50 p-4">
              <p className="text-sm text-gray-700">
                <strong>Note:</strong> Risk tiers are independent of classification. A transaction
                may be classified as "Genuine" by V2 (probability 0.45) but still have a "Medium"
                risk tier.
              </p>
            </div>
          </div>
        </HelpSection>

        {/* Sample Transactions */}
        <HelpSection title="Using Sample Transactions" icon={FileText}>
          <div className="space-y-4">
            <p className="text-gray-700">
              FraudGuard provides 6 verified sample transactions for testing and demonstration:
            </p>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Sample
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Amount
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Expected Classification
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      V1 Probability
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      V2 Probability
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  <tr className="bg-green-50">
                    <td className="px-4 py-2 font-medium">Genuine Low Amount</td>
                    <td className="px-4 py-2">$1.00</td>
                    <td className="px-4 py-2 text-green-700 font-semibold">Genuine</td>
                    <td className="px-4 py-2">~0.02-0.08</td>
                    <td className="px-4 py-2">~0.02-0.08</td>
                  </tr>
                  <tr className="bg-green-50">
                    <td className="px-4 py-2 font-medium">Genuine Normal</td>
                    <td className="px-4 py-2">$149.62</td>
                    <td className="px-4 py-2 text-green-700 font-semibold">Genuine</td>
                    <td className="px-4 py-2">~0.05-0.12</td>
                    <td className="px-4 py-2">~0.05-0.12</td>
                  </tr>
                  <tr className="bg-yellow-50">
                    <td className="px-4 py-2 font-medium">Ambiguous Case</td>
                    <td className="px-4 py-2">$300.00</td>
                    <td className="px-4 py-2 text-yellow-700 font-semibold">V1: Fraud, V2: May Vary</td>
                    <td className="px-4 py-2">~0.15-0.30</td>
                    <td className="px-4 py-2">~0.30-0.45</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="px-4 py-2 font-medium">Likely Fraud</td>
                    <td className="px-4 py-2">$500.00</td>
                    <td className="px-4 py-2 text-red-700 font-semibold">Fraud</td>
                    <td className="px-4 py-2">~0.60-0.80</td>
                    <td className="px-4 py-2">~0.60-0.80</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="px-4 py-2 font-medium">High Confidence Fraud</td>
                    <td className="px-4 py-2">$1,000.00</td>
                    <td className="px-4 py-2 text-red-700 font-semibold">Fraud</td>
                    <td className="px-4 py-2">~0.85-0.95</td>
                    <td className="px-4 py-2">~0.85-0.95</td>
                  </tr>
                  <tr className="bg-green-50">
                    <td className="px-4 py-2 font-medium">Small Purchase</td>
                    <td className="px-4 py-2">$2.69</td>
                    <td className="px-4 py-2 text-green-700 font-semibold">Genuine</td>
                    <td className="px-4 py-2">~0.03-0.09</td>
                    <td className="px-4 py-2">~0.03-0.09</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                <strong>Tip:</strong> Use these samples to understand how different transaction
                patterns are classified and how V1 and V2 behave differently.
              </p>
            </div>
          </div>
        </HelpSection>

        {/* CSV Format */}
        <HelpSection title="CSV File Format for Batch Predictions" icon={FileText}>
          <div className="space-y-4">
            <p className="text-gray-700">
              To upload batch predictions, your CSV file must follow this exact format:
            </p>

            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-xs overflow-x-auto">
              <pre>
                {`Time,V1,V2,V3,V4,V5,V6,V7,V8,V9,V10,V11,V12,V13,V14,V15,V16,V17,V18,V19,V20,V21,V22,V23,V24,V25,V26,V27,V28,Amount
0.0,-1.36,-0.07,2.54,1.38,-0.34,0.46,0.24,0.10,0.36,0.09,-0.55,-0.62,-0.99,-0.31,1.47,-0.47,0.21,0.03,0.40,0.25,-0.02,0.28,-0.11,0.07,0.13,-0.19,0.13,-0.02,149.62
100.0,1.19,0.27,0.17,0.45,-0.08,-0.08,0.08,0.09,0.36,-0.17,1.00,0.24,-0.17,0.63,0.21,-0.21,-0.26,0.14,0.50,0.22,-0.04,0.50,-0.14,-0.03,0.80,0.41,-0.03,0.03,2.69`}
              </pre>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-gray-900">Requirements:</h4>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                <li>First row must be the header with all 30 column names</li>
                <li>All 30 features must be present (Time, V1-V28, Amount)</li>
                <li>All values must be numeric</li>
                <li>No missing values allowed</li>
                <li>Time and Amount must be ≥ 0</li>
                <li>V1-V28 can be any finite numeric value (positive or negative)</li>
                <li>Maximum 1,000 transactions per file</li>
              </ul>
            </div>

            <div className="flex items-start bg-green-50 border border-green-200 rounded-lg p-4">
              <CheckCircle className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-green-800">
                  <strong>Download Template:</strong> Use the "Download Template" button on the
                  Batch Prediction page to get a CSV file with the correct format and a sample row.
                </p>
              </div>
            </div>
          </div>
        </HelpSection>

        {/* Data Security */}
        <HelpSection title="Data Security & Privacy" icon={Lock}>
          <div className="space-y-4">
            <p className="text-gray-700">
              FraudGuard is designed with security and privacy in mind:
            </p>

            <div className="space-y-3">
              <div className="flex items-start">
                <CheckCircle className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-gray-900">PCA-Transformed Features</h4>
                  <p className="text-sm text-gray-600">
                    V1-V28 are anonymized using PCA, protecting sensitive cardholder information
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <CheckCircle className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-gray-900">No Sensitive Data Storage</h4>
                  <p className="text-sm text-gray-600">
                    Transaction data is processed in memory and not stored permanently
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <CheckCircle className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-gray-900">API-Based Architecture</h4>
                  <p className="text-sm text-gray-600">
                    Predictions are made via secure RESTful API endpoints
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <CheckCircle className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-gray-900">Audit Trail</h4>
                  <p className="text-sm text-gray-600">
                    All predictions are logged with timestamps and request IDs for compliance
                  </p>
                </div>
              </div>
            </div>

            <div className="border-l-4 border-orange-500 bg-orange-50 p-4">
              <p className="text-sm text-gray-700">
                <strong>Note:</strong> This is a demonstration system. For production use, implement
                additional security measures such as authentication, encryption, and secure data
                storage.
              </p>
            </div>
          </div>
        </HelpSection>

        {/* API Information */}
        <HelpSection title="API Integration" icon={Info}>
          <div className="space-y-4">
            <p className="text-gray-700">
              FraudGuard exposes a RESTful API for programmatic access:
            </p>

            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-xs space-y-2">
              <div>
                <span className="text-green-400">POST</span>{' '}
                <span className="text-blue-400">/api/v1/predict</span> - Single prediction
              </div>
              <div>
                <span className="text-green-400">POST</span>{' '}
                <span className="text-blue-400">/api/v1/predict/batch</span> - Batch predictions
              </div>
              <div>
                <span className="text-green-400">POST</span>{' '}
                <span className="text-blue-400">/api/v1/predict/compare</span> - Compare models
              </div>
              <div>
                <span className="text-yellow-400">GET</span>{' '}
                <span className="text-blue-400">/api/v1/models</span> - List available models
              </div>
              <div>
                <span className="text-yellow-400">GET</span>{' '}
                <span className="text-blue-400">/api/v1/history</span> - Prediction history
              </div>
              <div>
                <span className="text-yellow-400">GET</span>{' '}
                <span className="text-blue-400">/api/v1/monitoring/summary</span> - System metrics
              </div>
            </div>

            <div className="flex items-start bg-blue-50 border border-blue-200 rounded-lg p-4">
              <Info className="w-5 h-5 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-blue-800">
                  <strong>API Documentation:</strong> Visit{' '}
                  <code className="bg-blue-100 px-1 py-0.5 rounded text-blue-900">
                    http://localhost:8000/docs
                  </code>{' '}
                  for interactive API documentation (Swagger UI)
                </p>
              </div>
            </div>
          </div>
        </HelpSection>
      </div>

      {/* Footer */}
      <Card>
        <div className="p-6 bg-gray-50 text-center">
          <Shield className="w-12 h-12 text-primary-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-900">FraudGuard</h3>
          <p className="text-sm text-gray-600 mt-1">
            Intelligent Financial Fraud Detection System
          </p>
          <p className="text-xs text-gray-500 mt-3">
            Version 1.0.0 | Phase 9.5 Frontend Redesign
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Help;
