import { ArrowLeft, FileCode2, Layers, Sparkles } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function AnalyzerPlaceholder({ onBackHome }) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={onBackHome}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Landing Page
        </Button>
      </div>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div>
            <Badge tone="brand">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Analyzer Workspace
            </Badge>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Project Request Analyzer
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Navigation to the BriefReady workspace is active. The interactive request
              input, validation, and analysis workflow will be implemented in Step 3.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileCode2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
              API Service Ready
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Connected to <code className="font-mono text-slate-800">POST /api/analyze</code>{' '}
              via <code className="font-mono text-slate-800">briefApi.js</code> with
              sample fallback data ready for Step 3 integration.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Layers className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Upcoming in Step 3
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Client request textarea, one-click sample loader, input validation, loading
              feedback, and error states.
            </p>
          </div>
        </div>
      </Card>
    </section>
  );
}
