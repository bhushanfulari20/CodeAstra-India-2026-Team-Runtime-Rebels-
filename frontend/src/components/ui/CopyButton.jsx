import { AlertCircle, Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from './Button';

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  variant = 'secondary',
  size = 'sm',
  className = '',
  ariaLabel,
}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'copied' | 'error'
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleReset = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setStatus('idle');
    }, 2200);
  };

  const handleCopy = async () => {
    if (typeof text !== 'string' || text.length === 0) {
      setStatus('error');
      scheduleReset();
      return;
    }

    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      scheduleReset();
    } catch {
      setStatus('error');
      scheduleReset();
    }
  };

  return (
    <div className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleCopy}
        aria-label={ariaLabel || label}
        className={className}
      >
        {status === 'copied' && (
          <>
            <Check className="h-3.5 w-3.5 text-confirmed-700" aria-hidden="true" />
            <span>{copiedLabel}</span>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle className="h-3.5 w-3.5 text-missing-700" aria-hidden="true" />
            <span>Copy Failed</span>
          </>
        )}
        {status === 'idle' && (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </Button>
      <span className="sr-only" aria-live="polite">
        {status === 'copied'
          ? `${label} succeeded`
          : status === 'error'
            ? 'Clipboard copy failed. Please copy text manually.'
            : ''}
      </span>
    </div>
  );
}
