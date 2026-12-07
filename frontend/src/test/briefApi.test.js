import { describe, expect, it, vi } from 'vitest';
import {
  analyzeProjectRequest,
  BriefApiError,
  validateRequestText,
} from '../services/briefApi';

const VALID_PAYLOAD = {
  analysisId: 'brief_20261207_001',
  analyzedAt: '2026-12-07T09:30:00Z',
  originalRequest:
    'I want an e-commerce website where customers can browse products and pay online.',
  confirmedRequirements: [
    {
      id: 'conf-1',
      title: 'E-commerce website',
      explanation: 'Client requested an e-commerce website.',
      evidenceQuote: 'I want an e-commerce website',
      evidenceVerified: true,
    },
  ],
  unclearRequirements: [
    {
      id: 'unc-1',
      title: 'Online payment methods',
      explanation: 'No specific payment providers were named.',
      evidenceQuote: 'pay online',
      evidenceVerified: true,
    },
  ],
  missingDecisions: [
    {
      id: 'miss-1',
      title: 'Target launch timeline',
      explanation: 'No launch deadline provided.',
      impact: 'High — needed for sprint planning.',
      evidenceQuote: null,
      evidenceVerified: false,
    },
  ],
  projectBrief: {
    title: 'E-Commerce Website Brief',
    summary: 'Build an e-commerce website for browsing and online payments.',
    confirmedScope: ['E-commerce website'],
    pendingClarifications: ['Payment gateway choice'],
    assumptionsAndRisks: ['Timeline pending confirmation.'],
  },
  deliverables: [
    {
      id: 'del-1',
      title: 'Discovery Sign-off',
      description: 'Confirm payment providers and timeline.',
      category: 'Planning',
      completed: false,
    },
  ],
  clientQuestions: [
    {
      id: 'q-1',
      group: 'Payments',
      question: 'Which payment methods should be supported at launch?',
    },
  ],
};

describe('briefApi', () => {
  it('validates empty, short, oversized, and valid request text', () => {
    expect(validateRequestText('').valid).toBe(false);
    expect(validateRequestText('short').valid).toBe(false);
    expect(validateRequestText('x'.repeat(10001)).valid).toBe(false);
    expect(validateRequestText('I need a modern website for my business.').valid).toBe(
      true,
    );
  });

  it('posts to /api/analyze and normalizes valid backend responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(VALID_PAYLOAD), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await analyzeProjectRequest(VALID_PAYLOAD.originalRequest);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/analyze',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText: VALID_PAYLOAD.originalRequest }),
      }),
    );
    expect(result.isSampleData).toBe(false);
    expect(result.confirmedRequirements[0].evidenceQuote).toBe(
      'I want an e-commerce website',
    );
    expect(result.projectBrief.title).toBe('E-Commerce Website Brief');
  });

  it('throws BriefApiError on server error without falling back to sample data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'ANALYSIS_FAILED',
              message: 'Analysis service is temporarily unavailable.',
            },
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toMatchObject({
      name: 'BriefApiError',
      code: 'ANALYSIS_FAILED',
      status: 503,
      message: 'Analysis service is temporarily unavailable.',
    });
  });

  it('throws NETWORK_ERROR when fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toMatchObject({
      name: 'BriefApiError',
      code: 'NETWORK_ERROR',
    });
  });

  it('throws INVALID_RESPONSE when server returns malformed or incomplete payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ unexpected: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toBeInstanceOf(BriefApiError);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<html>Not JSON</html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });
});
