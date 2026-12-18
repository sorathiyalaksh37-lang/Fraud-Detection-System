import apiClient from './api';

// Health checks
export const checkHealth = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};

export const checkReadiness = async () => {
  const response = await apiClient.get('/ready');
  return response.data;
};

// Models
export const getModels = async () => {
  const response = await apiClient.get('/api/v1/models');
  return response.data;
};

// Verified Historical Samples
export const getVerifiedSamples = async () => {
  const response = await apiClient.get('/api/v1/samples');
  return response.data;
};

// Predictions
export const predictSingle = async (transaction, modelVersion = 'v1') => {
  const response = await apiClient.post(
    `/api/v1/predict?model_version=${modelVersion}`,
    transaction
  );
  return response.data;
};

export const predictBatch = async (transactions, modelVersion = 'v1') => {
  const response = await apiClient.post('/api/v1/predict/batch', {
    transactions,
    model_version: modelVersion,
  });
  return response.data;
};

export const compareModels = async (transaction) => {
  const response = await apiClient.post('/api/v1/predict/compare', transaction);
  return response.data;
};

// History
export const getPredictionHistory = async (params = {}) => {
  const { page = 1, pageSize = 50, modelVersion, riskLevel, startDate, endDate } = params;
  
  const queryParams = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  
  if (modelVersion) queryParams.append('model_version', modelVersion);
  if (riskLevel) queryParams.append('risk_level', riskLevel);
  if (startDate) queryParams.append('start_date', startDate);
  if (endDate) queryParams.append('end_date', endDate);
  
  const response = await apiClient.get(`/api/v1/history?${queryParams.toString()}`);
  return response.data;
};

// Alias for consistency
export const getHistory = getPredictionHistory;

// Monitoring
export const getMonitoringSummary = async () => {
  const response = await apiClient.get('/api/v1/monitoring/summary');
  return response.data;
};

export const getDriftMetrics = async (windowHours = 24) => {
  const response = await apiClient.get(`/api/v1/monitoring/drift?window_hours=${windowHours}`);
  return response.data;
};
