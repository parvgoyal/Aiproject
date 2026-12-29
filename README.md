# AI Task Automation — Workflow Studio

A full-stack text-to-output workspace that orchestrates independent summarization, key-insight extraction and professional email drafting tasks. The React client runs selected tasks concurrently against the Flask API, tracks per-task states, supports cancellation and exports completed results with source provenance. Gemini-generated outputs are clearly distinguished from server-side demo outputs and deterministic browser-only previews.

**Live demo:** [aiproject-azure.vercel.app](https://aiproject-azure.vercel.app/) · [Source repository](https://github.com/parvgoyal/Aiproject)

## Folder structure

```
aiproject/
├── README.md
├── render.yaml          # Backend deploy (Render)
├── vercel.json          # Frontend deploy (Vercel)
├── frontend/
│   ├── package.json
│   ├── public/
│   └── src/
│       ├── App.js
│       └── components/
└── backend/
    ├── app.py
    ├── requirements.txt
    └── .env.example
```

## Prerequisites

- Node.js 18+ and npm
- Python 3.9+
- A [Gemini API key](https://aistudio.google.com/apikey)

## Local setup

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # Add your GEMINI_API_KEY
python app.py
```

API runs at **http://127.0.0.1:5001**

### 2. Frontend

```bash
cd frontend
npm install
npm start
```

App opens at **http://localhost:3000**

## Deployment (100% free)

### ⚠️ Common mistakes

| Platform | Wrong | Correct |
|----------|-------|---------|
| **Render** | Runtime = **Node** | Runtime = **Python 3** |
| **Render** | Root = repo root | Root Directory = **`backend`** |
| **Vercel** | Preset = **Services** | Preset = **Create React App** |
| **Vercel** | Root = `/` (repo root) | Root Directory = **`frontend`** |

---

### Backend (Render — free Web Service)

**If your deploy failed:** delete the old Render service and create a new one with the settings below.

1. [render.com](https://render.com) → **New +** → **Web Service** (not Blueprint).
2. Repo: [parvgoyal/Aiproject](https://github.com/parvgoyal/Aiproject).

   | Setting | Value |
   |---------|--------|
   | **Name** | `aiproject-api` |
   | **Language / Runtime** | **Python 3** ← must NOT be Node |
   | **Root Directory** | `backend` |
   | **Build Command** | `pip install -r requirements.txt` |
   | **Start Command** | `gunicorn app:app` |
   | **Instance Type** | **Free** |

3. **Environment Variables:**
   - `GEMINI_API_KEY` = your [Gemini API key](https://aistudio.google.com/apikey)
   - `FLASK_ENV` = `production`

4. **Create Web Service** → wait until status is **Live**.

---

### Frontend (Vercel — free)

**If Deploy button is greyed out:** change **Application Preset** from **Services** to **Create React App**.

1. [vercel.com](https://vercel.com) → **Add New** → **Project** → import repo.
2. **Configure Project:**

   | Setting | Value |
   |---------|--------|
   | **Framework Preset** | **Create React App** |
   | **Root Directory** | `frontend` ← click Edit, type `frontend` |
   | **Build Command** | `npm run build` (default) |
   | **Output Directory** | `build` (default) |

3. **Environment Variables:**
   - `REACT_APP_API_URL` = your Render URL (e.g. `https://aiproject-api.onrender.com`)

4. Click **Deploy**.

> Do **not** use the **Services** preset — it expects a monorepo `vercel.json` and disables Deploy.

---

### CORS (after Vercel is live)

Render → **Environment** → add:

```
CORS_ORIGINS=https://your-project.vercel.app
```

Then **Manual Deploy** → Redeploy backend.

## API endpoints

| Method | Path         | Body                | Response              |
|--------|--------------|---------------------|-----------------------|
| POST   | `/summarize` | `{ "text": "..." }` | `{ "result": "..." }` |
| POST   | `/email`     | `{ "text": "..." }` | `{ "result": "..." }` |
| POST   | `/keypoints` | `{ "text": "..." }` | `{ "result": "..." }` |

## Usage

1. Paste source material or select one of the three example templates.
2. Choose one or more tasks in Workflow Builder.
3. Choose AI workflow (API calls) or Local preview (deterministic browser-only extractive outputs), then run.
4. Inspect each independent result, including source and processing duration. Cancel a running workflow or retry failed tasks. Export completed results to Markdown or copy them.
5. Restore up to eight runs from in-memory session history. Input text is not stored in browser persistent storage; AI mode sends your text to the configured backend and its model provider.

The local preview does not use an LLM and is explicitly labeled. If the API is unreachable, the task reports a failure and offers an explicit local preview. The backend may provide its own labeled fallback when Gemini is unavailable.

## Reliability and tests

Requests accept up to 12,000 characters; longer input is rejected rather than silently truncated. Responses include `source` (`ai` or `demo`) so clients can distinguish model output from local fallback. Set `GEMINI_MODEL` to a model supported by your account. The backend bounds request size and provider timeout; the frontend also times out and reports empty responses.

```bash
cd backend
python -m unittest -v
```

The frontend workflow helpers have dependency-free Node tests for request validation, source attribution, cancellation, malformed responses and Markdown export:

```bash
cd frontend
node --test tests/workflow.test.mjs
```

