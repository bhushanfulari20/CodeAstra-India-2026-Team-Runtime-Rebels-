import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../App';

const LIVE_REQUEST =
  'I want an e-commerce website where customers can browse products, add items to cart and make payments. The website should be modern and mobile-friendly.';

const LIVE_ANALYSIS_RESPONSE = {
  analysisId: 'brief_20261207_live01',
  analyzedAt: '2026-12-07T09:30:00Z',
  originalRequest: LIVE_REQUEST,
  confirmedRequirements: [
    {
      id: 'conf-1',
      title: 'E-commerce website',
      explanation: 'The client explicitly requests an e-commerce website.',
      evidenceQuote: 'I want an e-commerce website',
      evidenceVerified: true,
    },
    {
      id: 'conf-2',
      title: 'Browse, cart, and payment flow',
      explanation: 'Customers must browse products, add to cart, and make payments.',
      evidenceQuote: 'browse products, add items to cart and make payments',
      evidenceVerified: true,
    },
  ],
  unclearRequirements: [
    {
      id: 'unc-1',
      title: 'Subjective visual style ("modern")',
      explanation: '"modern" does not define visual references or brand guidelines.',
      evidenceQuote: 'modern and mobile-friendly',
      evidenceVerified: true,
    },
  ],
  missingDecisions: [
    {
      id: 'miss-1',
      title: 'Payment gateway selection',
      explanation: 'No payment provider or currency is specified.',
      impact: 'High — determines checkout architecture.',
      evidenceQuote: null,
      evidenceVerified: false,
    },
  ],
  projectBrief: {
    title: 'E-Commerce Website Brief',
    summary:
      'Build a responsive e-commerce website with product browsing, cart, and payment support.',
    confirmedScope: ['E-commerce website', 'Browse products, cart, and payments'],
    pendingClarifications: ['Visual design definition for "modern"'],
    assumptionsAndRisks: ['Payment provider choice impacts launch schedule.'],
  },
  deliverables: [
    {
      id: 'del-1',
      title: 'Discovery & Requirements Sign-off',
      description: 'Confirm payment gateway and design references.',
      category: 'Planning',
      completed: false,
    },
    {
      id: 'del-2',
      title: 'Storefront & Cart Implementation',
      description: 'Build responsive product browsing and cart flows.',
      category: 'Frontend',
      completed: false,
    },
  ],
  clientQuestions: [
    {
      id: 'q-1',
      group: 'Payments',
      question: 'Which payment providers should be supported at launch?',
    },
    {
      id: 'q-2',
      group: 'Design & Brand',
      question: 'Can you share 2-3 reference websites that represent your preferred modern style?',
    },
  ],
};

describe('BriefReady full workflow integration', () => {
  it('submits a request, shows loading state, renders verified results, preserves brief edits, toggles deliverables, and copies brief/questions', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    let resolveFetch;
    const pendingFetch = new Promise((resolve) => {
      resolveFetch = resolve;
    });
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(pendingFetch));

    render(<App />);

    await user.click(screen.getByRole('button', { name: /create your project brief/i }));

    const textarea = screen.getByLabelText(/client project request/i);
    await user.type(textarea, LIVE_REQUEST);
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));

    expect(
      screen.getByText(/analyzing your project requirements/i),
    ).toBeInTheDocument();

    resolveFetch(
      new Response(JSON.stringify(LIVE_ANALYSIS_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('E-Commerce Website Brief')).toBeInTheDocument();
    });

    expect(screen.getByText('Analysis Dashboard')).toBeInTheDocument();
    expect(screen.getAllByText('Verified in request').length).toBeGreaterThan(0);
    expect(screen.getByText('Payment gateway selection')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /continue to brief editor/i })[0]);

    const titleInput = screen.getByRole('textbox', { name: /^project title$/i });
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated E-Commerce Brief');

    await user.click(screen.getAllByRole('button', { name: /back to analysis results/i })[0]);
    await user.click(screen.getAllByRole('button', { name: /continue to brief editor/i })[0]);
    expect(screen.getByRole('textbox', { name: /^project title$/i })).toHaveValue(
      'Updated E-Commerce Brief',
    );

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    expect(screen.getByText(/1 of 2 completed · 1 remaining/i)).toBeInTheDocument();
    expect(screen.getByText('50% complete')).toBeInTheDocument();

    await user.click(
      screen.getAllByRole('button', { name: /copy complete brief/i })[0],
    );
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    const copiedBrief = writeTextMock.mock.calls[0][0];
    expect(copiedBrief).toContain('# Updated E-Commerce Brief');
    expect(copiedBrief).toContain('[x] Discovery & Requirements Sign-off');
    expect(copiedBrief).toContain('Which payment providers should be supported at launch?');
    expect(screen.getAllByText('Complete Brief Copied').length).toBeGreaterThan(0);

    await user.click(
      screen.getByRole('button', { name: /copy all client questions/i }),
    );
    expect(writeTextMock).toHaveBeenCalledTimes(2);
    expect(writeTextMock.mock.calls[1][0]).toContain('Payments');
    expect(writeTextMock.mock.calls[1][0]).toContain(
      'Which payment providers should be supported at launch?',
    );
  });

  it('displays network, server, and invalid response errors clearly', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create your project brief/i }));
    const textarea = screen.getByLabelText(/client project request/i);
    await user.type(textarea, LIVE_REQUEST);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/unable to connect to the analysis server/i),
      ).toBeInTheDocument();
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'ANALYSIS_FAILED',
              message: 'Upstream provider failed.',
            },
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    await user.click(screen.getByRole('button', { name: /retry analysis/i }));
    await waitFor(() => {
      expect(screen.getByText(/server error during analysis/i)).toBeInTheDocument();
      expect(screen.getByText('Upstream provider failed.')).toBeInTheDocument();
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ bad: 'shape' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    await user.click(screen.getByRole('button', { name: /retry analysis/i }));
    await waitFor(() => {
      expect(screen.getByText(/unexpected server response/i)).toBeInTheDocument();
    });
  });

  it('supports sample demonstration mode explicitly', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create your project brief/i }));
    await user.click(screen.getByRole('button', { name: /load sample brief \(demo\)/i }));

    expect(
      screen.getByText(/demonstration mode — not live ai analysis/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Sample Demonstration Data')).toBeInTheDocument();
  });

  it('supports landing navigation, mobile menu toggle, input validation, example/clear, and duplicate submit prevention', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Landing section navigation
    await user.click(screen.getByRole('button', { name: /see how it works/i }));
    expect(screen.getByRole('heading', { name: /how briefready works/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /built to eliminate scope guesswork/i })).toBeInTheDocument();

    // Mobile menu toggle
    const menuToggle = screen.getByRole('button', { name: /open navigation menu/i });
    await user.click(menuToggle);
    expect(screen.getByRole('navigation', { name: /mobile primary/i })).toBeInTheDocument();

    // Navigate to analyzer from mobile menu
    const getStartedButtons = screen.getAllByRole('button', { name: /get started/i });
    await user.click(getStartedButtons[getStartedButtons.length - 1]);
    expect(screen.getByRole('heading', { name: /analyze your project requirements/i })).toBeInTheDocument();

    // Mobile menu now offers "Back to Home" while in analyzer view
    await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getAllByRole('button', { name: /back to home/i }).length).toBeGreaterThan(1);
    await user.click(screen.getByRole('button', { name: /close navigation menu/i }));

    // Empty validation
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));
    expect(screen.getByText(/check your project request/i)).toBeInTheDocument();
    expect(screen.getByText(/please paste or enter a client project request/i)).toBeInTheDocument();

    // Short text validation
    const textarea = screen.getByLabelText(/client project request/i);
    await user.type(textarea, 'short');
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));
    expect(screen.getByText(/please enter at least 10 characters/i)).toBeInTheDocument();

    // Insert example & clear input
    await user.click(screen.getByRole('button', { name: /insert example request/i }));
    expect(textarea.value.length).toBeGreaterThan(10);
    await user.click(screen.getByRole('button', { name: /clear input/i }));
    expect(textarea).toHaveValue('');

    // Duplicate submission prevention while in-flight
    let resolveFetch;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await user.type(textarea, LIVE_REQUEST);
    const submitBtn = screen.getByRole('button', { name: /analyze requirements/i });
    await user.click(submitBtn);
    await user.click(screen.getByRole('button', { name: /analyzing/i }));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(
      new Response(JSON.stringify(LIVE_ANALYSIS_RESPONSE), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('E-Commerce Website Brief')).toBeInTheDocument();
    });
  });

  it('supports editing, resetting individual sections and all edits, and copying checklist/section in BriefEditor', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<App />);

    await user.click(screen.getByRole('button', { name: /create your project brief/i }));
    await user.click(screen.getByRole('button', { name: /load sample brief \(demo\)/i }));
    await user.click(screen.getAllByRole('button', { name: /continue to brief editor/i })[0]);

    const titleInput = screen.getByRole('textbox', { name: /^project title$/i });
    const summaryInput = screen.getByRole('textbox', { name: /^project overview$/i });
    const originalTitle = titleInput.value;
    const originalSummary = summaryInput.value;

    await user.clear(titleInput);
    await user.type(titleInput, 'Custom Title');
    await user.clear(summaryInput);
    await user.type(summaryInput, 'Custom Summary');

    expect(screen.getAllByText('Edited').length).toBe(2);
    expect(screen.getByRole('button', { name: /reset all edits/i })).toBeInTheDocument();

    // Reset single section
    const resetButtons = screen.getAllByRole('button', { name: /^reset$/i });
    await user.click(resetButtons[0]);
    expect(titleInput).toHaveValue(originalTitle);
    expect(summaryInput).toHaveValue('Custom Summary');

    // Reset all remaining edits
    await user.click(screen.getByRole('button', { name: /reset all edits/i }));
    expect(summaryInput).toHaveValue(originalSummary);
    expect(screen.queryByText('Edited')).not.toBeInTheDocument();

    // Copy section & copy checklist
    await user.click(screen.getByRole('button', { name: /copy project title/i }));
    expect(writeTextMock).toHaveBeenCalledWith(originalTitle);

    await user.click(screen.getByRole('button', { name: /copy deliverables checklist/i }));
    expect(writeTextMock).toHaveBeenCalledTimes(2);
    expect(writeTextMock.mock.calls[1][0]).toContain('Requirements & Scope Sign-off');
  });

  it('allows selecting an industry, transmits it to the backend, displays it in results/editor, and preserves sample demo mode', async () => {
    const user = userEvent.setup();
    const healthcareRequest =
      'We need a patient portal and appointment booking web app for doctors and patients.';
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ...LIVE_ANALYSIS_RESPONSE,
          industry: 'healthcare',
          originalRequest: healthcareRequest,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await user.click(screen.getByRole('button', { name: /create your project brief/i }));

    // Verify all four industry options exist
    expect(screen.getByRole('radio', { name: /healthcare/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /education/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /finance/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /retail/i })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: /healthcare/i }));
    expect(screen.getByRole('radio', { name: /healthcare/i })).toBeChecked();
    expect(screen.getByText(/selected: healthcare/i)).toBeInTheDocument();

    const textarea = screen.getByLabelText(/client project request/i);
    await user.type(textarea, healthcareRequest);
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));

    await waitFor(() => {
      expect(screen.getByText('Industry: Healthcare')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/analyze',
      expect.objectContaining({
        body: JSON.stringify({
          requestText: healthcareRequest,
          industry: 'healthcare',
        }),
      }),
    );

    await user.click(screen.getAllByRole('button', { name: /continue to brief editor/i })[0]);
    expect(screen.getByText('Industry: Healthcare')).toBeInTheDocument();

    // Sample/demo mode remains clearly labeled across selected industries
    await user.click(screen.getByRole('button', { name: /new request/i }));
    await user.click(screen.getByRole('radio', { name: /education/i }));
    await user.click(screen.getByRole('button', { name: /load sample brief \(demo\)/i }));

    expect(
      screen.getByText(/demonstration mode — not live ai analysis/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Sample Demonstration Data')).toBeInTheDocument();
    expect(screen.getByText('Industry: Education')).toBeInTheDocument();
    expect(screen.getByText('1 conflict detected')).toBeInTheDocument();
    expect(screen.getByText('Open public access without user accounts')).toBeInTheDocument();
  });

  it('renders detected conflicts with all severity levels and an empty state when no conflicts exist', async () => {
    const user = userEvent.setup();
    const conflictRequest =
      'We need instant anonymous transfers and detailed audit reports for small businesses.';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            ...LIVE_ANALYSIS_RESPONSE,
            industry: 'finance',
            originalRequest: conflictRequest,
            conflicts: [
              {
                id: 'conflict-1',
                requirement_a: 'Instant anonymous transfers',
                requirement_b: 'Detailed audit reports',
                explanation: 'Anonymous transfers conflict with audit traceability.',
                severity: 'high',
                clarification_question: 'Should transfers require verified accounts?',
                evidence_quote_a: 'instant anonymous transfers',
                evidence_quote_a_verified: true,
                evidence_quote_b: 'detailed audit reports',
                evidence_quote_b_verified: true,
              },
              {
                id: 'conflict-2',
                requirement_a: 'Fast rollout',
                requirement_b: 'Multi-entity reporting',
                explanation: 'Reporting scope adds delivery time.',
                severity: 'medium',
                clarification_question: 'Can multi-entity reporting be phased?',
              },
              {
                id: 'conflict-3',
                requirement_a: 'Minimalist UI',
                requirement_b: 'Dense financial tables',
                explanation: 'Dense tables require careful responsive design.',
                severity: 'low',
                clarification_question: 'Which metrics belong in the primary table?',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    render(<App />);
    await user.click(screen.getByRole('button', { name: /create your project brief/i }));
    await user.click(screen.getByRole('radio', { name: /finance/i }));
    await user.type(screen.getByLabelText(/client project request/i), conflictRequest);
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));

    await waitFor(() => {
      expect(screen.getByText('Requirement Conflicts')).toBeInTheDocument();
    });
    expect(screen.getByText('3 conflicts detected')).toBeInTheDocument();
    expect(screen.getByText('High Severity')).toBeInTheDocument();
    expect(screen.getByText('Medium Severity')).toBeInTheDocument();
    expect(screen.getByText('Low Severity')).toBeInTheDocument();
    expect(screen.getByText('Instant anonymous transfers')).toBeInTheDocument();
    expect(screen.getByText('Detailed audit reports')).toBeInTheDocument();
    expect(
      screen.getByText('Should transfers require verified accounts?'),
    ).toBeInTheDocument();

    // Empty conflict state when compatible requirements return []
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            ...LIVE_ANALYSIS_RESPONSE,
            conflicts: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await user.click(screen.getAllByRole('button', { name: /back to analyzer/i })[0]);
    await user.click(screen.getByRole('button', { name: /analyze requirements/i }));

    await waitFor(() => {
      expect(screen.getByText('0 conflicts detected')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/no conflicting requirements detected/i),
    ).toBeInTheDocument();
  });

  it('supports sharing a brief, copying the link, reviewing comments, requesting changes, approving, and viewing revision history', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const baseSharedBrief = {
      id: 'brief_collab_01',
      industry: 'retail',
      ownerName: 'Project Lead',
      reviewStatus: 'In Review',
      title: 'E-Commerce Website — Preliminary Project Brief',
      summary: 'Build a responsive e-commerce storefront.',
      confirmedText: '- Customer-facing e-commerce web application',
      unclearText: '- Design benchmarks for "modern"',
      missingText: '- Payment gateway selection',
      originalRequest: LIVE_REQUEST,
      deliverables: LIVE_ANALYSIS_RESPONSE.deliverables,
      clientQuestions: LIVE_ANALYSIS_RESPONSE.clientQuestions,
      conflicts: [],
      currentRevisionNumber: 1,
      approvedBy: null,
      approvedAt: null,
      createdAt: '2026-12-07T09:30:00Z',
      updatedAt: '2026-12-07T09:30:00Z',
      comments: [],
      revisions: [
        {
          id: 'rev_1',
          briefId: 'brief_collab_01',
          revisionNumber: 1,
          authorName: 'Project Lead',
          changeSummary: 'Initial shared brief created',
          reviewStatus: 'In Review',
          title: 'E-Commerce Website — Preliminary Project Brief',
          summary: 'Build a responsive e-commerce storefront.',
          confirmedText: '- Customer-facing e-commerce web application',
          unclearText: '- Design benchmarks for "modern"',
          missingText: '- Payment gateway selection',
          deliverables: LIVE_ANALYSIS_RESPONSE.deliverables,
          createdAt: '2026-12-07T09:30:00Z',
        },
      ],
    };

    const withComment = {
      ...baseSharedBrief,
      comments: [
        {
          id: 'cmt_1',
          briefId: 'brief_collab_01',
          authorName: 'Sam Patel',
          authorRole: 'Client',
          commentType: 'comment',
          body: 'Please include UPI checkout details.',
          createdAt: '2026-12-07T09:35:00Z',
        },
      ],
    };

    const withChangesRequested = {
      ...withComment,
      reviewStatus: 'Changes Requested',
      comments: [
        ...withComment.comments,
        {
          id: 'cmt_2',
          briefId: 'brief_collab_01',
          authorName: 'Sam Patel',
          authorRole: 'Client',
          commentType: 'change_request',
          body: 'Add target launch date to overview.',
          createdAt: '2026-12-07T09:36:00Z',
        },
      ],
    };

    const withApproved = {
      ...withChangesRequested,
      reviewStatus: 'Approved',
      approvedBy: 'Sam Patel',
      approvedAt: '2026-12-07T09:40:00Z',
      comments: [
        ...withChangesRequested.comments,
        {
          id: 'cmt_3',
          briefId: 'brief_collab_01',
          authorName: 'Sam Patel',
          authorRole: 'Client',
          commentType: 'approval',
          body: 'Ready for Sprint 1!',
          createdAt: '2026-12-07T09:40:00Z',
        },
      ],
    };

    const fetchMock = vi.fn(async (url, options = {}) => {
      const method = options.method || 'GET';
      if (url.endsWith('/api/briefs') && method === 'POST') {
        return new Response(
          JSON.stringify({
            brief: baseSharedBrief,
            shareToken: 'tok_secret_123',
            sharePath: '/?briefId=brief_collab_01&token=tok_secret_123',
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/briefs/brief_collab_01/comments')) {
        return new Response(JSON.stringify(withComment), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/briefs/brief_collab_01/request-changes')) {
        return new Response(JSON.stringify(withChangesRequested), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/briefs/brief_collab_01/approve')) {
        return new Response(JSON.stringify(withApproved), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/briefs/brief_collab_01')) {
        return new Response(JSON.stringify(baseSharedBrief), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('Not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await user.click(screen.getByRole('button', { name: /create your project brief/i }));
    await user.click(screen.getByRole('button', { name: /load sample brief \(demo\)/i }));
    await user.click(screen.getAllByRole('button', { name: /continue to brief editor/i })[0]);

    // Create shareable review link
    await user.click(
      screen.getByRole('button', { name: /create shareable review link/i }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/shareable brief review link/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /copy share link/i }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock.mock.calls[0][0]).toContain(
      'briefId=brief_collab_01&token=tok_secret_123',
    );

    // Open Shared Review View
    await user.click(screen.getByRole('button', { name: /open review view/i }));

    await waitFor(() => {
      expect(screen.getByText('Shared Project Brief')).toBeInTheDocument();
    });
    expect(screen.getByText('Industry: Retail')).toBeInTheDocument();
    expect(screen.getByText(/no comments yet/i)).toBeInTheDocument();

    // Enter reviewer identity and submit a comment
    await user.type(screen.getByLabelText(/reviewer name/i), 'Sam Patel');
    await user.selectOptions(screen.getByLabelText(/^role$/i), 'Client');
    await user.type(
      screen.getByLabelText(/add review comment/i),
      'Please include UPI checkout details.',
    );
    await user.click(screen.getByRole('button', { name: /add comment/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Please include UPI checkout details.'),
      ).toBeInTheDocument();
    });

    // Request changes
    await user.type(
      screen.getByLabelText(/requested changes/i),
      'Add target launch date to overview.',
    );
    await user.click(screen.getByRole('button', { name: /request changes/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Add target launch date to overview.'),
      ).toBeInTheDocument();
      expect(screen.getAllByText('Changes Requested').length).toBeGreaterThan(0);
    });

    // Approve brief
    await user.type(
      screen.getByLabelText(/optional approval note/i),
      'Ready for Sprint 1!',
    );
    await user.click(screen.getByRole('button', { name: /approve brief/i }));

    await waitFor(() => {
      expect(screen.getByText('Final Brief Approved')).toBeInTheDocument();
      expect(screen.getByText(/approved by sam patel/i)).toBeInTheDocument();
    });

    // View revision history snapshot
    expect(screen.getByText('Revision History')).toBeInTheDocument();
    expect(screen.getByText('1 revision')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /view snapshot/i }));
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('loads a shared brief directly from URL query parameters and shows clear error states on invalid token', async () => {
    window.history.replaceState(
      null,
      '',
      '/?briefId=brief_url_99&token=bad_token',
    );

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'INVALID_SHARE_TOKEN',
              message: 'Invalid share token for this brief.',
            },
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Unable to Open Shared Brief')).toBeInTheDocument();
    });
    expect(
      screen.getByText('Invalid share token for this brief.'),
    ).toBeInTheDocument();

    // Reset URL so other tests are unaffected
    window.history.replaceState(null, '', '/');
  });
});
