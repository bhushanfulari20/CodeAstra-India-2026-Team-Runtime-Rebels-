import { FileCheck2 } from 'lucide-react';

export function BrandLogo({ size = 'md' }) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-lg';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex ${iconBox} items-center justify-center bg-brand-600 text-white shadow-xs`}
        aria-hidden="true"
      >
        <FileCheck2 className={iconSize} strokeWidth={2.2} />
      </span>
      <span className={`${textSize} font-bold tracking-tight text-slate-900`}>
        Brief<span className="text-brand-600">Ready</span>
      </span>
    </div>
  );
}
