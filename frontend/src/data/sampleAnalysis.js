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
  industry: 'retail',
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
  conflicts: [
    {
      id: 'conflict-1',
      requirement_a: 'Full online product purchasing storefront',
      requirement_b: 'Accelerated launch expectation ("completed soon")',
      explanation:
        'Delivering an end-to-end storefront with catalog, cart, payment gateway integration, and order handling typically conflicts with an unscheduled rapid launch unless v1 scope is phased into an MVP.',
      severity: 'medium',
      clarification_question:
        'If your target launch date is tight, would you prefer a phased MVP storefront first and defer advanced catalog or account features?',
      evidence_quote_a: 'where customers can buy products',
      evidence_quote_a_verified: true,
      evidence_quote_b: 'be completed soon',
      evidence_quote_b_verified: true,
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

export const SAMPLE_BY_INDUSTRY = {
  retail: SAMPLE_ANALYSIS_RESULT,
  healthcare: {
    analysisId: 'sample-healthcare-001',
    analyzedAt: '2026-12-05T06:30:00.000Z',
    industry: 'healthcare',
    isSampleData: true,
    sampleNotice:
      'Sample demonstration data (Healthcare) — connect the backend POST /api/analyze endpoint for live AI analysis.',
    originalRequest:
      'We need a patient portal and appointment booking web app for doctors and patients without requiring patient logins, while letting patients view their medical records securely.',
    confirmedRequirements: [
      {
        id: 'conf-1',
        title: 'Patient portal and appointment booking web app',
        explanation:
          'The client explicitly specifies a web application combining a patient portal and appointment booking.',
        evidenceQuote: 'patient portal and appointment booking web app',
      },
      {
        id: 'conf-2',
        title: 'Doctor and patient user groups',
        explanation:
          'Both doctors and patients are explicitly identified as users of the clinic portal.',
        evidenceQuote: 'for doctors and patients',
      },
    ],
    unclearRequirements: [
      {
        id: 'unc-1',
        title: 'Security expectations ("securely")',
        explanation:
          '"Securely" does not specify authentication controls, MFA, encryption standards, or audit logging needs.',
        evidenceQuote: 'securely',
      },
    ],
    missingDecisions: [
      {
        id: 'miss-1',
        title: 'Patient data privacy & regulatory compliance scope',
        explanation:
          'Applicable healthcare data-handling standards (such as HIPAA, DISHA, or GDPR), consent flows, and retention rules are not stated.',
        impact: 'High — shapes storage, logging, and access architecture.',
        evidenceQuote: null,
      },
      {
        id: 'miss-2',
        title: 'Role-based access control & clinical workflow rules',
        explanation:
          'Permissions for receptionists, nurses, doctors, and patients—plus EHR/calendar sync—are not defined.',
        impact: 'High — determines permission model and scheduling logic.',
        evidenceQuote: null,
      },
    ],
    conflicts: [
      {
        id: 'conflict-1',
        requirement_a: 'No patient login required for portal access',
        requirement_b: 'Securely viewing personal medical records',
        explanation:
          'Skipping patient authentication conflicts with protecting sensitive medical records and enforcing patient-level access control and privacy safeguards.',
        severity: 'high',
        clarification_question:
          'Would you like guest/no-login access limited to general appointment inquiries while requiring verified patient login for medical records?',
        evidence_quote_a: 'without requiring patient logins',
        evidence_quote_a_verified: true,
        evidence_quote_b: 'view their medical records securely',
        evidence_quote_b_verified: true,
      },
    ],
    projectBrief: {
      title: 'Clinic Patient Portal — Preliminary Project Brief',
      summary:
        'Build a web-based patient portal and appointment booking application for doctors and patients, pending confirmation of access roles, clinical scheduling rules, and patient privacy requirements.',
      confirmedScope: [
        'Web-based clinic patient portal',
        'Appointment booking workflow for doctors and patients',
      ],
      pendingClarifications: [
        'Concrete security, MFA, and audit logging expectations ("secure")',
        'Role permissions across clinicians, staff, and patients',
        'Applicable patient data privacy and compliance requirements',
      ],
      assumptionsAndRisks: [
        'Compliance risk: Privacy controls and EHR integration requirements must be finalized before architecture sign-off.',
      ],
    },
    deliverables: [
      {
        id: 'del-1',
        title: 'Clinical Workflow & Privacy Sign-off',
        description:
          'Confirm appointment states, role permissions, and patient data privacy requirements.',
        category: 'Planning',
        completed: false,
      },
      {
        id: 'del-2',
        title: 'Role-Based Access & Appointment Booking MVP',
        description:
          'Implement separate doctor/patient portals, booking flows, and secure session controls.',
        category: 'Backend',
        completed: false,
      },
    ],
    clientQuestions: [
      {
        id: 'q-1',
        group: 'Patient Privacy & Compliance',
        question:
          'Which healthcare privacy standards or consent policies must this portal satisfy in your target region?',
      },
      {
        id: 'q-2',
        group: 'Clinical Workflows',
        question:
          'Do appointments need to sync with an existing EHR/EMR system, or will schedules be managed inside this portal?',
      },
      {
        id: 'q-3',
        group: 'Roles & Access Control',
        question:
          'Beyond doctors and patients, do clinic staff or administrators need separate views and permissions?',
      },
    ],
  },
  education: {
    analysisId: 'sample-education-001',
    analyzedAt: '2026-12-05T06:30:00.000Z',
    industry: 'education',
    isSampleData: true,
    sampleNotice:
      'Sample demonstration data (Education) — connect the backend POST /api/analyze endpoint for live AI analysis.',
    originalRequest:
      'We want an online learning portal where teachers can upload courses and track student attendance and quiz scores, with open public access without user accounts. It should work well on mobile.',
    confirmedRequirements: [
      {
        id: 'conf-1',
        title: 'Online learning portal with course uploads',
        explanation:
          'Teachers must be able to upload course content to an online learning portal.',
        evidenceQuote: 'online learning portal where teachers can upload courses',
      },
      {
        id: 'conf-2',
        title: 'Student attendance and quiz score tracking',
        explanation:
          'The system must track both student attendance and quiz scores.',
        evidenceQuote: 'track student attendance and quiz scores',
      },
    ],
    unclearRequirements: [
      {
        id: 'unc-1',
        title: 'Mobile experience expectations ("work well on mobile")',
        explanation:
          'It is unclear whether responsive web design is sufficient or offline/native mobile capabilities are expected.',
        evidenceQuote: 'work well on mobile',
      },
    ],
    missingDecisions: [
      {
        id: 'miss-1',
        title: 'User role hierarchy & enrollment management',
        explanation:
          'Permissions for admins, teachers, students, and guardians—and how students enroll in courses—are unspecified.',
        impact: 'High — governs authentication and course visibility.',
        evidenceQuote: null,
      },
      {
        id: 'miss-2',
        title: 'Student data privacy & assessment rules',
        explanation:
          'Age-consent policies, academic record retention, and quiz retakes/grading rubrics are not defined.',
        impact: 'Medium — affects data governance and grading logic.',
        evidenceQuote: null,
      },
    ],
    conflicts: [
      {
        id: 'conflict-1',
        requirement_a: 'Open public access without user accounts',
        requirement_b: 'Track individual student attendance and quiz scores',
        explanation:
          'Attributing attendance and quiz scores to specific students—and protecting student academic privacy—requires authenticated student/teacher identities rather than completely accountless public access.',
        severity: 'high',
        clarification_question:
          'Should public visitors only browse course previews while enrolled students and teachers sign in for attendance and quiz tracking?',
        evidence_quote_a: 'open public access without user accounts',
        evidence_quote_a_verified: true,
        evidence_quote_b: 'track student attendance and quiz scores',
        evidence_quote_b_verified: true,
      },
    ],
    projectBrief: {
      title: 'Online Learning Portal — Preliminary Project Brief',
      summary:
        'Develop a mobile-friendly learning portal enabling teachers to upload courses and track attendance and quiz scores, pending role permissions and student privacy definitions.',
      confirmedScope: [
        'Online learning portal for course uploads',
        'Attendance and quiz score tracking',
      ],
      pendingClarifications: [
        'Responsive web vs. native mobile expectations',
        'Student, teacher, and administrator permissions',
        'Student data privacy and assessment grading rules',
      ],
      assumptionsAndRisks: [
        'Scope risk: Video hosting limits and live vs. async quiz workflows need confirmation before estimation.',
      ],
    },
    deliverables: [
      {
        id: 'del-1',
        title: 'Roles & Curriculum Workflow Sign-off',
        description:
          'Define teacher/student permissions, course formats, and attendance/quiz rules.',
        category: 'Planning',
        completed: false,
      },
      {
        id: 'del-2',
        title: 'Course Portal, Attendance & Quiz Module',
        description:
          'Build responsive course delivery, attendance tracking, and assessment scoring.',
        category: 'Frontend',
        completed: false,
      },
    ],
    clientQuestions: [
      {
        id: 'q-1',
        group: 'User Roles',
        question:
          'Will administrators or parents/guardians also need accounts alongside teachers and students?',
      },
      {
        id: 'q-2',
        group: 'Courses & Assessment',
        question:
          'What course file formats (video, PDF, slides) should be supported, and are quizzes timed or auto-graded?',
      },
      {
        id: 'q-3',
        group: 'Student Privacy',
        question:
          'Are there student age-group or privacy rules (such as FERPA or parental consent) the platform must support?',
      },
    ],
  },
  finance: {
    analysisId: 'sample-finance-001',
    analyzedAt: '2026-12-05T06:30:00.000Z',
    industry: 'finance',
    isSampleData: true,
    sampleNotice:
      'Sample demonstration data (Finance) — connect the backend POST /api/analyze endpoint for live AI analysis.',
    originalRequest:
      'We need a digital wallet and transaction tracking web platform for small businesses with instant anonymous transfers and detailed audit reports. It must be fast, reliable, and compliant.',
    confirmedRequirements: [
      {
        id: 'conf-1',
        title: 'Digital wallet and transaction tracking web platform',
        explanation:
          'The client requests a web platform featuring digital wallet and transaction tracking capabilities.',
        evidenceQuote: 'digital wallet and transaction tracking web platform',
      },
      {
        id: 'conf-2',
        title: 'Small business target audience',
        explanation:
          'The platform is explicitly intended for small business users.',
        evidenceQuote: 'for small businesses',
      },
    ],
    unclearRequirements: [
      {
        id: 'unc-1',
        title: 'Performance, uptime & compliance targets ("fast, reliable, and compliant")',
        explanation:
          'No concrete latency SLAs, uptime targets, or specific compliance frameworks are named.',
        evidenceQuote: 'fast, reliable, and compliant',
      },
    ],
    missingDecisions: [
      {
        id: 'miss-1',
        title: 'Account security, MFA & role approvals',
        explanation:
          'Authentication controls, multi-factor verification, and multi-user approval limits for business accounts are not specified.',
        impact: 'High — essential for protecting business wallet actions.',
        evidenceQuote: null,
      },
      {
        id: 'miss-2',
        title: 'Auditability, ledger rules & payment rail integration',
        explanation:
          'Supported currencies, settlement rails, reversal handling, and audit trail retention are unstated.',
        impact: 'High — defines core transaction architecture and compliance scope.',
        evidenceQuote: null,
      },
    ],
    conflicts: [
      {
        id: 'conflict-1',
        requirement_a: 'Instant anonymous wallet transfers',
        requirement_b: 'Detailed audit reports and financial compliance',
        explanation:
          'Anonymous transfers without sender/recipient identity verification directly compete with transaction traceability, audit reporting, and typical financial compliance controls.',
        severity: 'high',
        clarification_question:
          'Should wallet transfers require verified business identities for audit trails, or is pseudonymity limited to external display while internal records remain verified?',
        evidence_quote_a: 'instant anonymous transfers',
        evidence_quote_a_verified: true,
        evidence_quote_b: 'detailed audit reports',
        evidence_quote_b_verified: true,
      },
      {
        id: 'conflict-2',
        requirement_a: 'Low-latency instant transfer experience ("fast")',
        requirement_b: 'Business audit and compliance verification checks',
        explanation:
          'Real-time transfer speed can introduce minor UX trade-offs if multi-step security checks, KYC verification, or maker-checker approvals are required for small business transactions.',
        severity: 'low',
        clarification_question:
          'Which transaction thresholds or user actions can execute immediately versus requiring secondary approval checks?',
        evidence_quote_a: 'fast, reliable, and compliant',
        evidence_quote_a_verified: true,
        evidence_quote_b: 'for small businesses',
        evidence_quote_b_verified: true,
      },
    ],
    projectBrief: {
      title: 'Business Digital Wallet — Preliminary Project Brief',
      summary:
        'Build a web-based digital wallet and transaction tracking platform for small businesses, contingent on confirming payment rails, account security controls, and audit/compliance requirements.',
      confirmedScope: [
        'Web-based digital wallet and transaction tracking platform',
        'Tailored for small business accounts',
      ],
      pendingClarifications: [
        'Specific compliance standards and target jurisdictions ("compliant")',
        'Account security, MFA, and transaction approval rules',
        'Supported currencies, ledger reconciliation, and audit log retention',
      ],
      assumptionsAndRisks: [
        'Regulatory & security risk: Payment rail partners and KYC/audit requirements must be confirmed prior to implementation.',
      ],
    },
    deliverables: [
      {
        id: 'del-1',
        title: 'Transaction, Security & Compliance Scope Sign-off',
        description:
          'Lock supported currencies, MFA/approval flows, and audit logging requirements.',
        category: 'Planning',
        completed: false,
      },
      {
        id: 'del-2',
        title: 'Wallet Ledger & Audit Trail Implementation',
        description:
          'Implement transaction tracking, role-based account security, and immutable audit logs.',
        category: 'Backend',
        completed: false,
      },
    ],
    clientQuestions: [
      {
        id: 'q-1',
        group: 'Transaction Workflows',
        question:
          'Which currencies and funding/payout rails should the wallet support, and how should failed or reversed transactions be handled?',
      },
      {
        id: 'q-2',
        group: 'Account Security',
        question:
          'What authentication and authorization controls (e.g., MFA, maker-checker approvals, spending limits) are required for business users?',
      },
      {
        id: 'q-3',
        group: 'Auditability & Compliance',
        question:
          'Which compliance standards (such as KYC/KYB, PCI-DSS, or local financial audit rules) apply to your launch region?',
      },
    ],
  },
};

export function getSampleClientRequest(industry = 'retail') {
  const entry = SAMPLE_BY_INDUSTRY[industry] || SAMPLE_ANALYSIS_RESULT;
  return entry.originalRequest;
}

export function getSampleAnalysisByIndustry(industry = 'retail') {
  return SAMPLE_BY_INDUSTRY[industry] || SAMPLE_ANALYSIS_RESULT;
}
