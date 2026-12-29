"""
Flask backend for AI Task Automation.
Uses Google Gemini API with fallback when the API is unavailable.
"""

import os
import google.generativeai as genai
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# Load API key from backend/.env
load_dotenv()

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 128 * 1024

# Allow frontend (local + deployed). Set CORS_ORIGINS in production.
cors_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if origin.strip()]
CORS(app, origins=cors_origins)

# Gemini settings
API_KEY = os.getenv("GEMINI_API_KEY", "your-gemini-api-key-here")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
MAX_INPUT_CHARS = 12000
DEMO_PREFIX = "⚠️ AI temporarily unavailable. Showing sample output."

# Configure the Gemini client once at startup
if API_KEY and API_KEY != 'your-gemini-api-key-here':
    genai.configure(api_key=API_KEY)


def demo_summarize(text: str) -> str:
    """Simple local summary when Gemini is unavailable."""
    sentences = [s.strip() for s in text.replace("\n", " ").split(".") if s.strip()]
    points = sentences[:5] or [text[:120]]
    bullets = "\n".join(f"• {s}." if not s.endswith(".") else f"• {s}" for s in points)
    return f"{DEMO_PREFIX}\n\n{bullets}"


def demo_email(text: str) -> str:
    """Simple local email template when Gemini is unavailable."""
    preview = text[:200].strip()
    return (
        f"{DEMO_PREFIX}\n\n"
        "Subject: Follow-up\n\n"
        "Dear Reader,\n\n"
        f"{preview}\n\n"
        "Please let me know if you have any questions.\n\n"
        "Best regards,\n"
        "Your Name"
    )


def demo_keypoints(text: str) -> str:
    """Simple local bullet extraction when Gemini is unavailable."""
    parts = [p.strip() for p in text.replace("\n", " ").split(".") if p.strip()]
    bullets = "\n".join(f"• {p}" for p in (parts[:6] or [text[:120]]))
    return f"{DEMO_PREFIX}\n\n{bullets}"


def call_gemini(prompt: str, fallback_fn, text: str):
    """
    Send a prompt to Gemini and return the response text.
    On failure, runs a local demo helper so each route returns different output.
    """
    if not API_KEY or API_KEY == 'your-gemini-api-key-here':
        return fallback_fn(text), 'demo'
    try:
        model = genai.GenerativeModel(MODEL_NAME)
        response = model.generate_content(prompt, request_options={'timeout': 20})

        if response.text and response.text.strip():
            return response.text.strip(), 'ai'

    except Exception:
        # Do not log user text or provider credentials.
        app.logger.warning('Gemini request failed; using local fallback')

    return fallback_fn(text), 'demo'


def get_text_from_request():
    """Read and validate JSON body; return text or None with error response."""
    if not request.is_json:
        return None, (jsonify({"error": "Request must be JSON"}), 400)

    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("text"), str):
        return None, (jsonify({"error": "text must be a string"}), 400)
    text = data["text"].strip()

    if not text:
        return None, (jsonify({"error": "Missing or empty 'text' field"}), 400)

    if len(text) > MAX_INPUT_CHARS:
        return None, (jsonify({'error': f'Text exceeds {MAX_INPUT_CHARS} characters'}), 400)
    return text, None


@app.route("/summarize", methods=["POST"])
def summarize():
    """Summarize the user's text in 5 concise points."""
    text, error = get_text_from_request()
    if error:
        return error

    prompt = f"Summarize in 5 concise points:\n\n{text}"
    result, source = call_gemini(prompt, demo_summarize, text)
    return jsonify({"result": result, "source": source})


@app.route("/email", methods=["POST"])
def generate_email():
    """Generate a short professional email from the user's text."""
    text, error = get_text_from_request()
    if error:
        return error

    prompt = f"Write a short professional email:\n\n{text}"
    result, source = call_gemini(prompt, demo_email, text)
    return jsonify({"result": result, "source": source})


@app.route("/keypoints", methods=["POST"])
def extract_key_points():
    """Extract key points as bullet points from the user's text."""
    text, error = get_text_from_request()
    if error:
        return error

    prompt = f"Extract key points in bullet form:\n\n{text}"
    result, source = call_gemini(prompt, demo_keypoints, text)
    return jsonify({"result": result, "source": source})


@app.errorhandler(413)
def payload_too_large(_error):
    return jsonify({"error": "Request body too large"}), 413


@app.route("/health", methods=["GET"])
def health():
    """Simple health check for debugging."""
    return jsonify({"status": "ok", "model": MODEL_NAME})


if __name__ == "__main__":
    # Local: 5001 avoids macOS AirPlay on 5000. Render sets PORT automatically.
    port = int(os.getenv("PORT", 5001))
    debug = os.getenv("FLASK_ENV", "development") != "production"
    host = "0.0.0.0" if os.getenv("PORT") else "127.0.0.1"
    app.run(debug=debug, host=host, port=port)
