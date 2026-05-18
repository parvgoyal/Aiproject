import React from "react";
import "./InputBox.css";

/**
 * Text area where the user enters content for AI processing.
 */
function InputBox({ value, onChange, disabled }) {
  return (
    <section className="input-box">
      <label htmlFor="user-input">Your text</label>
      <textarea
        id="user-input"
        className="input-box__textarea"
        placeholder="Paste or type your text here..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        rows={8}
      />
    </section>
  );
}

export default InputBox;
