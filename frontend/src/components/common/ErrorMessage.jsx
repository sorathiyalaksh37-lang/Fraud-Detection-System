import { AlertCircle } from 'lucide-react';

const ErrorMessage = ({ error, message, onRetry }) => {
  const errorMessage =
    error?.response?.data?.detail ||
    error?.message ||
    message ||
    (typeof error === 'string' ? error : null) ||
    'An unexpected error occurred';

  return (
    <div className="flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="bg-red-50 border border-red-200 rounded-lg p-5 max-w-lg w-full">
        <div className="flex items-start">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-red-900 mb-1">Request Error</h3>
            <p className="text-sm text-red-700 break-words">{String(errorMessage)}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="mt-3 px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-md hover:bg-red-700 transition-colors"
              >
                Try again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ErrorMessage;
