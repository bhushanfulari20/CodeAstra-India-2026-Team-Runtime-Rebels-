const TONE_CLASSES = {
  neutral: 'border-slate-200 bg-slate-100 text-slate-700',
  brand: 'border-brand-100 bg-brand-50 text-brand-700',
  confirmed: 'border-confirmed-200 bg-confirmed-50 text-confirmed-700',
  unclear: 'border-unclear-200 bg-unclear-50 text-unclear-700',
  missing: 'border-missing-200 bg-missing-50 text-missing-700',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
