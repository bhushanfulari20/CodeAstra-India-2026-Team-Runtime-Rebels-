import { AlertTriangle, CheckCircle2, Quote } from 'lucide-react';
import { verifyEvidenceQuote } from '../../utils/evidence';

export function EvidenceQuote({
  evidenceQuote,
  originalRequest,
  missingText = 'No direct client quote supplied by the analysis.',
  requireEvidence = false,
}) {
  const { hasQuote, isVerified, quote } = verifyEvidenceQuote(
    evidenceQuote,
    originalRequest,
  );

  if (!hasQuote) {
    return (
      <div
        className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
          requireEvidence
            ? 'border-unclear-200 bg-unclear-50/70 text-unclear-700'
            : 'border-slate-200 bg-slate-50 text-slate-500'
        }`}
      >
        <AlertTriangle
          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
            requireEvidence ? 'text-unclear-700' : 'text-slate-400'
          }`}
          aria-hidden="true"
        />
        <span>
          {requireEvidence
            ? 'Unverified: no exact client quote was provided for this item.'
            : missingText}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`mt-3 rounded-lg border px-3 py-2.5 ${
        isVerified
          ? 'border-slate-200 bg-slate-50/90'
          : 'border-unclear-200 bg-unclear-50/70'
      }`}
    >
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <Quote className="h-3 w-3 text-brand-600" aria-hidden="true" />
          Original Client Evidence
        </span>

        {isVerified ? (
          <span className="inline-flex items-center gap-1 text-confirmed-700">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Verified in request
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-unclear-700">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            Unverified quote (not found verbatim)
          </span>
        )}
      </div>

      <blockquote className="text-xs italic leading-relaxed text-slate-700">
        &ldquo;{quote}&rdquo;
      </blockquote>
    </div>
  );
}
