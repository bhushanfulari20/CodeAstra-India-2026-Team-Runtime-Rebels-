import { Loader2 } from 'lucide-react';

export function AnalyzerLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3.5 rounded-xl border border-brand-100 bg-brand-50/70 px-4 py-4 text-brand-700"
    >
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-600" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-slate-900">
          Analyzing your project requirements...
        </p>
        <p className="text-xs text-slate-600">
          Extracting confirmed statements, ambiguities, missing decisions, and client
          clarification questions.
        </p>
      </div>
    </div>
  );
}
