import { useState } from 'react';
import {
  HelpCircle,
  Shield,
  Layers,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Lock,
  Cpu,
} from 'lucide-react';
import Card from '../components/common/Card';

const AccordionItem = ({ title, icon: Icon, children, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-primary-600 flex-shrink-0" />
          <span className="font-semibold text-gray-900 text-sm sm:text-base">{title}</span>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        )}
      </button>
      {open && <div className="px-5 pb-5 pt-2 text-sm text-gray-700 border-t border-gray-100 leading-relaxed">{children}</div>}
    </div>
  );
};

export default function Help() {
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-start gap-3">
          <HelpCircle className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              FraudGuard User Guide & Documentation
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Plain-English explanations for how FraudGuard scores transactions, compares models,
              and handles anonymized features.
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <AccordionItem title="1. What Fraud Detection Does" icon={Shield} defaultOpen>
          <p>
            FraudGuard evaluates numeric patterns associated with credit card transactions to estimate
            whether a transaction resembles historical genuine purchases or historical fraud. Every
            transaction receives a probability score between 0% and 100%, a binary classification
            (<strong>Genuine</strong> or <strong>Fraud</strong>), and an application risk tier.
          </p>
        </AccordionItem>

        <AccordionItem title="2. How Model Prediction Works" icon={Cpu} defaultOpen>
          <p>
            Both registered models require the exact 30 input features of the Credit Card Fraud
            dataset: <code>Time</code>, <code>V1</code>–<code>V28</code>, and <code>Amount</code>.
            When you click Analyze or Compare, the FastAPI backend validates that all 30 values are
            present, numeric, and finite (non-NaN, non-Infinity) before running inference and
            logging the outcome to SQLite history.
          </p>
        </AccordionItem>

        <AccordionItem title="3. What V1 and V2 Represent" icon={Layers} defaultOpen>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-lg bg-orange-50 border border-orange-200">
              <p className="font-semibold text-gray-900">Version 1 — Tuned XGBoost</p>
              <ul className="mt-1.5 text-xs space-y-1 text-gray-700 list-disc list-inside">
                <li>Uses the 30 original features directly.</li>
                <li>Locked classification threshold: <strong>0.15 (15%)</strong>.</li>
                <li>Role: Fraud-capture-oriented reference baseline (higher recall).</li>
              </ul>
            </div>
            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200">
              <p className="font-semibold text-gray-900">Version 2 — Tuned LightGBM Pipeline</p>
              <ul className="mt-1.5 text-xs space-y-1 text-gray-700 list-disc list-inside">
                <li>Accepts the same 30 inputs and engineers 33 features inside its pipeline.</li>
                <li>Candidate classification threshold: <strong>0.50 (50%)</strong>.</li>
                <li>Role: High-precision candidate designed to reduce false alarms.</li>
              </ul>
            </div>
          </div>
        </AccordionItem>

        <AccordionItem title="4. What Fraud Probability & Risk Tiers Mean" icon={TrendingUp}>
          <ul className="space-y-2 text-sm">
            <li>
              <strong>Fraud Probability (0%–100%):</strong> Model-estimated likelihood that a
              transaction pattern matches fraud.
            </li>
            <li>
              <strong>Classification Threshold:</strong> The cutoff separating Genuine vs. Fraud
              (15% for V1, 50% for V2). Because V1 and V2 use different thresholds, they can
              occasionally assign different classifications to borderline transactions.
            </li>
            <li>
              <strong>Application Risk Tiers:</strong> Independent triage buckets applied uniformly across both models:
              <span className="block mt-1 text-xs text-gray-600">
                Low Risk: probability &lt; 15% · Medium Risk: 15% to &lt; 75% · High Risk: &gt;= 75%.
              </span>
            </li>
          </ul>
        </AccordionItem>

        <AccordionItem title="5. Why PCA Features (V1–V28) Are Anonymized" icon={Lock}>
          <p>
            Real banking attributes such as cardholder identity, merchant name, IP address, and
            billing location were anonymized via Principal Component Analysis (PCA) into 28 numeric
            components (<code>V1</code>–<code>V28</code>) in the public benchmark dataset. Those
            components <strong>cannot</strong> be reverse-engineered or calculated from simple
            fields like transaction amount or transaction type. Use <strong>Mode A (Verified
            Samples)</strong> to explore real historical examples or upload verified 30-column CSVs.
          </p>
        </AccordionItem>

        <AccordionItem title="6. Dataset Limitations & Prototype Notice" icon={AlertTriangle}>
          <p>
            FraudGuard models were evaluated on a historical anonymized European cardholder dataset
            from September 2013 with 95 fraud cases in the 56,746-row historical test partition.
            Real-world banking signals such as customer velocity, device fingerprinting, merchant
            reputation, and multi-month chronological drift validation are not present in this
            dataset. Consequently, this platform is strictly a prototype evaluation interface and
            is <strong>not</strong> cleared for autonomous live banking decisions.
          </p>
        </AccordionItem>
      </div>
    </div>
  );
}
