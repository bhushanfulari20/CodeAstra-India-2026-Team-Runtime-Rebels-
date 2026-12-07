import { AlertCircle } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { EvidenceQuote } from './EvidenceQuote';

export function UnclearRequirements({ items = [], originalRequest }) {
  return (
    <section id="unclear-section" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-unclear-700" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">
            Unclear Requirements
          </h2>
        </div>
        <Badge tone="unclear">{items.length} identified</Badge>
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed bg-slate-50/70 text-center">
          <p className="text-sm text-slate-600">
            No ambiguous or unclear statements were flagged for this request.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="border-unclear-200/80">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <Badge tone="unclear">Unclear</Badge>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.explanation || 'Requires further clarification with the client.'}
              </p>

              <EvidenceQuote
                evidenceQuote={item.evidenceQuote}
                originalRequest={originalRequest}
                missingText="No specific client wording was quoted for this ambiguity."
              />
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
