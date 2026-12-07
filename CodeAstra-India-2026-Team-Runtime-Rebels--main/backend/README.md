# BriefReady Backend

FastAPI service for the existing BriefReady React frontend. The backend calls an
OpenAI-compatible Chat Completions API and validates the generated analysis
before returning it.

## Contract

`POST /api/analyze` accepts the frontend contract from the repository's
`API_CONTRACT.md` and `frontend/src/services/briefApi.js`:

```json
{ "requestText": "I need an e-commerce website" }
```

The supplied backend task's `project_request` example conflicts with that
contract. `requestText` remains canonical and is sent by `briefApi.js`; the
backend also accepts `project_request` as an input alias for direct API clients.
The response preserves the contract's top-level fields such as
`confirmedRequirements`, `projectBrief.title`, `projectBrief.summary`,
`deliverables`, and `clientQuestions`.

Request text must contain at least 10 non-whitespace characters and no more than
10,000 trimmed characters. Errors use:

```json
{
  "error": {
    "code": "INVALID_INPUT",
    "message": "Please provide at least 10 characters describing the client request."
  }
}
```

## Setup (Windows PowerShell)

From the repository root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend\.env` and set `OPENAI_API_KEY`. `OPENAI_MODEL` and
`OPENAI_API_URL` are configurable; the defaults use OpenAI's Chat Completions
endpoint and `gpt-4o-mini`. Keep `.env` private and never place provider keys in
the frontend.

## Start the backend

From `backend` with the virtual environment active:

```powershell
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- API: `http://localhost:8000/api/analyze`
- Health: `http://localhost:8000/health`
- Swagger UI: `http://localhost:8000/docs`

## Start the frontend

In another terminal, from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Vite proxies `/api/*` to `http://localhost:8000`. The configured backend CORS
also allows `http://localhost:5173` for direct frontend-to-backend requests.
No frontend changes or API key exposure are required.

To call the API directly:

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://localhost:8000/api/analyze `
  -ContentType 'application/json' `
  -Body '{"requestText":"I need an e-commerce website"}'
```

## Behavior and safety

- The model is instructed to distinguish supported, unclear, and absent details.
- Confirmed and non-null evidence quotes are checked as exact substrings of the
  original request; unsupported quotes invalidate the analysis.
- Duplicate clarification questions invalidate the analysis.
- AI provider or configuration failures return HTTP 503; invalid model output
  returns HTTP 422. Neither is silently replaced with sample frontend data.
- CORS allows `http://localhost:5173`, `GET`, `POST`, `OPTIONS`, and the
  `Content-Type` and `Authorization` headers.

## Tests

With backend dependencies installed, from `backend`:

```powershell
python -m pytest -q
```

These tests mock the analysis service and do not call the live model. To verify
live integration, configure a valid `OPENAI_API_KEY`, start the backend, and
submit a real request via Swagger UI or the frontend.
