import React from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const pageMeta = {
  '/': {
    title: 'Overview',
    subtitle: 'Analyze transactions, identify potential fraud and compare machine learning model predictions.',
  },
  '/predict': {
    title: 'Single Transaction Prediction',
    subtitle: 'Score an individual transaction using a verified historical sample or custom 30-feature input.',
  },
  '/batch': {
    title: 'Bulk Transaction Analysis',
    subtitle: 'Upload a CSV containing multiple transactions and analyze them using your selected fraud detection model.',
  },
  '/compare': {
    title: 'Compare Fraud Detection Models',
    subtitle: 'Evaluate the same valid transaction using both registered ML models.',
  },
  '/history': {
    title: 'Transaction History',
    subtitle: 'Search, filter, inspect and export past predictions logged by FraudGuard.',
  },
  '/analytics': {
    title: 'Fraud Analytics',
    subtitle: 'Visualize classification outcomes, risk distributions, model usage and recent prediction activity.',
  },
  '/monitoring': {
    title: 'System Monitoring',
    subtitle: 'Inspect backend health, model readiness, latency metrics and drift measurement availability.',
  },
  '/help': {
    title: 'Help & Guide',
    subtitle: 'Understand fraud probabilities, thresholds, risk tiers, anonymized PCA features and dataset limits.',
  },
};

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const location = useLocation();
  const meta = pageMeta[location.pathname] || {
    title: 'FraudGuard',
    subtitle: 'Intelligent Financial Fraud Detection System',
  };

  return (
    <div className="flex min-h-screen bg-gray-50 overflow-x-hidden">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          onMenuClick={() => setSidebarOpen(true)}
          currentPage={meta.title}
          subtitle={meta.subtitle}
        />

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
