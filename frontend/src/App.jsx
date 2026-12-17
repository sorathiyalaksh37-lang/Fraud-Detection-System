import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Overview from './pages/Overview';
import Analytics from './pages/Analytics';
import SinglePrediction from './pages/SinglePrediction';
import BatchPrediction from './pages/BatchPrediction';
import ModelComparison from './pages/ModelComparison';
import TransactionHistory from './pages/TransactionHistory';
import Monitoring from './pages/Monitoring';
import Help from './pages/Help';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/predict" element={<SinglePrediction />} />
          <Route path="/batch" element={<BatchPrediction />} />
          <Route path="/compare" element={<ModelComparison />} />
          <Route path="/history" element={<TransactionHistory />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/help" element={<Help />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
