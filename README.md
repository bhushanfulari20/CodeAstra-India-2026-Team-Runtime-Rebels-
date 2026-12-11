# BriefReady — CodeAstra India 2026 (Team Runtime Rebels)

BriefReady is an AI-powered project brief generator that transforms unclear client requests into clear and well-organized project briefs. It helps teams identify important requirements, prepare deliverable checklists, and generate clarification questions to better understand client expectations.

## Architecture

- **`frontend/`**: Built using React, Vite, Tailwind CSS v4, and Lucide React.
  - Communicates with the backend through the `POST /api/analyze` endpoint.
  - Uses Vite's `/api` proxy during local development or `VITE_API_BASE_URL` (or `VITE_API_URL`) in production.
  - Keeps the original client request unchanged and checks evidence quotes on the client side.

- **`backend/`**: Developed using Python, FastAPI, Pydantic, and an OpenAI-compatible AI pipeline.
  - `POST /api/analyze`: Processes client requests, extracts project requirements, validates evidence, and returns structured JSON according to `API_CONTRACT.md`.
  - `GET /api/health`: Checks backend availability and provides non-secret AI configuration information.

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
  - Optional: `GEMINI_MODEL`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`, `AI_TIMEOUT_SECONDS`.

### Frontend (Vercel)

The frontend deployment is configured through `frontend/vercel.json`.

- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL`: Your deployed Render backend URL, without a trailing slash (`VITE_API_URL` is also supported as an alias).
  - `VITE_USE_SAMPLE_FALLBACK`: `false`