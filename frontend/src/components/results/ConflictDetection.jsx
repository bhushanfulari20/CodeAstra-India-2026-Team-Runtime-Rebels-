import { AlertTriangle, CheckCircle2, MessageSquareMore, Scale } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';
import { EvidenceQuote } from './EvidenceQuote';

const SEVERITY_CONFIG = {
  high: {
    label: 'High Severity',
    badgeTone: 'missing',
    cardClass: 'border-missing-200 bg-white',
    headerBg: 'bg-missing-50/50 border-missing-200/70',
    iconClass: 'text-missing-700',
  },
  medium: {
    label: 'Medium Severity',
    badgeTone: 'unclear',
    cardClass: 'border-unclear-200 bg-white',
    headerBg: 'bg-unclear-50/50 border-unclear-200/70',
    iconClass: 'text-unclear-700',
  },
  low: {
    label: 'Low Severity',
    badgeTone: 'brand',
    cardClass: 'border-brand-100 bg-white',
    headerBg: 'bg-brand-50/40 border-brand-100',
    iconClass: 'text-brand-600',
  },
};

export function ConflictDetection({ items = [], originalRequest }) {
  const conflictCount = items.length;

  return (
    <section id="conflicts-section" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-missing-700" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">
            Requirement Conflicts
          </h2>
        </div>
        <Badge tone={conflictCount > 0 ? 'missing' : 'confirmed'}>
          {conflictCount} {conflictCount === 1 ? 'conflict' : 'conflicts'} detected
        </Badge>
      </div>

      {conflictCount === 0 ? (
        <Card className="border-dashed border-confirmed-200 bg-confirmed-50/40 text-center">
          <div className="mx-auto flex max-w-md flex-col items-center gap-2">
            <CheckCircle2
              className="h-5 w-5 text-confirmed-700"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-900">
              No conflicting requirements detected
            </p>
            <p className="text-xs leading-relaxed text-slate-600">
              The stated requirements appear compatible based on the submitted client
              request.
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => {
            const severityKey =
              SEVERITY_CONFIG[item.severity] ? item.severity : 'medium';
            const cfg = SEVERITY_CONFIG[severityKey];

            return (
              <Card key={item.id} padding="p-0" className={`overflow-hidden ${cfg.cardClass}`}>
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 ${cfg.headerBg}`}
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 ${cfg.iconClass}`}
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
                      Potential Conflict #{index + 1}
                    </h3>
                  </div>

                  <Badge tone={cfg.badgeTone}>{cfg.label}</Badge>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Requirement A
                      </p>
                      <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900">
                        {item.requirement_a}
                      </p>
                      {item.evidence_quote_a && (
                        <EvidenceQuote
                          evidenceQuote={item.evidence_quote_a}
                          originalRequest={originalRequest}
                        />
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Requirement B
                      </p>
                      <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900">
                        {item.requirement_b}
                      </p>
                      {item.evidence_quote_b && (
                        <EvidenceQuote
                          evidenceQuote={item.evidence_quote_b}
                          originalRequest={originalRequest}
                        />
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Why They May Conflict
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {item.explanation}
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 rounded-xl border border-brand-100 bg-brand-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                        <MessageSquareMore className="h-3.5 w-3.5" aria-hidden="true" />
                        Suggested Clarification Question
                      </div>
                      <p className="text-sm leading-relaxed text-slate-800">
                        {item.clarification_question}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <CopyButton
                        text={item.clarification_question}
                        label="Copy Question"
                        variant="secondary"
                        size="sm"
                        ariaLabel={`Copy conflict clarification question ${index + 1}`}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
