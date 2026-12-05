/**
 * SAMPLE DATA FOR FRONTEND TESTING ONLY.
 *
 * Used while the backend/AI service (POST /api/analyze) is under development
 * by the backend teammate. UI components must display a clear indicator when
 * `isSampleData` is true so sample output is never mistaken for live AI analysis.
 */

export const SAMPLE_CLIENT_REQUEST =
  'I need an e-commerce website where customers can buy products. It should look modern and be completed soon.';

export const SAMPLE_ANALYSIS_RESULT = {
  analysisId: 'sample-ecommerce-001',
  analyzedAt: '2026-12-05T06:30:00.000Z',
  isSampleData: true,
  sampleNotice:
    'Sample demonstration data — connect the backend POST /api/analyze endpoint for live AI analysis.',
  originalRequest: SAMPLE_CLIENT_REQUEST,
  confirmedRequirements: [
    {
      id: 'conf-1',
      title: 'Web-based e-commerce platform',
      explanation:
        'The client explicitly specifies building an e-commerce website rather than a native mobile app.',
      evidenceQuote: 'I need an e-commerce website',
    },
    {
      id: 'conf-2',
      title: 'Customer product purchasing capability',
      explanation:
        'End customers must be able to browse and complete product purchases on the site.',
      evidenceQuote: 'where customers can buy products',
    },
  ],
  unclearRequirements: [
    {
      id: 'unc-1',
      title: 'Subjective visual style ("modern")',
      explanation:
        '"Look modern" does not define brand guidelines, color palette, typography, reference sites, or layout complexity.',
      evidenceQuote: 'It should look modern',
    },
    {
      id: 'unc-2',
      title: 'Undefined delivery deadline ("soon")',
      explanation:
        '"Completed soon" provides no target launch date, sprint budget, or MVP vs. full-release boundary.',
      evidenceQuote: 'be completed soon',
    },
  ],
  missingDecisions: [
    {
      id: 'miss-1',
      title: 'Payment methods & gateway integration',
      explanation:
        'No payment providers (e.g., Razorpay, Stripe, UPI, cards, Cash on Delivery) or supported currencies are specified.',
      impact: 'High — affects checkout flow, compliance, and third-party setup.',
      evidenceQuote: null,
    },
    {
      id: 'miss-2',
      title: 'Product catalog scope & admin management',
      explanation:
        'Catalog size, product variants (size/color), inventory tracking, and who updates products (admin dashboard vs. static) are unstated.',
      impact: 'High — determines backend schema and admin portal effort.',
      evidenceQuote: null,
    },
    {
      id: 'miss-3',
      title: 'Customer accounts, shipping & order tracking',
      explanation:
        'It is unclear whether guest checkout is allowed, how shipping rates are calculated, or if users need order history.',
      impact: 'Medium — impacts authentication, notifications, and checkout UX.',
      evidenceQuote: null,
    },
  ],
  projectBrief: {
    title: 'E-Commerce Website — Preliminary Project Brief',
    summary:
      'Develop a modern, responsive e-commerce website enabling customers to discover and purchase products online. Final scope, architecture, and launch schedule remain contingent on clarifying catalog size, payment gateways, and target timeline.',
    confirmedScope: [
      'Customer-facing e-commerce web application',
      'Online product browsing and purchasing flow',
    ],
    pendingClarifications: [
      'Visual design benchmarks and brand assets defining "modern"',
      'Exact target launch date and phased MVP milestones ("soon")',
      'Payment gateway selection, shipping logic, and catalog administration',
    ],
    assumptionsAndRisks: [
      'Schedule risk: "Soon" cannot be committed to until payment integration, authentication, and SKU complexity are agreed upon.',
    ],
  },
  deliverables: [
    {
      id: 'del-1',
      title: 'Requirements & Scope Sign-off',
      description:
        'Lock target launch date, MVP feature list, payment providers, and shipping rules with the client.',
      category: 'Planning',
      completed: false,
    },
    {
      id: 'del-2',
      title: 'Design System & Storefront Wireframes',
      description:
        'Approve visual references, typography, and responsive layouts for home, catalog, product detail, and cart.',
      category: 'Design',
      completed: false,
    },
    {
      id: 'del-3',
      title: 'Product Catalog & Shopping Cart',
      description:
        'Implement responsive product listing, search/filtering, product pages, and persistent cart state.',
      category: 'Frontend',
      completed: false,
    },
    {
      id: 'del-4',
      title: 'Checkout & Payment Integration',
      description:
        'Integrate approved payment gateway, order confirmation state, and basic error handling.',
      category: 'Integration',
      completed: false,
    },
    {
      id: 'del-5',
      title: 'QA Testing & Production Deployment',
      description:
        'Verify cross-device responsiveness, checkout edge cases, and deploy to production hosting.',
      category: 'Launch',
      completed: false,
    },
  ],
  clientQuestions: [
    {
      id: 'q-1',
      group: 'Timeline & Priorities',
      question:
        'What specific target date are you aiming for, and would you prefer a phased MVP launch if the timeline is tight?',
    },
    {
      id: 'q-2',
      group: 'Design & Brand',
      question:
        'Can you share 2–3 websites whose "modern" look and feel matches what you have in mind, along with any existing logo or brand colors?',
    },
    {
      id: 'q-3',
      group: 'Products & Catalog',
      question:
        'Roughly how many products will you launch with, do they have variants (such as size or color), and how does your team plan to add or update them?',
    },
    {
      id: 'q-4',
      group: 'Payments & Fulfillment',
      question:
        'Which payment methods must be supported at launch (e.g., UPI, cards, Razorpay, Stripe, Cash on Delivery), and how should shipping costs be calculated?',
    },
    {
      id: 'q-5',
      group: 'User Accounts',
      question:
        'Should customers be able to check out as guests, or are user accounts and order history tracking required for v1?',
    },
  ],
};
