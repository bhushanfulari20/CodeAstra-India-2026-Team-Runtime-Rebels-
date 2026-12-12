# BriefReady — CodeAstra India 2026 (Team Runtime Rebels)

BriefReady is an AI-powered project brief generator that transforms unclear client requests into clear and well-organized project briefs. It helps teams identify important requirements, prepare deliverable checklists, and generate clarification questions to better understand client expectations.

## Architecture

- **`frontend/`**: Built using React, Vite, Tailwind CSS v4, and Lucide React.
  - Supports multi-industry project request intake (`Healthcare`, `Education`, `Finance`, and `Retail`, defaulting to `Retail`) with industry-aware sample demo data.
  - Displays detected requirement conflicts (`high`, `medium`, `low` severity), side-by-side conflicting statements with evidence verification, explanations, and copyable clarification questions.
  - Supports collaborative brief sharing (`/?briefId=...&token=...`), review statuses (`Draft`, `In Review`, `Changes Requested`, `Approved`), reviewer comments, change requests, approval sign-off, and versioned revision history.
  - Communicates with the backend through `POST /api/analyze` and `/api/briefs/*`.
  - Uses Vite's `/api` proxy during local development or `VITE_API_BASE_URL` (or `VITE_API_URL`) in production.
  - Keeps the original client request unchanged and checks evidence quotes on the client side.

- **`backend/`**: Developed using Python, FastAPI, Pydantic, SQLite (`sqlite3`), and an OpenAI-compatible AI pipeline.
  - `POST /api/analyze`: Accepts `requestText` and optional `industry` (`healthcare`, `education`, `finance`, `retail`; defaults to `retail`), applies industry-specific analysis prompts, extracts project requirements, detects incompatible requirements (`conflicts`), validates evidence quotes programmatically, and returns structured JSON according to `API_CONTRACT.md`.
  - `/api/briefs/*`: Persists shared briefs, comments, change requests, approvals, and immutable revision snapshots in SQLite (`DATABASE_PATH`, defaulting to `backend/data/briefready.db`).
  - `GET /api/health`: Checks backend availability and provides non-secret AI configuration information.

## Database, Share Links & Security Limitations

- **Database Setup**: BriefReady uses Python's built-in `sqlite3` (WAL mode, foreign keys enabled) via `backend/db/brief_store.py`. Tables (`briefs`, `brief_comments`, `brief_revisions`) are automatically initialized on startup at `DATABASE_PATH` (default: `backend/data/briefready.db`). No extra database packages are required.
- **Share-Link Behavior**: Creating a share link generates a URL-safe random token (`secrets.token_urlsafe(24)`), stores only its SHA-256 hash in SQLite, and returns `/?briefId=<id>&token=<token>`. All read, comment, change-request, approval, and revision operations validate the token using constant-time comparison (`hmac.compare_digest`).
- **Authentication & Security Limitations**: Shared briefs use **capability link-token access without user accounts, login sessions, or role-based access control (RBAC)**. Anyone who possesses the share URL and token can view, comment, request changes, save revisions, or approve the brief, and reviewer names/roles are self-reported. Do not treat share links as authenticated multi-tenant access control.

## Local Development

### 1. Backend Setup

```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Add your real GEMINI_API_KEY (or compatible OpenAI provider settings) in backend/.env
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

Open `http://localhost:5173` in your browser. The frontend uses Vite to forward API requests to the local backend.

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

The backend deployment is configured through `render.yaml` in the repository root.

- **Build Command**: `pip install -r backend/requirements.txt`
- **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/api/health`
- **Required Environment Variables**:
  - `AI_PROVIDER`: Set to `gemini` (default in `render.yaml`) or `openai`.
  - `GEMINI_API_KEY`: Your Google Gemini API key when using `AI_PROVIDER=gemini` (keep it private).
  - `CORS_ORIGINS`: Allowed frontend origin(s), separated by commas (e.g., `https://your-app.vercel.app`).
  - `DATABASE_PATH`: Path to the SQLite database file (defaults to `backend/data/briefready.db`; `render.yaml` sets `/tmp/briefready.db` for free-tier compatibility).
  - Optional: `GEMINI_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`, `AI_TIMEOUT_SECONDS`.
- **Persistence Requirement on Render**: On Render's free tier (`plan: free` in `render.yaml`), the local filesystem (`/tmp/briefready.db`) is ephemeral and resets across redeploys or container restarts. For durable production persistence of shared briefs, comments, and revisions, attach a Render Persistent Disk (e.g. mounted at `/var/data` with `DATABASE_PATH=/var/data/briefready.db`) or migrate `SQLiteBriefStore` to a managed PostgreSQL instance.

### Frontend (Vercel)

The frontend deployment is configured through `frontend/vercel.json`.

- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL`: Your deployed Render backend URL, without a trailing slash (`VITE_API_URL` is also supported as an alias).
  - `VITE_USE_SAMPLE_FALLBACK`: `false`