import { CheckCircle2 } from 'lucide-react';
import { verifyEvidenceQuote } from '../../utils/evidence';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { EvidenceQuote } from './EvidenceQuote';

export function ConfirmedRequirements({ items = [], originalRequest }) {
  return (
    <section id="confirmed-section" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-confirmed-700" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">
            Confirmed Requirements
          </h2>
        </div>
        <Badge tone="confirmed">{items.length} identified</Badge>
      </div>

      {items.length === 0 ? (
        <Card className="border-dashed bg-slate-50/70 text-center">
          <p className="text-sm text-slate-600">
            No confirmed requirements with direct client evidence were identified in
            this request.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const verification = verifyEvidenceQuote(
              item.evidenceQuote,
              originalRequest,
            );
            const isVerified = verification.isVerified;

            return (
              <Card
                key={item.id}
                className={
                  isVerified
                    ? 'border-confirmed-200/80'
                    : 'border-unclear-200 bg-unclear-50/20'
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  {isVerified ? (
                    <Badge tone="confirmed">Confirmed</Badge>
                  ) : (
                    <Badge tone="unclear">Unverified Evidence</Badge>
                  )}
                </div>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.explanation || 'No additional explanation provided.'}
                </p>

                <EvidenceQuote
                  evidenceQuote={item.evidenceQuote}
                  originalRequest={originalRequest}
                  requireEvidence
                />
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
