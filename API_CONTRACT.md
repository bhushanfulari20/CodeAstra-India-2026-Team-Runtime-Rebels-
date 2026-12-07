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
  "requestText": "I need an e-commerce website where customers can buy products. It should look modern and be completed soon."
}
```

| Field | Type | Required | Constraints | Description |
| :--- | :--- | :--- | :--- | :--- |
| `requestText` | `string` | Yes | Trimmed length `>= 10` and `<= 10000` chars | Raw client project request text pasted by the user. |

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
| `originalRequest` | `string` | Yes | Original client text used for evidence verification. |
| `confirmedRequirements` | `RequirementItem[]` | Yes | Explicitly stated requirements backed by `evidenceQuote`. |
| `unclearRequirements` | `RequirementItem[]` | Yes | Ambiguous or subjective statements needing definition. |
| `missingDecisions` | `MissingDecisionItem[]` | Yes | Critical technical/product decisions absent from the request. |
| `projectBrief` | `ProjectBrief` | Yes | Structured editable brief sections. |
| `deliverables` | `DeliverableItem[]` | Yes | Actionable project deliverables (`completed` defaults to `false`). |
| `clientQuestions` | `ClientQuestionItem[]` | Yes | Clarification questions grouped by `group` (e.g., `"Scope & Catalog"`, `"Timeline & Budget"`). |
| `evidenceValidation` | `EvidenceValidationSummary` | Optional | Server-side programmatic quote verification counts (`totalConfirmedCandidates`, `verifiedConfirmedCount`, `rejectedConfirmedCount`, `unclearQuotesVerifiedCount`, `unclearQuotesClearedCount`, `missingEvidenceClearedCount`, `allConfirmedVerified`). |

---

## 2. Health Check (`GET /api/health`)

Returns backend health and non-secret AI provider configuration status (`aiConfigured`, `aiProvider`, `model`, `environment`, `timestamp`). Never returns API keys or credentials.

---

### Error Responses

| Status | When | Body |
| :--- | :--- | :--- |
| `400 Bad Request` | Missing, empty, too-short, or oversized `requestText` | `{ "error": { "code": "INVALID_INPUT", "message": "Please provide at least 10 characters describing the client request." } }` |
| `413 Payload Too Large` | Request body exceeds `MAX_BODY_BYTES` | `{ "error": { "code": "PAYLOAD_TOO_LARGE", "message": "Request payload exceeds the allowed size limit." } }` |
| `422 Unprocessable Entity` | Input cannot be parsed/analyzed | `{ "error": { "code": "UNPROCESSABLE_REQUEST", "message": "Unable to extract requirements from the provided text." } }` |
| `429 Too Many Requests` | Rate limit or AI provider quota reached | `{ "error": { "code": "RATE_LIMITED", "message": "Too many analysis requests. Please wait a moment before trying again." } }` |
| `502` / `503` / `504` | AI configuration missing, invalid AI output, timeout, or upstream error | `{ "error": { "code": "ANALYSIS_FAILED", "message": "Analysis service is temporarily unavailable. Please try again." } }` |

---

## 3. Backend CORS & Local Integration Notes

If running the backend separately (e.g. FastAPI on `http://localhost:8000` or Express on `http://localhost:8000`):
1. Enable CORS for `http://localhost:5173` (Vite dev server) or expose `POST /api/analyze` on port `8000` so the Vite dev proxy forwards `/api/*` automatically.
2. Never return or require secret AI provider keys on the frontend.
