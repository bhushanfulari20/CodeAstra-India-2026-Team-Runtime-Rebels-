import {
  DEFAULT_INDUSTRY,
  getIndustryOption,
  INDUSTRY_OPTIONS,
  isSupportedIndustry,
  normalizeIndustry,
  SUPPORTED_INDUSTRIES,
} from '../data/industries';
import {
  getSampleAnalysisByIndustry,
  getSampleClientRequest,
  SAMPLE_ANALYSIS_RESULT,
  SAMPLE_CLIENT_REQUEST,
} from '../data/sampleAnalysis';

const MIN_REQUEST_LENGTH = 10;
const MAX_REQUEST_LENGTH = 10000;

export const API_CONFIG = {
  baseUrl: String(
    import.meta.env.VITE_API_BASE_URL ||
      import.meta.env.VITE_API_URL ||
      '',
  )
    .trim()
    .replace(/\/+$/, ''),
  analyzePath: '/api/analyze',
  briefsPath: '/api/briefs',
  useSampleFallback: import.meta.env.VITE_USE_SAMPLE_FALLBACK === 'true',
};

export const REVIEW_STATUS_TONES = {
  Draft: 'neutral',
  'In Review': 'brand',
  'Changes Requested': 'unclear',
  Approved: 'confirmed',
};

function createAbortError(message = 'The analysis request was aborted.') {
  const abortError = new Error(message);
  abortError.name = 'AbortError';
  return abortError;
}

function extractApiErrorMessage(data, status) {
  const candidates = [data?.error?.message, data?.detail, data?.message];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return `Analysis failed (HTTP ${status}). Please try again.`;
}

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

function normalizeConflictSeverity(severity) {
  if (typeof severity !== 'string') return 'medium';
  const normalized = severity.trim().toLowerCase();
  if (normalized === 'high' || normalized === 'medium' || normalized === 'low') {
    return normalized;
  }
  return 'medium';
}

function normalizeConflicts(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.requirement_a === 'string' &&
        item.requirement_a.trim() &&
        typeof item.requirement_b === 'string' &&
        item.requirement_b.trim(),
    )
    .map((item, index) => ({
      id: item.id || `conflict-${index + 1}`,
      requirement_a: item.requirement_a.trim(),
      requirement_b: item.requirement_b.trim(),
      explanation:
        typeof item.explanation === 'string' && item.explanation.trim()
          ? item.explanation.trim()
          : 'These requirements may conflict without further scope clarification.',
      severity: normalizeConflictSeverity(item.severity),
      clarification_question:
        typeof item.clarification_question === 'string' &&
        item.clarification_question.trim()
          ? item.clarification_question.trim()
          : `How should we prioritize between "${item.requirement_a.trim()}" and "${item.requirement_b.trim()}"?`,
      evidence_quote_a: item.evidence_quote_a ?? null,
      evidence_quote_a_verified:
        typeof item.evidence_quote_a_verified === 'boolean'
          ? item.evidence_quote_a_verified
          : null,
      evidence_quote_b: item.evidence_quote_b ?? null,
      evidence_quote_b_verified:
        typeof item.evidence_quote_b_verified === 'boolean'
          ? item.evidence_quote_b_verified
          : null,
    }));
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

function normalizeAnalysisResponse(
  payload,
  fallbackRequestText,
  fallbackIndustry = DEFAULT_INDUSTRY,
) {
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
  const resolvedIndustry = isSupportedIndustry(payload.industry)
    ? normalizeIndustry(payload.industry)
    : normalizeIndustry(fallbackIndustry);

  return {
    analysisId: payload.analysisId || `brief-${Date.now()}`,
    analyzedAt: payload.analyzedAt || new Date().toISOString(),
    industry: resolvedIndustry,
    isSampleData: Boolean(payload.isSampleData),
    sampleNotice: payload.sampleNotice || null,
    originalRequest: payload.originalRequest || fallbackRequestText,
    confirmedRequirements: normalizeRequirementList(payload.confirmedRequirements, 'conf'),
    unclearRequirements: normalizeRequirementList(payload.unclearRequirements, 'unc'),
    missingDecisions: normalizeRequirementList(payload.missingDecisions, 'miss'),
    conflicts: normalizeConflicts(payload.conflicts),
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
export function getSampleAnalysis(industry = DEFAULT_INDUSTRY) {
  return structuredClone(getSampleAnalysisByIndustry(industry));
}

export {
  DEFAULT_INDUSTRY,
  getIndustryOption,
  getSampleClientRequest,
  INDUSTRY_OPTIONS,
  isSupportedIndustry,
  normalizeIndustry,
  SAMPLE_ANALYSIS_RESULT,
  SAMPLE_CLIENT_REQUEST,
  SUPPORTED_INDUSTRIES,
};

/**
 * Sends a client project request to POST /api/analyze.
 * Keeps endpoint configuration and error normalization isolated from React components.
 */
export async function analyzeProjectRequest(
  rawText,
  {
    industry = DEFAULT_INDUSTRY,
    signal,
    useSampleFallback = API_CONFIG.useSampleFallback,
  } = {},
) {
  if (signal?.aborted) {
    throw createAbortError();
  }

  if (industry !== undefined && industry !== null && !isSupportedIndustry(industry)) {
    throw new BriefApiError(
      'Please select a supported industry (Healthcare, Education, Finance, or Retail).',
      {
        code: 'VALIDATION_ERROR',
        status: 400,
      },
    );
  }

  const normalizedIndustry = normalizeIndustry(industry);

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
      body: JSON.stringify({
        requestText: validation.trimmed,
        industry: normalizedIndustry,
      }),
      signal,
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    let data = null;
    if (contentType.includes('application/json')) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const apiMessage = extractApiErrorMessage(data, response.status);

      throw new BriefApiError(apiMessage, {
        code:
          typeof data?.error?.code === 'string' && data.error.code.trim()
            ? data.error.code.trim()
            : 'HTTP_ERROR',
        status: response.status,
      });
    }

    return normalizeAnalysisResponse(data, validation.trimmed, normalizedIndustry);
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }

    if (signal?.aborted) {
      throw createAbortError();
    }

    if (error instanceof BriefApiError) {
      if (useSampleFallback && error.status >= 500) {
        return getSampleAnalysis(normalizedIndustry);
      }
      throw error;
    }

    if (useSampleFallback) {
      return getSampleAnalysis(normalizedIndustry);
    }

    throw new BriefApiError(
      'Unable to reach the analysis backend. Confirm the backend server is running or use "Load Sample Brief" to preview the interface.',
      { code: 'NETWORK_ERROR' },
    );
  }
}

export function buildShareUrl(briefId, shareToken) {
  const path = `/?briefId=${encodeURIComponent(briefId)}&token=${encodeURIComponent(shareToken)}`;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
}

async function requestBriefJson(path, { method = 'GET', body, signal } = {}) {
  if (signal?.aborted) {
    throw createAbortError();
  }

  const endpoint = `${API_CONFIG.baseUrl}${path}`;
  const options = {
    method,
    headers: {
      Accept: 'application/json',
    },
    signal,
  };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(endpoint, options);
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    let data = null;
    if (contentType.includes('application/json')) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      throw new BriefApiError(extractApiErrorMessage(data, response.status), {
        code:
          typeof data?.error?.code === 'string' && data.error.code.trim()
            ? data.error.code.trim()
            : 'HTTP_ERROR',
        status: response.status,
      });
    }

    if (!data || typeof data !== 'object') {
      throw new BriefApiError('Received an unexpected response format from the server.', {
        code: 'INVALID_RESPONSE',
      });
    }

    return data;
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    if (signal?.aborted) {
      throw createAbortError();
    }
    if (error instanceof BriefApiError) {
      throw error;
    }
    throw new BriefApiError(
      'Unable to reach the BriefReady server. Please verify the backend is running and try again.',
      { code: 'NETWORK_ERROR' },
    );
  }
}

function buildTokenQuery(token) {
  return token ? `?token=${encodeURIComponent(token)}` : '';
}

export async function createSharedBrief(payload, { signal } = {}) {
  return requestBriefJson(API_CONFIG.briefsPath, {
    method: 'POST',
    body: payload,
    signal,
  });
}

export async function getSharedBrief(briefId, token, { signal } = {}) {
  if (!briefId || !token) {
    throw new BriefApiError('Missing brief ID or share token in link.', {
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  }
  return requestBriefJson(
    `${API_CONFIG.briefsPath}/${encodeURIComponent(briefId)}${buildTokenQuery(token)}`,
    { method: 'GET', signal },
  );
}

export async function addBriefComment(briefId, token, payload, { signal } = {}) {
  return requestBriefJson(
    `${API_CONFIG.briefsPath}/${encodeURIComponent(briefId)}/comments${buildTokenQuery(token)}`,
    { method: 'POST', body: payload, signal },
  );
}

export async function requestBriefChanges(briefId, token, payload, { signal } = {}) {
  return requestBriefJson(
    `${API_CONFIG.briefsPath}/${encodeURIComponent(briefId)}/request-changes${buildTokenQuery(token)}`,
    { method: 'POST', body: payload, signal },
  );
}

export async function approveSharedBrief(briefId, token, payload, { signal } = {}) {
  return requestBriefJson(
    `${API_CONFIG.briefsPath}/${encodeURIComponent(briefId)}/approve${buildTokenQuery(token)}`,
    { method: 'POST', body: payload, signal },
  );
}

export async function getBriefRevisions(briefId, token, { signal } = {}) {
  return requestBriefJson(
    `${API_CONFIG.briefsPath}/${encodeURIComponent(briefId)}/revisions${buildTokenQuery(token)}`,
    { method: 'GET', signal },
  );
}

export async function saveBriefRevision(briefId, token, payload, { signal } = {}) {
  return requestBriefJson(
    `${API_CONFIG.briefsPath}/${encodeURIComponent(briefId)}/revisions${buildTokenQuery(token)}`,
    { method: 'POST', body: payload, signal },
  );
}
