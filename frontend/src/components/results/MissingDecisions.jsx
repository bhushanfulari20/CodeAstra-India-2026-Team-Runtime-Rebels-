import { HelpCircle } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export function MissingDecisions({ items = [] }) {
  return (
    <section id="missing-section" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-missing-700" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">
            Missing Decisions
          </h2>
        </div>
        <Badge tone="missing">{items.length} identified</Badge>
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed bg-slate-50/70 text-center">
          <p className="text-sm text-slate-600">
            No missing project decisions were flagged for this request.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="border-missing-200/80">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <Badge tone="missing">Missing</Badge>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.explanation || 'Client input is needed before implementation.'}
              </p>

              {item.impact && (
                <div className="mt-3 rounded-lg border border-missing-200/70 bg-missing-50/50 px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold text-missing-700">Impact: </span>
                  {item.impact}
                </div>
              )}

              <p className="mt-3 text-[11px] font-medium text-slate-400">
                Not mentioned in the original client request.
              </p>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
