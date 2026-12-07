# BriefReady

BriefReady turns client project requests into structured, evidence-grounded
project briefs, deliverables, and clarification questions.

## Run locally

1. Follow [backend setup](./backend/README.md) to create a Python environment,
   install dependencies, configure `backend/.env`, and start FastAPI on port
   `8000`.
2. In a separate terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

3. Open the Vite URL (normally `http://localhost:5173`). Vite proxies `/api/*`
   to the backend at `http://localhost:8000`.

The API request field is `requestText`, as specified by `API_CONTRACT.md` and
used by `frontend/src/services/briefApi.js`. For compatibility with the backend
task's example, the backend also accepts `project_request`; the response
contract and frontend are unchanged.