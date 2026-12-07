import { Eraser, FileText, Sparkles } from 'lucide-react';
import { SAMPLE_CLIENT_REQUEST } from '../../services/briefApi';
import { Button } from '../ui/Button';

const MAX_DISPLAY_CHARS = 10000;
const MIN_TRIMMED_CHARS = 10;

export function RequestInput({
  value,
  onChange,
  onClear,
  onInsertExample,
  onSubmit,
  isLoading,
  validationError,
  textareaRef,
}) {
  const charCount = value.length;
  const trimmedCount = value.trim().length;
  const isOverLimit = charCount > MAX_DISPLAY_CHARS;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isLoading) {
      onSubmit();
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="client-request-input"
          className="text-sm font-semibold text-slate-900"
        >
          Client Project Request
        </label>

        <button
          type="button"
          onClick={onInsertExample}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-brand-600 transition-colors hover:bg-brand-50 hover:text-brand-700 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Insert Example Request
        </button>
      </div>

      <textarea
        ref={textareaRef}
        id="client-request-input"
        rows={8}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={isLoading}
        aria-invalid={Boolean(validationError) || isOverLimit}
        aria-describedby="request-input-help"
        placeholder={`Paste the client's raw request here...\n\nExample: "${SAMPLE_CLIENT_REQUEST}"`}
        className={`w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
          validationError || isOverLimit
            ? 'border-missing-700/60 focus:border-missing-700 focus:ring-missing-200'
            : 'border-slate-300 focus:border-brand-600 focus:ring-brand-100'
        }`}
      />

      <div
        id="request-input-help"
        className="flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"
      >
        <span>
          Minimum {MIN_TRIMMED_CHARS} non-whitespace characters. Your original text is
          preserved verbatim as evidence.
        </span>

        <span
          className={`font-mono tabular-nums ${
            isOverLimit
              ? 'font-semibold text-missing-700'
              : trimmedCount >= MIN_TRIMMED_CHARS
                ? 'text-slate-600'
                : 'text-slate-400'
          }`}
        >
          {charCount.toLocaleString()} / {MAX_DISPLAY_CHARS.toLocaleString()} characters
        </span>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={onClear}
          disabled={isLoading || charCount === 0}
          className="w-full sm:w-auto"
        >
          <Eraser className="h-4 w-4" aria-hidden="true" />
          Clear Input
        </Button>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isLoading}
          className="w-full sm:w-auto"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {isLoading ? 'Analyzing...' : 'Analyze Requirements'}
        </Button>
      </div>
    </form>
  );
}
