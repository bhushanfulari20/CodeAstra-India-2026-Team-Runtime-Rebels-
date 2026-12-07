import { RotateCcw } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { CopyButton } from '../ui/CopyButton';

export function BriefSection({
  id,
  label,
  description,
  value,
  onChange,
  onReset,
  isModified = false,
  badgeText,
  badgeTone = 'neutral',
  multiline = true,
  rows = 4,
  placeholder = '',
}) {
  const inputId = `brief-field-${id}`;

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className="text-sm font-semibold text-slate-900 sm:text-base"
            >
              {label}
            </label>
            {badgeText && <Badge tone={badgeTone}>{badgeText}</Badge>}
            {isModified && <Badge tone="brand">Edited</Badge>}
          </div>
          {description && (
            <p className="text-xs text-slate-500">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isModified && typeof onReset === 'function' && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              title="Restore text generated from the original analysis"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
          <CopyButton
            text={value}
            label="Copy Section"
            ariaLabel={`Copy ${label}`}
          />
        </div>
      </div>

      {multiline ? (
        <textarea
          id={inputId}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      ) : (
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      )}
    </Card>
  );
}
