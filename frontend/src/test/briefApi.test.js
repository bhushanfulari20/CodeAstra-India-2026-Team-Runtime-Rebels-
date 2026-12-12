import { describe, expect, it, vi } from 'vitest';
import {
  addBriefComment,
  analyzeProjectRequest,
  approveSharedBrief,
  BriefApiError,
  buildShareUrl,
  createSharedBrief,
  DEFAULT_INDUSTRY,
  getBriefRevisions,
  getSampleAnalysis,
  getSharedBrief,
  requestBriefChanges,
  saveBriefRevision,
  SUPPORTED_INDUSTRIES,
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
        body: JSON.stringify({
          requestText: VALID_PAYLOAD.originalRequest,
          industry: DEFAULT_INDUSTRY,
        }),
      }),
    );
    expect(result.industry).toBe(DEFAULT_INDUSTRY);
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

  it('throws INVALID_RESPONSE or HTTP_ERROR instead of NETWORK_ERROR when JSON body is malformed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('{invalid-json', {
          status: 200,
          headers: { 'Content-Type': 'Application/JSON; charset=utf-8' },
        }),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toMatchObject({
      name: 'BriefApiError',
      code: 'INVALID_RESPONSE',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('Bad Gateway', {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toMatchObject({
      name: 'BriefApiError',
      code: 'HTTP_ERROR',
      status: 502,
    });
  });

  it('handles non-string error details cleanly without stringifying objects', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: [{ msg: 'Invalid' }] }), {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.'),
    ).rejects.toMatchObject({
      name: 'BriefApiError',
      code: 'HTTP_ERROR',
      status: 422,
      message: 'Analysis failed (HTTP 422). Please try again.',
    });
  });

  it('respects AbortController signals before and during requests without falling back to sample data', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const preAbortedController = new AbortController();
    preAbortedController.abort();

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.', {
        signal: preAbortedController.signal,
        useSampleFallback: true,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchMock).not.toHaveBeenCalled();

    const inFlightController = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, { signal }) => {
        return new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            reject(signal.reason);
          });
        });
      }),
    );

    const pending = analyzeProjectRequest(
      'I need an e-commerce website for my store.',
      { signal: inFlightController.signal, useSampleFallback: true },
    );
    inFlightController.abort('user navigated away');

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('uses sample fallback only for 5xx or network errors when enabled', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'BAD_INPUT', message: 'Bad input' } }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(
      analyzeProjectRequest('I need an e-commerce website for my store.', {
        useSampleFallback: true,
      }),
    ).rejects.toMatchObject({ code: 'BAD_INPUT', status: 400 });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const fallbackResult = await analyzeProjectRequest(
      'I need an e-commerce website for my store.',
      { useSampleFallback: true },
    );
    expect(fallbackResult.isSampleData).toBe(true);
  });

  it('sends all four supported industries, rejects invalid industry values, and supports industry sample data', async () => {
    for (const industry of SUPPORTED_INDUSTRIES) {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ...VALID_PAYLOAD, industry }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const result = await analyzeProjectRequest(VALID_PAYLOAD.originalRequest, {
        industry,
      });

      expect(fetchMock).toHaveBeenCalledWith(
        '/api/analyze',
        expect.objectContaining({
          body: JSON.stringify({
            requestText: VALID_PAYLOAD.originalRequest,
            industry,
          }),
        }),
      );
      expect(result.industry).toBe(industry);

      const sample = getSampleAnalysis(industry);
      expect(sample.isSampleData).toBe(true);
      expect(sample.industry).toBe(industry);
    }

    await expect(
      analyzeProjectRequest(VALID_PAYLOAD.originalRequest, { industry: 'gaming' }),
    ).rejects.toMatchObject({
      name: 'BriefApiError',
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });

  it('normalizes conflicts across severities, handles missing/malformed conflicts, and includes sample conflicts per industry', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ...VALID_PAYLOAD,
          conflicts: [
            {
              id: 'conflict-1',
              requirement_a: 'Instant checkout without accounts',
              requirement_b: 'Full order history',
              explanation: 'Guest-only checkout prevents account order history.',
              severity: 'HIGH',
              clarification_question: 'Should customers create accounts for order history?',
              evidence_quote_a: 'pay online',
              evidence_quote_a_verified: true,
              evidence_quote_b: null,
              evidence_quote_b_verified: false,
            },
            {
              requirement_a: 'Rapid launch',
              requirement_b: 'Custom ERP sync',
              explanation: 'Custom integrations extend launch timelines.',
              severity: 'unexpected-level',
              clarification_question: 'Can ERP sync wait until v2?',
            },
            { requirement_a: 'Missing second side', requirement_b: '' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await analyzeProjectRequest(VALID_PAYLOAD.originalRequest);
    expect(result.conflicts).toHaveLength(2);
    expect(result.conflicts[0].severity).toBe('high');
    expect(result.conflicts[1].severity).toBe('medium');

    for (const industry of SUPPORTED_INDUSTRIES) {
      const sample = getSampleAnalysis(industry);
      expect(Array.isArray(sample.conflicts)).toBe(true);
      expect(sample.conflicts.length).toBeGreaterThan(0);
    }
  });

  it('supports collaborative brief creation, retrieval, comments, change requests, approval, and revisions', async () => {
    const shareUrl = buildShareUrl('brief_123', 'tok_abc');
    expect(shareUrl).toContain('/?briefId=brief_123&token=tok_abc');

    const briefStub = {
      id: 'brief_123',
      industry: 'retail',
      ownerName: 'Project Lead',
      reviewStatus: 'In Review',
      title: 'Storefront Brief',
      summary: 'Summary',
      confirmedText: '- Storefront',
      unclearText: '',
      missingText: '',
      originalRequest: VALID_PAYLOAD.originalRequest,
      deliverables: [],
      clientQuestions: [],
      conflicts: [],
      currentRevisionNumber: 1,
      approvedBy: null,
      approvedAt: null,
      createdAt: '2026-12-07T09:30:00Z',
      updatedAt: '2026-12-07T09:30:00Z',
      comments: [],
      revisions: [],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            brief: briefStub,
            shareToken: 'tok_abc',
            sharePath: '/?briefId=brief_123&token=tok_abc',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(briefStub), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ...briefStub, comments: [{ id: 'cmt-1' }] }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ ...briefStub, reviewStatus: 'Changes Requested' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ...briefStub, reviewStatus: 'Approved' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ ...briefStub, currentRevisionNumber: 2 }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ briefId: 'brief_123', currentRevisionNumber: 2, revisions: [] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const created = await createSharedBrief({ title: 'Storefront Brief' });
    expect(created.shareToken).toBe('tok_abc');

    const loaded = await getSharedBrief('brief_123', 'tok_abc');
    expect(loaded.id).toBe('brief_123');

    const commented = await addBriefComment('brief_123', 'tok_abc', {
      authorName: 'Alex',
      body: 'Looks clear',
    });
    expect(commented.comments).toHaveLength(1);

    const changes = await requestBriefChanges('brief_123', 'tok_abc', {
      authorName: 'Alex',
      reason: 'Add launch date',
    });
    expect(changes.reviewStatus).toBe('Changes Requested');

    const approved = await approveSharedBrief('brief_123', 'tok_abc', {
      authorName: 'Alex',
    });
    expect(approved.reviewStatus).toBe('Approved');

    const savedRev = await saveBriefRevision('brief_123', 'tok_abc', {
      title: 'Storefront Brief v2',
    });
    expect(savedRev.currentRevisionNumber).toBe(2);

    const revisions = await getBriefRevisions('brief_123', 'tok_abc');
    expect(revisions.currentRevisionNumber).toBe(2);

    await expect(getSharedBrief('', '')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });
});
