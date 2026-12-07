import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Layers,
  Quote,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function ResultsPlaceholder({
  analysisResult,
  originalRequest,
  onAnalyzeAnother,
  onBackHome,
}) {
  if (!analysisResult) return null;

  const isSample = Boolean(analysisResult.isSampleData);
  const confirmedCount = analysisResult.confirmedRequirements?.length ?? 0;
  const unclearCount = analysisResult.unclearRequirements?.length ?? 0;
  const missingCount = analysisResult.missingDecisions?.length ?? 0;
  const deliverablesCount = analysisResult.deliverables?.length ?? 0;
  const questionsCount = analysisResult.clientQuestions?.length ?? 0;

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onAnalyzeAnother}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Analyzer
        </Button>

        <Badge tone={isSample ? 'unclear' : 'confirmed'}>
          {isSample ? 'Sample Demonstration Data' : 'Analysis Received'}
        </Badge>
      </div>

      {isSample && (
        <div
          role="note"
          className="mb-6 flex items-start gap-3 rounded-xl border border-unclear-200 bg-unclear-50 px-4 py-3.5 text-slate-900"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-unclear-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5 text-xs sm:text-sm">
            <p className="font-semibold text-slate-900">
              Demonstration Mode — Not Live AI Analysis
            </p>
            <p className="text-slate-700">
              {analysisResult.sampleNotice ||
                'These results come from sampleAnalysis.js for frontend testing while the backend POST /api/analyze endpoint is being connected.'}
            </p>
          </div>
        </div>
      )}

      <Card className="space-y-6 p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-confirmed-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Analysis Ready for Dashboard View
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {analysisResult.projectBrief?.title || 'Project Analysis Summary'}
            </h1>
            <p className="text-xs text-slate-500">
              Analysis ID:{' '}
              <span className="font-mono text-slate-700">
                {analysisResult.analysisId}
              </span>
            </p>
          </div>

          <Button variant="secondary" size="sm" onClick={onBackHome}>
            Home
          </Button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Quote className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            Preserved Original Client Request
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {originalRequest || analysisResult.originalRequest}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-confirmed-200 bg-confirmed-50/60 p-4">
            <p className="text-xs font-medium text-confirmed-700">
              Confirmed Requirements
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{confirmedCount}</p>
          </div>
          <div className="rounded-xl border border-unclear-200 bg-unclear-50/60 p-4">
            <p className="text-xs font-medium text-unclear-700">
              Unclear Requirements
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{unclearCount}</p>
          </div>
          <div className="rounded-xl border border-missing-200 bg-missing-50/60 p-4">
            <p className="text-xs font-medium text-missing-700">Missing Decisions</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{missingCount}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
            <div className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              <p className="font-semibold text-slate-900">
                Ready for Step 4 &amp; Step 5 Dashboard Integration
              </p>
              <p>
                Structured brief, {deliverablesCount} deliverables, and {questionsCount}{' '}
                client questions are stored in React state. The full interactive
                dashboard will be rendered here in the next step.
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={onAnalyzeAnother}
            className="shrink-0"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Analyze Another Request
          </Button>
        </div>
      </Card>
    </section>
  );
}
