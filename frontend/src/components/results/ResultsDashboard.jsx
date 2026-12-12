import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  FileText,
  Quote,
} from 'lucide-react';
import { getIndustryOption } from '../../services/briefApi';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { AnalysisSummary } from './AnalysisSummary';
import { ConfirmedRequirements } from './ConfirmedRequirements';
import { ConflictDetection } from './ConflictDetection';
import { MissingDecisions } from './MissingDecisions';
import { UnclearRequirements } from './UnclearRequirements';

function formatAnalyzedDate(isoString) {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function ResultsDashboard({
  analysisResult,
  originalRequest,
  onBackToAnalyzer,
  onContinueToEditor,
}) {
  if (!analysisResult) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="space-y-4 text-center">
          <h1 className="text-xl font-bold text-slate-900">
            No Analysis Results Available
          </h1>
          <p className="text-sm text-slate-600">
            Submit a client project request in the analyzer to view categorized
            requirements and evidence.
          </p>
          <div>
            <Button variant="primary" size="md" onClick={onBackToAnalyzer}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Go to Analyzer
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const effectiveOriginalRequest =
    originalRequest || analysisResult.originalRequest || '';
  const confirmed = analysisResult.confirmedRequirements || [];
  const unclear = analysisResult.unclearRequirements || [];
  const missing = analysisResult.missingDecisions || [];
  const conflicts = analysisResult.conflicts || [];
  const totalFindings = confirmed.length + unclear.length + missing.length;
  const formattedDate = formatAnalyzedDate(analysisResult.analyzedAt);
  const isSample = Boolean(analysisResult.isSampleData);
  const industryOption = getIndustryOption(analysisResult.industry);

  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Top navigation controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBackToAnalyzer}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Analyzer
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="brand">Industry: {industryOption.label}</Badge>
          <Badge tone={isSample ? 'unclear' : 'confirmed'}>
            {isSample ? 'Sample Demonstration Data' : 'Analysis Dashboard'}
          </Badge>
          <Button variant="primary" size="md" onClick={onContinueToEditor}>
            Continue to Brief Editor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Explicit demonstration banner when sample data is active */}
      {isSample && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-unclear-200 bg-unclear-50 px-4 py-3.5 text-slate-900"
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
                'These results come from sampleAnalysis.js for frontend testing while the backend POST /api/analyze endpoint is unavailable.'}
            </p>
          </div>
        </div>
      )}

      {/* Dashboard header */}
      <Card className="space-y-6 p-5 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Requirements Analysis Overview
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {analysisResult.projectBrief?.title || 'Project Analysis Results'}
            </h1>
            {analysisResult.projectBrief?.summary && (
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                {analysisResult.projectBrief.summary}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-900">Summary: </span>
              {totalFindings} classified{' '}
              {totalFindings === 1 ? 'finding' : 'findings'} ·{' '}
              {conflicts.length} {conflicts.length === 1 ? 'conflict' : 'conflicts'}
            </div>
            <div>
              <span className="font-semibold text-slate-900">Next output: </span>
              {analysisResult.deliverables?.length ?? 0} deliverables,{' '}
              {analysisResult.clientQuestions?.length ?? 0} questions
            </div>
            {formattedDate && (
              <div className="inline-flex items-center gap-1.5 text-slate-500">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{formattedDate}</span>
              </div>
            )}
          </div>
        </div>

        {/* Preserved original client request */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Quote className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            Original Client Request
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
            {effectiveOriginalRequest || 'No original request text available.'}
          </p>
        </div>
      </Card>

      {/* Dynamic summary cards */}
      <AnalysisSummary
        confirmedCount={confirmed.length}
        unclearCount={unclear.length}
        missingCount={missing.length}
      />

      {/* Separated classification sections */}
      <div className="space-y-10">
        <ConfirmedRequirements
          items={confirmed}
          originalRequest={effectiveOriginalRequest}
        />
        <UnclearRequirements
          items={unclear}
          originalRequest={effectiveOriginalRequest}
        />
        <MissingDecisions items={missing} />
        <ConflictDetection
          items={conflicts}
          originalRequest={effectiveOriginalRequest}
        />
      </div>

      {/* Bottom footer actions */}
      <Card className="flex flex-col gap-4 bg-white sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Ready to review the project brief and deliverables?
          </h2>
          <p className="text-xs text-slate-600">
            Continue to the Brief Editor to edit the generated brief, track
            deliverables, and copy client questions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="md" onClick={onBackToAnalyzer}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Analyzer
          </Button>
          <Button variant="primary" size="md" onClick={onContinueToEditor}>
            Continue to Brief Editor
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </Card>
    </section>
  );
}
