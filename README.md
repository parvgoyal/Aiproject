# AI Task Automation

A simple full-stack web app that uses Gemini to summarize text, generate emails, and extract key points.

This app uses Gemini API for AI processing. If API limits are reached, a fallback response is shown to ensure uninterrupted user experience.

**Live repo:** [github.com/parvgoyal/Aiproject](https://github.com/parvgoyal/Aiproject)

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

## Deployment (100% free — no Blueprint)

> **Skip Blueprint** on Render — it often asks for a paid plan. Use **Web Service** (free tier) instead.

### Backend (Render — free Web Service)

1. Go to [render.com](https://render.com) → sign in with GitHub.
2. Click **New +** → **Web Service** (not Blueprint).
3. Connect repo: [parvgoyal/Aiproject](https://github.com/parvgoyal/Aiproject).
4. Use these settings:

   | Setting | Value |
   |---------|--------|
   | **Name** | `aiproject-api` |
   | **Root Directory** | `backend` |
   | **Runtime** | Python 3 |
   | **Build Command** | `pip install -r requirements.txt` |
   | **Start Command** | `gunicorn app:app` |
   | **Instance Type** | **Free** |

5. **Environment Variables** → Add:
   - `GEMINI_API_KEY` = your key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
   - `FLASK_ENV` = `production`

6. Click **Create Web Service**. Copy your URL when live (e.g. `https://aiproject-api.onrender.com`).

> Free tier sleeps after ~15 min idle; first request may take 30–60 seconds to wake up.

### Frontend (Vercel — free)

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**.
2. Import [parvgoyal/Aiproject](https://github.com/parvgoyal/Aiproject).
3. **Environment Variables** → Add:
   - `REACT_APP_API_URL` = your Render URL (e.g. `https://aiproject-api.onrender.com`)
4. Click **Deploy** (Vercel reads `vercel.json` automatically).

### CORS (after Vercel deploy)

In Render → your service → **Environment** → add:

```
CORS_ORIGINS=https://your-app-name.vercel.app
```

Replace with your real Vercel URL, then **Manual Deploy** → Redeploy.

## API endpoints

| Method | Path         | Body                | Response              |
|--------|--------------|---------------------|-----------------------|
| POST   | `/summarize` | `{ "text": "..." }` | `{ "result": "..." }` |
| POST   | `/email`     | `{ "text": "..." }` | `{ "result": "..." }` |
| POST   | `/keypoints` | `{ "text": "..." }` | `{ "result": "..." }` |

## Usage

1. Type or paste text in the input box.
2. Click **Summarize**, **Generate Email**, or **Extract Key Points**.
3. View the AI response in the output section.
