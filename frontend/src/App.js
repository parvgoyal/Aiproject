import React, { useState } from "react";
import "./App.css";
import InputBox from "./components/InputBox";
import Buttons from "./components/Buttons";
import OutputBox from "./components/OutputBox";

// In development, setupProxy.js forwards these paths to Flask (no CORS issues).
// For production, set REACT_APP_API_URL to your backend URL.
const API_BASE = (process.env.REACT_APP_API_URL || "").replace(/\/+$/, "");
const MAX_INPUT_CHARS = 12000;

// Map button actions to backend API paths
const ENDPOINTS = {
  summarize: "/summarize",
  email: "/email",
  keypoints: "/keypoints",
};

function App() {
  const [inputText, setInputText] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Call the Flask API for the selected action
  const handleAction = async (action) => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setError("Please enter some text first.");
      setOutput("");
      return;
    }

    if (trimmed.length > MAX_INPUT_CHARS) {
      setError(`Text must be at most ${MAX_INPUT_CHARS.toLocaleString()} characters.`);
      setOutput("");
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    setLoading(true);
    setError("");
    setOutput("");

    try {
      const response = await fetch(`${API_BASE}${ENDPOINTS[action]}`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });

      // Read body as text first so empty responses don't crash JSON.parse
      const raw = await response.text();
      let data = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          throw new Error("Server returned an invalid response. Is the backend running?");
        }
      }

      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status}).`);
      }

      if (typeof data.result !== "string" || !data.result.trim()) {
        throw new Error("The server returned no usable output. Please try again.");
      }
      setOutput(data.result);
    } catch (err) {
      if (err.name === "AbortError") {
        setError("The request timed out. Please try again.");
      } else if (err.message.includes("Failed to fetch")) {
        setError("Cannot reach the backend. Run: cd backend && python app.py");
      } else {
        setError(err.message || "Failed to connect to the server.");
      }
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>AI Task Automation</h1>
        <p>Summarize text, draft emails, or extract key points with AI.</p>
      </header>

      <main className="app-main">
        <InputBox value={inputText} onChange={setInputText} disabled={loading} />
        <Buttons onAction={handleAction} disabled={loading} />
        <OutputBox output={output} loading={loading} error={error} />
      </main>
    </div>
  );
}

export default App;
