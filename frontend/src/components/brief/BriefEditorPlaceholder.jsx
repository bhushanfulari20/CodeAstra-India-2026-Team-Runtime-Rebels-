import { AlertTriangle, ArrowLeft, CheckSquare, FileText, MessageSquareMore } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function BriefEditorPlaceholder({
  analysisResult,
  originalRequest,
  onBackToResults,
  onBackToAnalyzer,
}) {
  const isSample = Boolean(analysisResult?.isSampleData);

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBackToResults}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Results Dashboard
        </Button>

        <Badge tone={isSample ? 'unclear' : 'brand'}>
          {isSample ? 'Sample Demonstration Data' : 'Step 5 Preview'}
        </Badge>
      </div>

      {isSample && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-unclear-200 bg-unclear-50 px-4 py-3 text-xs text-slate-800 sm:text-sm"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-unclear-700"
            aria-hidden="true"
          />
          <span>
            Demonstration Mode — Sample brief data is loaded while the backend API is
            being connected.
          </span>
        </div>
      )}

      <Card className="space-y-5 p-6 sm:p-8">
        <div className="space-y-1.5 border-b border-slate-100 pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Project Brief Editor
          </h1>
          <p className="text-sm text-slate-600">
            Your analysis results and original request ({originalRequest.length}{' '}
            characters) are preserved. The full editable brief, deliverables checklist,
            and client question workspace will be implemented in Step 5.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <FileText className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              Generated Brief
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {analysisResult?.projectBrief?.title || 'Ready to edit in Step 5'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <CheckSquare className="h-4 w-4 text-confirmed-700" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              Deliverables Checklist
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {analysisResult?.deliverables?.length ?? 0} items ready
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <MessageSquareMore className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              Client Questions
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {analysisResult?.clientQuestions?.length ?? 0} questions ready
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button variant="primary" size="md" onClick={onBackToResults}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Analysis Results
          </Button>
          <Button variant="secondary" size="md" onClick={onBackToAnalyzer}>
            Analyze Another Request
          </Button>
        </div>
      </Card>
    </section>
  );
}
