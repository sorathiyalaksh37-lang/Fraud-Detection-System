import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Wifi, WifiOff, AlertCircle, RefreshCw, Server, Database, Cpu, HelpCircle } from 'lucide-react';
import * as fraudApi from '../../services/fraudApi';

const Topbar = ({ onMenuClick, currentPage, subtitle }) => {
  const [healthData, setHealthData] = useState(null);
  const [readinessData, setReadinessData] = useState(null);
  const [modelsData, setModelsData] = useState(null);
  const [lastCheckTime, setLastCheckTime] = useState(null);
  const [checking, setChecking] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const checkBackendHealth = async () => {
    setChecking(true);
    try {
      const [health, readiness, models] = await Promise.all([
        fraudApi.checkHealth(),
        fraudApi.checkReadiness(),
        fraudApi.getModels()
      ]);
      
      setHealthData(health);
      setReadinessData(readiness);
      setModelsData(models);
      setLastCheckTime(new Date());
    } catch (error) {
      setHealthData(null);
      setReadinessData(null);
      setModelsData(null);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const getOverallStatus = () => {
    if (!healthData || !readinessData) return 'disconnected';
    
    const healthOk = healthData.status === 'healthy';
    const modelsReady = readinessData.models_loaded?.v1 === 'loaded' && 
                        readinessData.models_loaded?.v2 === 'loaded';
    const dbReady = readinessData.database_status === 'connected';
    
    if (healthOk && modelsReady && dbReady) return 'healthy';
    if (healthOk) return 'degraded';
    return 'unhealthy';
  };

  const status = getOverallStatus();

  const formatTime = (date) => {
    if (!date) return '';
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center min-w-0 pr-3">
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 flex-shrink-0"
              aria-label="Toggle menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="ml-3 lg:ml-0 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
                  {currentPage}
                </h2>
                <span className="hidden md:inline-block text-xs text-gray-400">·</span>
                <span className="hidden md:inline-block text-xs font-medium text-gray-500 truncate">
                  FraudGuard — Intelligent Financial Fraud Detection System
                </span>
              </div>
              {subtitle && (
                <p className="text-xs sm:text-sm text-gray-500 truncate mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 flex-shrink-0">
            <Link
              to="/help"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
              title="Open Help & Guide"
            >
              <HelpCircle className="w-4 h-4 text-primary-600" />
              <span>Help</span>
            </Link>
            {/* Status Indicator */}
            <div className="relative">
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center space-x-2 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Backend status"
              >
                {status === 'healthy' ? (
                  <>
                    <Wifi className="w-5 h-5 text-green-500" />
                    <span className="text-sm font-medium text-gray-700 hidden sm:inline">Healthy</span>
                  </>
                ) : status === 'degraded' ? (
                  <>
                    <AlertCircle className="w-5 h-5 text-yellow-500" />
                    <span className="text-sm font-medium text-gray-700 hidden sm:inline">Degraded</span>
                  </>
                ) : status === 'disconnected' ? (
                  <>
                    <WifiOff className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-medium text-gray-700 hidden sm:inline">Offline</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700 hidden sm:inline">Unknown</span>
                  </>
                )}
              </button>

              {/* Details Dropdown */}
              {showDetails && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 p-4 z-50">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-semibold text-gray-900">Backend Status</h3>
                    <button
                      onClick={() => setShowDetails(false)}
                      className="text-gray-400 hover:text-gray-600"
                      aria-label="Close"
                    >
                      ×
                    </button>
                  </div>

                  {healthData && readinessData ? (
                    <div className="space-y-3">
                      {/* Overall Status */}
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-2">
                          <Server className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-medium">API Server</span>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          healthData.status === 'healthy' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {healthData.status}
                        </span>
                      </div>

                      {/* Database Status */}
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-2">
                          <Database className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-medium">Database</span>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          readinessData.database_status === 'connected' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {readinessData.database_status}
                        </span>
                      </div>

                      {/* Model V1 Status */}
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-medium">Model V1</span>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          readinessData.models_loaded?.v1 === 'loaded' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {readinessData.models_loaded?.v1 || 'unknown'}
                        </span>
                      </div>

                      {/* Model V2 Status */}
                      <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-medium">Model V2</span>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          readinessData.models_loaded?.v2 === 'loaded' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {readinessData.models_loaded?.v2 || 'unknown'}
                        </span>
                      </div>

                      {/* Model Info */}
                      {modelsData && modelsData.models && (
                        <div className="pt-2 border-t border-gray-200">
                          <p className="text-xs text-gray-500 mb-2">Registered Models:</p>
                          {modelsData.models.map((model) => (
                            <div key={model.version} className="text-xs text-gray-600 mb-1">
                              <span className="font-medium">{model.version.toUpperCase()}:</span> {model.name}
                              <br />
                              <span className="text-gray-500">
                                Threshold: {(model.threshold * 100).toFixed(0)}% | 
                                PR-AUC: {model.test_pr_auc.toFixed(3)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Last Check */}
                      {lastCheckTime && (
                        <div className="pt-2 border-t border-gray-200 text-xs text-gray-500">
                          Last checked: {formatTime(lastCheckTime)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      <WifiOff className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">Backend unavailable</p>
                      <p className="text-xs mt-1">Check API server connection</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Refresh Button */}
            <button
              onClick={checkBackendHealth}
              disabled={checking}
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 transition-colors"
              aria-label="Refresh status"
            >
              <RefreshCw className={`w-5 h-5 text-gray-600 ${checking ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
