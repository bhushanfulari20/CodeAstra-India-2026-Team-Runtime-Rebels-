import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from '../ui/Button';

function getErrorHeading(code, status) {
  if (code === 'VALIDATION_ERROR') return 'Check your project request';
  if (code === 'NETWORK_ERROR') return 'Unable to connect to the analysis server';
  if (code === 'INVALID_RESPONSE') return 'Unexpected server response';
  if (status && status >= 500) return 'Server error during analysis';
  return 'Analysis could not be completed';
}

export function AnalyzerError({ error, onRetry, onLoadSample, isLoading }) {
  if (!error) return null;

  const isValidation = error.code === 'VALIDATION_ERROR';
  const isNetwork = error.code === 'NETWORK_ERROR';
  const canRetry = !isValidation && typeof onRetry === 'function';
  const Icon = isNetwork ? WifiOff : AlertCircle;

  return (
    <div
      role="alert"
      className={`rounded-xl border px-4 py-4 ${
        isValidation
          ? 'border-unclear-200 bg-unclear-50/80 text-slate-900'
          : 'border-missing-200 bg-missing-50/80 text-slate-900'
      }`}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={`mt-0.5 h-5 w-5 shrink-0 ${
            isValidation ? 'text-unclear-700' : 'text-missing-700'
          }`}
          aria-hidden="true"
        />

        <div className="flex-1 space-y-1">
          <h2 className="text-sm font-semibold text-slate-900">
            {getErrorHeading(error.code, error.status)}
          </h2>
          <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
            {error.message}
          </p>

          {(canRetry || (isNetwork && typeof onLoadSample === 'function')) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2.5">
              {canRetry && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onRetry}
                  disabled={isLoading}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Analysis
                </Button>
              )}

              {isNetwork && typeof onLoadSample === 'function' && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onLoadSample}
                  disabled={isLoading}
                >
                  Preview Sample Demo Data
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
