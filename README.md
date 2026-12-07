# BriefReady — CodeAstra India 2026 (Team Runtime Rebels)

BriefReady converts vague client project requests into structured, evidence-backed project briefs, actionable deliverables checklists, and client clarification questions.

## Architecture

- **`frontend/`**: React + Vite + Tailwind CSS v4 + Lucide React application.
  - Connects to the backend via `POST /api/analyze` (using Vite's `/api` proxy in local dev or `VITE_API_BASE_URL` in production).
  - Preserves `originalRequest` verbatim and verifies every `evidenceQuote` client-side as well as server-side.
- **`backend/`**: Python + FastAPI + Pydantic + OpenAI-compatible AI pipeline.
  - `POST /api/analyze`: Validates input, runs structured AI extraction, enforces server-side substring evidence validation (demoting unverified confirmed items and stripping fabricated quotes), and returns JSON matching `API_CONTRACT.md`.
  - `GET /api/health`: Returns service health and non-secret AI configuration status.

## Local Development

### 1. Backend Setup

```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Add your real OPENAI_API_KEY (or compatible provider settings) in backend/.env
cd ..
.\backend\venv\Scripts\uvicorn.exe backend.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend Setup

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

## Running Tests & Checks

### Backend Tests

```powershell
.\backend\venv\Scripts\python.exe -m pytest backend\tests -v
```

### Frontend Tests, Lint, and Production Build

```powershell
cd frontend
npm test
npm run lint
npm run build
```

## Deployment

### Backend (Render)

Configured via `render.yaml` at the repository root:
- **Build Command**: `pip install -r backend/requirements.txt`
- **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/api/health`
- **Required Environment Variables**:
  - `OPENAI_API_KEY`: Your AI provider API key (keep secret).
  - `CORS_ORIGINS`: Comma-separated allowed frontend origin(s), e.g., your deployed Vercel origin.
  - Optional: `OPENAI_MODEL`, `OPENAI_BASE_URL`, `AI_PROVIDER`, `AI_TIMEOUT_SECONDS`.

### Frontend (Vercel)

Configured with `frontend/vercel.json`:
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL`: Your deployed Render backend base URL (no trailing slash).
  - `VITE_USE_SAMPLE_FALLBACK`: `false`
