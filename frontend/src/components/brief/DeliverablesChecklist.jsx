import { CheckSquare } from 'lucide-react';
import { formatDeliverablesText } from '../../utils/briefFormatter';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';

export function DeliverablesChecklist({ deliverables = [], onToggleDeliverable }) {
  const totalCount = deliverables.length;
  const completedCount = deliverables.filter((item) => item.completed).length;
  const remainingCount = totalCount - completedCount;
  const completionPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <section id="deliverables-section" className="scroll-mt-24 space-y-4">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-confirmed-700" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900">
                Deliverables Checklist
              </h2>
            </div>
            <p className="text-xs text-slate-600 sm:text-sm">
              Track project milestones and mark deliverables as completed or pending.
            </p>
          </div>

          <CopyButton
            text={formatDeliverablesText(deliverables)}
            label="Copy Checklist"
            ariaLabel="Copy deliverables checklist"
          />
        </div>

        {totalCount === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-600">
            No deliverables were included in this analysis result.
          </div>
        ) : (
          <>
            {/* Progress summary */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-700">
                <span>
                  {completedCount} of {totalCount} completed · {remainingCount}{' '}
                  remaining
                </span>
                <span className="font-mono font-semibold text-brand-700">
                  {completionPct}% complete
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Deliverables completion progress"
              >
                <div
                  className="h-full rounded-full bg-confirmed-700 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            {/* Interactive items */}
            <ul className="space-y-3">
              {deliverables.map((item) => (
                <li key={item.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-colors ${
                      item.completed
                        ? 'border-confirmed-200 bg-confirmed-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(item.completed)}
                      onChange={() => onToggleDeliverable(item.id)}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600 focus:ring-2 focus:ring-brand-500 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            item.completed
                              ? 'text-slate-500 line-through'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </span>
                        <div className="flex items-center gap-2">
                          {item.category && (
                            <Badge tone="neutral">{item.category}</Badge>
                          )}
                          <Badge tone={item.completed ? 'confirmed' : 'unclear'}>
                            {item.completed ? 'Completed' : 'Pending'}
                          </Badge>
                        </div>
                      </div>
                      {item.description && (
                        <p
                          className={`text-xs leading-relaxed sm:text-sm ${
                            item.completed ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {item.description}
                        </p>
                      )}
                    </div>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
  );
}
