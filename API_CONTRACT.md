# BriefReady API Contract (`POST /api/analyze`)

This document defines the HTTP JSON contract between the **BriefReady React frontend** and the **backend/AI service**.

- **Base URL (configurable in frontend via `VITE_API_BASE_URL`):**
  - Local development with Vite proxy: `""` (relative `/api/analyze` proxied to `http://localhost:8000`)
  - Direct local backend URL: `http://localhost:8000`
- **Content-Type:** `application/json`

---

## 1. Analyze Client Project Request

### Endpoint
`POST /api/analyze`

### Request Body
```json
{
  "requestText": "I need an e-commerce website where customers can buy products. It should look modern and be completed soon.",
  "industry": "retail"
}
```

Example Healthcare request:
```json
{
  "requestText": "We need a patient portal and appointment booking web app for doctors and patients.",
  "industry": "healthcare"
}
```

| Field | Type | Required | Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `requestText` | `string` | Yes | Trimmed length `>= 10` and `<= 10000` chars | Raw client project request text pasted by the user. |
| `industry` | `string` | Optional | One of `healthcare`, `education`, `finance`, `retail` (case-insensitive; defaults to `retail` when omitted or `null`). | Target industry context used to tailor requirement focus, terminology, and clarification questions. Invalid strings return `400 INVALID_INPUT`. |

### Supported Industries & Requirement Focus

| Value | Label | Requirement Analysis Focus (Software Discovery Only — Not Professional Medical/Financial/Legal Advice) |
| :--- | :--- | :--- |
| `healthcare` | Healthcare | Patient data privacy, appointment & clinical workflows, role-based access control, relevant regulatory considerations. |
| `education` | Education | Student & teacher roles, course & learning management, attendance & assessment, student data privacy. |
| `finance` | Finance | Transaction workflows, account security, sensitive data protection, auditability & compliance requirements. |
| `retail` | Retail | Product catalogue & inventory, cart & checkout, payments & orders, customer experience & delivery. |

---

### Success Response (`200 OK`)

> **Important Grounding Rule:**
> - Never invent client statements.
> - `evidenceQuote` must be an exact substring/quote from `requestText` when available (or `null` if no direct quote applies).
> - Do not classify assumptions or unstated features as `confirmedRequirements` — place them in `unclearRequirements` or `missingDecisions`.

```json
{
  "analysisId": "brief_20261205_001",
  "analyzedAt": "2026-12-05T06:30:00Z",
  "industry": "retail",
  "originalRequest": "I need an e-commerce website where customers can buy products. It should look modern and be completed soon.",
  "confirmedRequirements": [
    {
      "id": "conf-1",
      "title": "E-commerce web application",
      "explanation": "The client explicitly asks for an online storefront delivered as a website.",
      "evidenceQuote": "I need an e-commerce website"
    },
    {
      "id": "conf-2",
      "title": "Customer product purchasing flow",
      "explanation": "End users must be able to browse and purchase products through the site.",
      "evidenceQuote": "where customers can buy products"
    }
  ],
  "unclearRequirements": [
    {
      "id": "unc-1",
      "title": "Visual design direction ('modern')",
      "explanation": "'Modern' is subjective and does not specify brand colors, layout references, dark/light mode, or accessibility targets.",
      "evidenceQuote": "It should look modern"
    },
    {
      "id": "unc-2",
      "title": "Delivery timeline ('soon')",
      "explanation": "'Soon' has no target launch date, milestone cadence, or phased MVP expectation.",
      "evidenceQuote": "be completed soon"
    }
  ],
  "missingDecisions": [
    {
      "id": "miss-1",
      "title": "Payment gateway & checkout methods",
      "explanation": "No payment providers (e.g., Razorpay, Stripe, UPI, cards, Cash on Delivery) or currency requirements are mentioned.",
      "impact": "High — directly determines checkout architecture, compliance, and timeline.",
      "evidenceQuote": null
    },
    {
      "id": "miss-2",
      "title": "Product catalog size & inventory management",
      "explanation": "It is unknown how many SKUs exist, whether products have variants (size/color), and who manages catalog updates.",
      "impact": "High — determines database schema and whether an admin CMS/dashboard is required.",
      "evidenceQuote": null
    }
  ],
  "conflicts": [
    {
      "id": "conflict-1",
      "requirement_a": "Full online product purchasing storefront",
      "requirement_b": "Accelerated launch expectation ('completed soon')",
      "explanation": "Delivering an end-to-end storefront with catalog, cart, payment gateway integration, and order handling typically conflicts with an unscheduled rapid launch unless v1 scope is phased into an MVP.",
      "severity": "medium",
      "clarification_question": "If your target launch date is tight, would you prefer a phased MVP storefront first and defer advanced catalog or account features?",
      "evidence_quote_a": "where customers can buy products",
      "evidence_quote_a_verified": true,
      "evidence_quote_b": "be completed soon",
      "evidence_quote_b_verified": true
    }
  ],
  "projectBrief": {
    "title": "E-Commerce Website Project Brief",
    "summary": "Build a modern e-commerce web application enabling customers to browse and purchase products online, pending clarification on catalog scope, payment integrations, and target launch date.",
    "confirmedScope": [
      "Customer-facing e-commerce website",
      "Online product browsing and purchasing flow"
    ],
    "pendingClarifications": [
      "Definition of 'modern' visual design and brand guidelines",
      "Target launch date and MVP timeline ('completed soon')",
      "Supported payment methods, shipping rules, and admin catalog management"
    ],
    "assumptionsAndRisks": [
      "Timeline and budget cannot be finalized until payment, catalog size, and authentication requirements are confirmed."
    ]
  },
  "deliverables": [
    {
      "id": "del-1",
      "title": "Discovery & Requirements Sign-off",
      "description": "Confirm target launch date, payment gateways, and catalog structure with the client.",
      "category": "Planning",
      "completed": false
    },
    {
      "id": "del-2",
      "title": "UI/UX Wireframes & Visual Direction",
      "description": "Define modern storefront layout, product listing, product detail, and checkout screens.",
      "category": "Design",
      "completed": false
    }
  ],
  "clientQuestions": [
    {
      "id": "q-1",
      "group": "Timeline & Budget",
      "question": "What exact target date or week are you aiming to launch the first version?"
    },
    {
      "id": "q-2",
      "group": "Payments & Checkout",
      "question": "Which payment methods should customers be able to use (e.g., UPI, credit/debit cards, Stripe, Razorpay, Cash on Delivery)?"
    }
  ]
}
```

### Field Reference

| Top-level Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `analysisId` | `string` | Optional | Unique identifier generated by backend (frontend generates a fallback if omitted). |
| `analyzedAt` | `string` | Optional | ISO 8601 timestamp. |
| `industry` | `string` | Optional | Normalized industry identifier (`healthcare`, `education`, `finance`, or `retail`; defaults to `retail`). |
| `originalRequest` | `string` | Yes | Original client text used for evidence verification. |
| `confirmedRequirements` | `RequirementItem[]` | Yes | Explicitly stated requirements backed by `evidenceQuote`. |
| `unclearRequirements` | `RequirementItem[]` | Yes | Ambiguous or subjective statements needing definition. |
| `missingDecisions` | `MissingDecisionItem[]` | Yes | Critical technical/product decisions absent from the request. |
| `conflicts` | `ConflictItem[]` | Yes | Detected contradictions/incompatibilities (`[]` when requirements are compatible). |
| `projectBrief` | `ProjectBrief` | Yes | Structured editable brief sections. |
| `deliverables` | `DeliverableItem[]` | Yes | Actionable project deliverables (`completed` defaults to `false`). |
| `clientQuestions` | `ClientQuestionItem[]` | Yes | Clarification questions grouped by `group` (e.g., `"Scope & Catalog"`, `"Timeline & Budget"`). |
| `evidenceValidation` | `EvidenceValidationSummary` | Optional | Server-side programmatic quote verification counts (`totalConfirmedCandidates`, `verifiedConfirmedCount`, `rejectedConfirmedCount`, `unclearQuotesVerifiedCount`, `unclearQuotesClearedCount`, `missingEvidenceClearedCount`, `conflictsCount`, `conflictQuotesVerifiedCount`, `conflictQuotesClearedCount`, `allConfirmedVerified`). |

### `ConflictItem` Structure & Evidence Grounding

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Normalized identifier (e.g., `conflict-1`). |
| `requirement_a` | `string` | Yes | First conflicting requirement statement. |
| `requirement_b` | `string` | Yes | Second conflicting requirement statement. |
| `explanation` | `string` | Yes | Neutral explanation of why the two requirements may conflict. |
| `severity` | `"high" \| "medium" \| "low"` | Yes | Conflict severity level (`high`, `medium`, or `low`; unknown values normalize to `medium`). |
| `clarification_question` | `string` | Yes | Client-facing question to help resolve the conflict without auto-picking a side. |
| `evidence_quote_a` | `string \| null` | Optional | Verbatim substring from `originalRequest` supporting `requirement_a` (cleared to `null` if unverified). |
| `evidence_quote_a_verified` | `boolean` | Yes | `true` only when `evidence_quote_a` matches `originalRequest` verbatim. |
| `evidence_quote_b` | `string \| null` | Optional | Verbatim substring from `originalRequest` supporting `requirement_b` (cleared to `null` if unverified). |
| `evidence_quote_b_verified` | `boolean` | Yes | `true` only when `evidence_quote_b` matches `originalRequest` verbatim. |

> **Conflict Evidence Grounding:** Both `evidence_quote_a` and `evidence_quote_b` are checked programmatically on the backend against `originalRequest` (and re-verified in the frontend `EvidenceQuote` component). Any non-verbatim or paraphrased quote is cleared to `null` with `*_verified: false`. BriefReady flags potential conflicts neutrally and never automatically resolves them or makes unsupported medical, financial, or legal conclusions.

---

## 2. Health Check (`GET /api/health`)

Returns backend health and non-secret AI provider configuration status (`aiConfigured`, `aiProvider`, `model`, `environment`, `timestamp`). Never returns API keys or credentials.

---

## 3. Collaborative Brief Review & Approval

Shared briefs are persisted in SQLite (`DATABASE_PATH`) with comments and immutable revision snapshots. Every access route after creation requires a valid `shareToken` passed via `?token=<shareToken>` query parameter or `X-Share-Token` header.

### Review Statuses
- `Draft`
- `In Review`
- `Changes Requested`
- `Approved`

### Security & Authentication Limitations
- Shared links use **capability share-token access without user login or role-based permissions**.
- Tokens are generated with `secrets.token_urlsafe(24)` and stored as SHA-256 hashes verified with constant-time comparison (`hmac.compare_digest`).
- Anyone holding the link and token can view, comment, request changes, save revisions, or approve; reviewer names are self-reported.

### Endpoints

#### `POST /api/briefs` (`201 Created`)
Creates a persistent shared brief and records **Revision #1**.

Request body:
```json
{
  "title": "Clinic Patient Portal Brief",
  "summary": "Build a patient portal and appointment booking web app.",
  "confirmedText": "- Patient portal\n- Appointment booking",
  "unclearText": "- Exact MFA policy",
  "missingText": "- Audit log retention window",
  "originalRequest": "We need a patient portal and appointment booking web app.",
  "industry": "healthcare",
  "ownerName": "Priya Sharma",
  "reviewStatus": "In Review",
  "deliverables": [],
  "clientQuestions": [],
  "conflicts": []
}
```

Response (`201 Created`):
```json
{
  "brief": {
    "id": "brief_a1b2c3d4e5f6",
    "industry": "healthcare",
    "ownerName": "Priya Sharma",
    "reviewStatus": "In Review",
    "title": "Clinic Patient Portal Brief",
    "summary": "Build a patient portal and appointment booking web app.",
    "confirmedText": "- Patient portal\n- Appointment booking",
    "unclearText": "- Exact MFA policy",
    "missingText": "- Audit log retention window",
    "originalRequest": "We need a patient portal and appointment booking web app.",
    "deliverables": [],
    "clientQuestions": [],
    "conflicts": [],
    "currentRevisionNumber": 1,
    "approvedBy": null,
    "approvedAt": null,
    "createdAt": "2026-12-12T09:30:00Z",
    "updatedAt": "2026-12-12T09:30:00Z",
    "comments": [],
    "revisions": [
      {
        "id": "rev_1234567890",
        "briefId": "brief_a1b2c3d4e5f6",
        "revisionNumber": 1,
        "authorName": "Priya Sharma",
        "changeSummary": "Initial shared brief created",
        "reviewStatus": "In Review",
        "title": "Clinic Patient Portal Brief",
        "summary": "Build a patient portal and appointment booking web app.",
        "confirmedText": "- Patient portal\n- Appointment booking",
        "unclearText": "- Exact MFA policy",
        "missingText": "- Audit log retention window",
        "deliverables": [],
        "createdAt": "2026-12-12T09:30:00Z"
      }
    ]
  },
  "shareToken": "<generated-url-safe-token>",
  "sharePath": "/?briefId=brief_a1b2c3d4e5f6&token=<generated-url-safe-token>"
}
```

#### `GET /api/briefs/{brief_id}?token=...` (`200 OK`)
Returns the full `SharedBrief` (including comments and revision history). Returns `401 SHARE_TOKEN_REQUIRED` if missing token, `403 INVALID_SHARE_TOKEN` if token mismatches, or `404 BRIEF_NOT_FOUND` if the brief ID does not exist.

#### `POST /api/briefs/{brief_id}/comments?token=...` (`201 Created`)
Request: `{ "authorName": "Dr. Rao", "authorRole": "Client", "body": "Please clarify MFA onboarding." }` -> Returns updated `SharedBrief`.

#### `POST /api/briefs/{brief_id}/request-changes?token=...` (`200 OK`)
Request: `{ "authorName": "Dr. Rao", "authorRole": "Client", "reason": "Add target launch date." }` -> Records change request comment, updates `reviewStatus` to `"Changes Requested"`, and returns updated `SharedBrief`.

#### `POST /api/briefs/{brief_id}/approve?token=...` (`200 OK`)
Request: `{ "authorName": "Dr. Rao", "authorRole": "Client", "note": "Approved for Sprint 1." }` -> Sets `reviewStatus` to `"Approved"`, `approvedBy`, and `approvedAt`, records approval comment, and returns updated `SharedBrief`.

#### `GET /api/briefs/{brief_id}/revisions?token=...` (`200 OK`)
Returns `{ "briefId": "...", "currentRevisionNumber": 2, "revisions": [...] }`.

#### `POST /api/briefs/{brief_id}/revisions?token=...` (`201 Created`, also `PUT /api/briefs/{brief_id}?token=...` `200 OK`)
Saves an updated brief snapshot as the next revision while preserving all prior revisions (`Draft` stays `Draft`; `Changes Requested` / `Approved` transitions to `In Review`). Returns updated `SharedBrief`.

---

### Error Responses

| Status | When | Body |
| :--- | :--- | :--- |
| `400 Bad Request` | Missing, empty, too-short, or oversized `requestText` | `{ "error": { "code": "INVALID_INPUT", "message": "Please provide at least 10 characters describing the client request." } }` |
| `401 Unauthorized` | Missing share token on brief collaboration route | `{ "error": { "code": "SHARE_TOKEN_REQUIRED", "message": "A valid share token is required to access this brief." } }` |
| `403 Forbidden` | Invalid share token for requested brief | `{ "error": { "code": "INVALID_SHARE_TOKEN", "message": "Invalid share token for this brief." } }` |
| `404 Not Found` | Unknown brief ID or route | `{ "error": { "code": "BRIEF_NOT_FOUND", "message": "Shared brief not found." } }` |
| `413 Payload Too Large` | Request body exceeds `MAX_BODY_BYTES` | `{ "error": { "code": "PAYLOAD_TOO_LARGE", "message": "Request payload exceeds the allowed size limit." } }` |
| `422 Unprocessable Entity` | Input cannot be parsed/analyzed | `{ "error": { "code": "UNPROCESSABLE_REQUEST", "message": "Unable to extract requirements from the provided text." } }` |
| `429 Too Many Requests` | Rate limit or AI provider quota reached | `{ "error": { "code": "RATE_LIMITED", "message": "Too many analysis requests. Please wait a moment before trying again." } }` |
| `502` / `503` / `504` | AI configuration missing, invalid AI output, timeout, or upstream error | `{ "error": { "code": "ANALYSIS_FAILED", "message": "Analysis service is temporarily unavailable. Please try again." } }` |

---

## 3. Backend CORS & Local Integration Notes

If running the backend separately (e.g. FastAPI on `http://localhost:8000` or Express on `http://localhost:8000`):
1. Enable CORS for `http://localhost:5173` (Vite dev server) or expose `POST /api/analyze` on port `8000` so the Vite dev proxy forwards `/api/*` automatically.
2. Never return or require secret AI provider keys on the frontend.
