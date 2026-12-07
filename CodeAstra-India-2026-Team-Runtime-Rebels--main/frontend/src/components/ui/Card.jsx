export function Card({ children, className = '', padding = 'p-6' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-white shadow-xs ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
