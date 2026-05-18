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

## Deployment

### Backend (Render)

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → **New** → **Blueprint** → connect [parvgoyal/Aiproject](https://github.com/parvgoyal/Aiproject).
3. Set environment variable `GEMINI_API_KEY` in the Render dashboard.
4. After deploy, copy your API URL (e.g. `https://aiproject-api.onrender.com`).

### Frontend (Vercel)

1. Go to [vercel.com](https://vercel.com) → **Import** the same GitHub repo.
2. Add environment variable:
   - `REACT_APP_API_URL` = your Render backend URL
3. Deploy. Vercel uses `vercel.json` for build settings.

### CORS (production)

In Render, set `CORS_ORIGINS` to your Vercel URL, e.g.:

```
https://your-app.vercel.app
```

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
