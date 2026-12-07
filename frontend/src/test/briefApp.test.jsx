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
});
