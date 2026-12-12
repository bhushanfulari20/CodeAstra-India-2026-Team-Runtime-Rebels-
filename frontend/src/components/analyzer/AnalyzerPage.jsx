import { ArrowLeft, Info, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  API_CONFIG,
  analyzeProjectRequest,
  BriefApiError,
  DEFAULT_INDUSTRY,
  getSampleAnalysis,
  getSampleClientRequest,
  validateRequestText,
} from '../../services/briefApi';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { AnalyzerError } from './AnalyzerError';
import { AnalyzerLoading } from './AnalyzerLoading';
import { RequestInput } from './RequestInput';

export function AnalyzerPage({
  initialRequestText = '',
  industry = DEFAULT_INDUSTRY,
  onIndustryChange,
  onAnalysisSuccess,
  onBackHome,
}) {
  const [requestText, setRequestText] = useState(initialRequestText);
  const [uncontrolledIndustry, setUncontrolledIndustry] = useState(industry);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const selectedIndustry = onIndustryChange ? industry : uncontrolledIndustry;

  const textareaRef = useRef(null);
  const abortControllerRef = useRef(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleIndustryChange = (nextIndustry) => {
    if (isLoading) return;
    if (onIndustryChange) {
      onIndustryChange(nextIndustry);
    } else {
      setUncontrolledIndustry(nextIndustry);
    }
    if (error?.code === 'VALIDATION_ERROR') {
      setError(null);
    }
  };

  const handleTextChange = (nextText) => {
    setRequestText(nextText);
    if (error?.code === 'VALIDATION_ERROR') {
      setError(null);
    }
  };

  const handleClear = () => {
    if (isLoading) return;
    setRequestText('');
    setError(null);
    textareaRef.current?.focus();
  };

  const handleInsertExample = () => {
    if (isLoading) return;
    setRequestText(getSampleClientRequest(selectedIndustry));
    setError(null);
    textareaRef.current?.focus();
  };

  const handleLoadSampleBrief = () => {
    if (isLoading) return;
    const sampleResult = getSampleAnalysis(selectedIndustry);
    onAnalysisSuccess(sampleResult, sampleResult.originalRequest);
  };

  const runAnalysis = async () => {
    if (isSubmittingRef.current) return;

    const validation = validateRequestText(requestText);
    if (!validation.valid) {
      setError(
        new BriefApiError(validation.message, {
          code: 'VALIDATION_ERROR',
          status: 400,
        }),
      );
      textareaRef.current?.focus();
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    isSubmittingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const result = await analyzeProjectRequest(requestText, {
        industry: selectedIndustry,
        signal: controller.signal,
      });

      // Preserve the user's exact input string without silent mutation.
      onAnalysisSuccess(result, requestText);
    } catch (caughtError) {
      if (caughtError?.name === 'AbortError') {
        return;
      }

      if (caughtError instanceof BriefApiError) {
        setError(caughtError);
      } else {
        setError(
          new BriefApiError(
            'An unexpected error occurred while analyzing your request. Please try again.',
            { code: 'UNKNOWN_ERROR' },
          ),
        );
      }
    } finally {
      isSubmittingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBackHome}
          disabled={isLoading}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Landing Page
        </Button>

        <Badge tone="brand">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Step 1 of 2: Request Intake
        </Badge>
      </div>

      <div className="mb-6 space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Analyze Your Project Requirements
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Paste the client&apos;s original message, email, or discovery notes below.
          BriefReady will send it to the analysis service to separate confirmed needs
          from unclear assumptions and missing decisions.
        </p>
      </div>

      <Card className="space-y-5 p-5 sm:p-8">
        <RequestInput
          value={requestText}
          industry={selectedIndustry}
          onIndustryChange={handleIndustryChange}
          onChange={handleTextChange}
          onClear={handleClear}
          onInsertExample={handleInsertExample}
          onSubmit={runAnalysis}
          isLoading={isLoading}
          validationError={error?.code === 'VALIDATION_ERROR' ? error.message : null}
          textareaRef={textareaRef}
        />

        {isLoading && <AnalyzerLoading />}

        {!isLoading && error && (
          <AnalyzerError
            error={error}
            onRetry={runAnalysis}
            onLoadSample={handleLoadSampleBrief}
            isLoading={isLoading}
          />
        )}
      </Card>

      <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 sm:mt-0" aria-hidden="true" />
          <span>
            {API_CONFIG.useSampleFallback
              ? 'Sample fallback mode is enabled in your environment: if the backend is offline, demonstration data will be shown and clearly labeled.'
              : 'Connected to POST /api/analyze. Need to preview the UI before the backend server is running?'}
          </span>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleLoadSampleBrief}
          disabled={isLoading}
          className="shrink-0"
        >
          Load Sample Brief (Demo)
        </Button>
      </div>
    </section>
  );
}
