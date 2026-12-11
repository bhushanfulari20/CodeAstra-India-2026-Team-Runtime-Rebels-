import {
  SAMPLE_ANALYSIS_RESULT,
  SAMPLE_CLIENT_REQUEST,
} from '../data/sampleAnalysis';

const MIN_REQUEST_LENGTH = 10;
const MAX_REQUEST_LENGTH = 10000;

export const API_CONFIG = {
  baseUrl: (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    ''
  ).replace(/\/+$/, ''),
  analyzePath: '/api/analyze',
  useSampleFallback: import.meta.env.VITE_USE_SAMPLE_FALLBACK === 'true',
};

export class BriefApiError extends Error {
  constructor(message, { code = 'API_ERROR', status = null } = {}) {
    super(message);
    this.name = 'BriefApiError';
    this.code = code;
    this.status = status;
  }
}

export function validateRequestText(rawText) {
  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';

  if (!trimmed) {
    return {
      valid: false,
      message: 'Please paste or enter a client project request before analyzing.',
    };
  }

  if (trimmed.length < MIN_REQUEST_LENGTH) {
    return {
      valid: false,
      message: `Please enter at least ${MIN_REQUEST_LENGTH} characters so there is enough context to analyze.`,
    };
  }

  if (trimmed.length > MAX_REQUEST_LENGTH) {
    return {
      valid: false,
      message: `Request text exceeds the ${MAX_REQUEST_LENGTH.toLocaleString()} character limit.`,
    };
  }

  return { valid: true, trimmed };
}

function normalizeRequirementList(items, prefix) {
  if (!Array.isArray(items)) return [];
  return items.map((item, index) => ({
    id: item?.id || `${prefix}-${index + 1}`,
    title: item?.title || 'Untitled item',
    explanation: item?.explanation || '',
    evidenceQuote: item?.evidenceQuote ?? null,
    evidenceVerified:
      typeof item?.evidenceVerified === 'boolean' ? item.evidenceVerified : null,
    impact: item?.impact || null,
  }));
}

function normalizeAnalysisResponse(payload, fallbackRequestText) {
  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    !payload.projectBrief ||
    typeof payload.projectBrief !== 'object' ||
    Array.isArray(payload.projectBrief)
  ) {
    throw new BriefApiError('Received an unexpected response format from the server.', {
      code: 'INVALID_RESPONSE',
    });
  }

  const brief = payload.projectBrief;

  return {
    analysisId: payload.analysisId || `brief-${Date.now()}`,
    analyzedAt: payload.analyzedAt || new Date().toISOString(),
    isSampleData: Boolean(payload.isSampleData),
    sampleNotice: payload.sampleNotice || null,
    originalRequest: payload.originalRequest || fallbackRequestText,
    confirmedRequirements: normalizeRequirementList(payload.confirmedRequirements, 'conf'),
    unclearRequirements: normalizeRequirementList(payload.unclearRequirements, 'unc'),
    missingDecisions: normalizeRequirementList(payload.missingDecisions, 'miss'),
    evidenceValidation: payload.evidenceValidation || null,
    projectBrief: {
      title: brief.title || 'Project Brief',
      summary: brief.summary || '',
      confirmedScope: Array.isArray(brief.confirmedScope) ? brief.confirmedScope : [],
      pendingClarifications: Array.isArray(brief.pendingClarifications)
        ? brief.pendingClarifications
        : [],
      assumptionsAndRisks: Array.isArray(brief.assumptionsAndRisks)
        ? brief.assumptionsAndRisks
        : [],
    },
    deliverables: Array.isArray(payload.deliverables)
      ? payload.deliverables.map((item, index) => ({
          id: item?.id || `del-${index + 1}`,
          title: item?.title || 'Deliverable',
          description: item?.description || '',
          category: item?.category || 'General',
          completed: Boolean(item?.completed),
        }))
      : [],
    clientQuestions: Array.isArray(payload.clientQuestions)
      ? payload.clientQuestions.map((item, index) => ({
          id: item?.id || `q-${index + 1}`,
          group: item?.group || 'General',
          question: item?.question || '',
        }))
      : [],
  };
}

/**
 * Returns the clearly labeled sample dataset for frontend UI testing.
 */
export function getSampleAnalysis() {
  return structuredClone(SAMPLE_ANALYSIS_RESULT);
}

export { SAMPLE_CLIENT_REQUEST };

/**
 * Sends a client project request to POST /api/analyze.
 * Keeps endpoint configuration and error normalization isolated from React components.
 */
export async function analyzeProjectRequest(
  rawText,
  { signal, useSampleFallback = API_CONFIG.useSampleFallback } = {},
) {
  const validation = validateRequestText(rawText);
  if (!validation.valid) {
    throw new BriefApiError(validation.message, {
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  }

  const endpoint = `${API_CONFIG.baseUrl}${API_CONFIG.analyzePath}`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requestText: validation.trimmed }),
      signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json()
      : null;

    if (!response.ok) {
      const apiMessage =
        data?.error?.message ||
        data?.detail ||
        data?.message ||
        `Analysis failed (HTTP ${response.status}). Please try again.`;

      throw new BriefApiError(apiMessage, {
        code: data?.error?.code || 'HTTP_ERROR',
        status: response.status,
      });
    }

    return normalizeAnalysisResponse(data, validation.trimmed);
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }

    if (error instanceof BriefApiError) {
      if (useSampleFallback && error.status >= 500) {
        return getSampleAnalysis();
      }
      throw error;
    }

    if (useSampleFallback) {
      return getSampleAnalysis();
    }

    throw new BriefApiError(
      'Unable to reach the analysis backend. Confirm the backend server is running or use "Load Sample Brief" to preview the interface.',
      { code: 'NETWORK_ERROR' },
    );
  }
}
