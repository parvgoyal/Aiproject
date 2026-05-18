import React from "react";
import "./OutputBox.css";

/**
 * Shows loading spinner, errors, or the AI response.
 */
function OutputBox({ output, loading, error }) {
  return (
    <section className="output-box">
      <h2 className="output-box__title">Output</h2>

      {loading && (
        <div className="output-box__loading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span>Processing with AI...</span>
        </div>
      )}

      {!loading && error && (
        <div className="output-box__error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && output && (
        <pre className="output-box__content">{output}</pre>
      )}

      {!loading && !error && !output && (
        <p className="output-box__placeholder">
          Your AI result will appear here after you click a button.
        </p>
      )}
    </section>
  );
}

export default OutputBox;
