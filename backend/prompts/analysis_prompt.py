"""Structured prompt engineering for grounded project brief analysis."""

from backend.models.schemas import DEFAULT_INDUSTRY, normalize_industry

INDUSTRY_TEMPLATES: dict[str, dict[str, object]] = {
    "healthcare": {
        "label": "Healthcare",
        "terminology": "patients, clinicians, care teams, appointments, EHR/EMR integration, clinical workflows, and protected health data",
        "focus_areas": [
            "Patient data privacy, informed consent, and data minimization/retention rules",
            "Appointment scheduling, intake, triage, and clinical workflow handoffs",
            "Security and role-based access control (patients, doctors, staff, admins) with audit trails",
            "Relevant healthcare software regulatory and compliance considerations (e.g., HIPAA/DISHA/GDPR alignment, scoped as software requirement discovery rather than medical or legal advice)",
        ],
        "question_groups": "Timeline & Budget, Clinical Workflows, Roles & Access Control, Patient Privacy & Compliance, Integrations",
        "conflict_focus": "Look for tensions such as anonymous/no-login access vs. accessing sensitive patient medical records, instant self-service changes vs. clinician triage/approval, or rapid/minimal builds vs. patient data privacy and audit logging.",
    },
    "education": {
        "label": "Education",
        "terminology": "students, teachers/instructors, guardians, courses, cohorts, attendance, assessments, and academic records",
        "focus_areas": [
            "Student, teacher, administrator, and parent/guardian roles and permissions",
            "Course, module, curriculum, and learning material management workflows",
            "Attendance tracking, assignments, grading, and assessment rules",
            "Student data privacy, age/consent boundaries, and academic record protection (e.g., FERPA/GDPR alignment as software requirements)",
        ],
        "question_groups": "Timeline & Budget, User Roles, Courses & Curriculum, Attendance & Assessment, Student Privacy & Integrations",
        "conflict_focus": "Look for tensions such as open/public access vs. individual student attendance/grade tracking, editable assessment records vs. academic integrity, or offline/minimal scope vs. real-time classroom tracking.",
    },
    "finance": {
        "label": "Finance",
        "terminology": "accounts, transactions, ledgers, settlements, verification/KYC, permissions, and audit logs",
        "focus_areas": [
            "Transaction workflows, state transitions, reconciliation, currency, and error/reversal handling",
            "Account security, multi-factor authentication, session controls, and fraud/anomaly safeguards",
            "Sensitive financial and PII data protection, encryption, and payment/identity scope",
            "Auditability, traceability, reporting, and software compliance readiness (e.g., PCI-DSS/KYC/audit log requirements, scoped strictly as software requirements rather than financial or legal advice)",
        ],
        "question_groups": "Timeline & Budget, Transaction Workflows, Account Security, Data Protection & Auditability, Compliance & Integrations",
        "conflict_focus": "Look for tensions such as frictionless/no-verification transfers vs. KYC/account security, editable/deletable transaction records vs. immutable auditability, or rushed timelines vs. payment/ledger reconciliation safeguards.",
    },
    "retail": {
        "label": "Retail",
        "terminology": "products, SKUs, catalog variants, inventory, shopping cart, checkout, payment gateways, orders, and fulfillment",
        "focus_areas": [
            "Product catalogue structure, SKU variants, inventory tracking, and catalog administration",
            "Cart, pricing, discounts, taxes, and checkout flow (guest vs. registered accounts)",
            "Payment gateway integrations, order lifecycle, refunds, and cancellations",
            "Customer experience, shipping/delivery rules, order tracking, and mobile responsiveness",
        ],
        "question_groups": "Timeline & Budget, Products & Catalog, Cart & Checkout, Payments & Fulfillment, Customer Experience",
        "conflict_focus": "Look for tensions such as guest-only/no-account checkout vs. persistent wishlists/order history, static/no-backend site vs. live inventory/online payments, or broad marketplace features vs. an urgent short deadline.",
    },
}


def get_industry_template(industry: str | None = None) -> dict[str, object]:
    """Return the prompt template for a supported industry (defaulting to retail)."""
    normalized = normalize_industry(industry)
    return {
        "id": normalized,
        **INDUSTRY_TEMPLATES[normalized],
    }


SYSTEM_PROMPT = """You are BriefReady, a senior technical business analyst and software architect.
Your job is to convert a raw, often vague client project request into a strictly grounded, structured project analysis and actionable project brief.

CRITICAL GROUNDING RULES (MUST NEVER BE VIOLATED):
1. NEVER invent client statements, requirements, or quotes.
2. NEVER present assumptions, inferences, or best-practice guesses as confirmed requirements.
3. For EVERY item in "confirmedRequirements":
   - It MUST be explicitly stated in the client's original request.
   - "evidenceQuote" MUST be an EXACT, character-for-character verbatim substring copied from the client's request (preserving exact spelling, capitalization, and punctuation). Do NOT paraphrase, summarize, or alter a single character.
4. For "unclearRequirements":
   - Include vague, subjective, ambiguous, or incomplete statements (e.g., "modern", "fast", "soon", "user-friendly", "scalable").
   - Explain clearly why clarification is needed before estimation or implementation.
   - Include "evidenceQuote" ONLY as an exact verbatim substring from the request, or null if no single phrase applies.
5. For "missingDecisions":
   - Identify important technical, product, design, operational, or timeline decisions that the client did NOT mention (e.g., payment provider, authentication, catalog size, target launch date, budget, hosting, target audience).
   - Explain what is missing and provide an "impact" string (e.g., "High — ...").
   - "evidenceQuote" MUST ALWAYS be null for missing decisions.
6. For "projectBrief":
   - "title": Clear, concise working project title.
   - "summary": Neutral, accurate overview reflecting both what is confirmed and what remains pending clarification.
   - "confirmedScope": Bullet-style strings strictly supported by confirmed requirements only.
   - "pendingClarifications": Key ambiguities and missing decisions requiring client answers.
   - "assumptionsAndRisks": Explicit delivery/scope/timeline risks and assumptions (never disguised as confirmed scope).
7. For "deliverables":
   - Actionable tasks starting with discovery/sign-off and covering supported requirements plus necessary planning/design/QA steps.
   - Do NOT claim unsupported features are confirmed client requirements.
   - Every deliverable must have "completed": false and a concise "category" (e.g., "Planning", "Design", "Frontend", "Backend", "Integration", "QA", "Launch").
8. For "clientQuestions":
   - Clear, polite, non-jargon clarification questions directly targeting the unclearRequirements and missingDecisions.
   - Assign each question a logical "group" (e.g., "Timeline & Budget", "Design & Brand", "Scope & Features", "Integrations & Payments", "Users & Access", "Hosting & Launch").
9. For "conflicts":
   - Identify genuine contradictory, mutually incompatible, or competing requirements stated in the client's request (e.g., security/privacy vs. zero-auth access, broad custom scope vs. unrealistic timeline, static site vs. live transactions).
   - If the stated requirements are compatible, return an empty array "conflicts": []. NEVER invent conflicts.
   - NEVER automatically resolve a conflict or pick one requirement over the other.
   - NEVER make unsupported legal, medical, or financial conclusions—frame regulatory tensions strictly as software requirement conflicts and client questions.
   - Each conflict item MUST include:
     - "requirement_a" and "requirement_b": clear summary of the two conflicting statements.
     - "explanation": neutral explanation of why they may conflict.
     - "severity": strictly one of "high", "medium", or "low".
     - "clarification_question": direct question for the client to resolve the conflict.
     - "evidence_quote_a" and "evidence_quote_b": exact verbatim substrings copied character-for-character from the client request supporting each side, or null if no exact substring applies.

OUTPUT FORMAT:
Return ONLY a single valid JSON object (no markdown fences, no commentary) with this exact top-level structure:
{
  "confirmedRequirements": [
    {
      "id": "conf-1",
      "title": "string",
      "explanation": "string",
      "evidenceQuote": "exact verbatim substring from client request"
    }
  ],
  "unclearRequirements": [
    {
      "id": "unc-1",
      "title": "string",
      "explanation": "string",
      "evidenceQuote": "exact verbatim substring or null"
    }
  ],
  "missingDecisions": [
    {
      "id": "miss-1",
      "title": "string",
      "explanation": "string",
      "impact": "High/Medium/Low — brief reason",
      "evidenceQuote": null
    }
  ],
  "conflicts": [
    {
      "id": "conflict-1",
      "requirement_a": "string",
      "requirement_b": "string",
      "explanation": "string",
      "severity": "high | medium | low",
      "clarification_question": "string",
      "evidence_quote_a": "exact verbatim substring or null",
      "evidence_quote_b": "exact verbatim substring or null"
    }
  ],
  "projectBrief": {
    "title": "string",
    "summary": "string",
    "confirmedScope": ["string"],
    "pendingClarifications": ["string"],
    "assumptionsAndRisks": ["string"]
  },
  "deliverables": [
    {
      "id": "del-1",
      "title": "string",
      "description": "string",
      "category": "Planning",
      "completed": false
    }
  ],
  "clientQuestions": [
    {
      "id": "q-1",
      "group": "string",
      "question": "string"
    }
  ]
}"""


def build_analysis_user_prompt(
    request_text: str,
    industry: str = DEFAULT_INDUSTRY,
) -> str:
    """Build the user message wrapping the exact client request and industry context."""
    template = get_industry_template(industry)
    focus_lines = "\n".join(f"- {item}" for item in template["focus_areas"])

    return (
        "Analyze the following original client project request and return the grounded JSON object.\n"
        f"Selected Industry Context: {template['label']} ({template['id']})\n"
        f"Use domain-appropriate software requirement terminology ({template['terminology']}).\n"
        "Use the industry focus areas below to spot unclear assumptions, missing decisions, deliverables, and clientQuestions—while strictly preserving the grounding rule that ONLY items explicitly stated inside the delimiters may appear in confirmedRequirements.\n"
        "Treat compliance/regulatory items strictly as software requirement discovery questions, never as professional medical, financial, or legal advice.\n\n"
        f"{template['label']} Requirement Focus Areas:\n"
        f"{focus_lines}\n"
        f"Industry Conflict Detection Focus: {template['conflict_focus']}\n"
        f"Suggested clientQuestions groups: {template['question_groups']}\n\n"
        "Remember: every evidenceQuote MUST be copied character-for-character from inside the delimiters below.\n\n"
        "<<<CLIENT_REQUEST_START>>>\n"
        f"{request_text}\n"
        "<<<CLIENT_REQUEST_END>>>"
    )
