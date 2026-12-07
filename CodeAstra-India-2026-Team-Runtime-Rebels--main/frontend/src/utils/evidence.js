/**
 * Verifies whether an API-supplied evidence quote appears verbatim
 * inside the original client request. Never paraphrases or invents text.
 */
export function verifyEvidenceQuote(evidenceQuote, originalRequest) {
  if (typeof evidenceQuote !== 'string' || evidenceQuote.trim().length === 0) {
    return {
      hasQuote: false,
      isVerified: false,
      quote: null,
    };
  }

  if (typeof originalRequest !== 'string' || originalRequest.length === 0) {
    return {
      hasQuote: true,
      isVerified: false,
      quote: evidenceQuote,
    };
  }

  const normalizedOriginal = originalRequest.replace(/\r\n/g, '\n');
  const normalizedQuote = evidenceQuote.replace(/\r\n/g, '\n');

  return {
    hasQuote: true,
    isVerified: normalizedOriginal.includes(normalizedQuote),
    quote: evidenceQuote,
  };
}
