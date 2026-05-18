import React from "react";
import "./Buttons.css";

/**
 * Three action buttons that trigger different AI tasks.
 */
function Buttons({ onAction, disabled }) {
  const actions = [
    { id: "summarize", label: "Summarize" },
    { id: "email", label: "Generate Email" },
    { id: "keypoints", label: "Extract Key Points" },
  ];

  return (
    <section className="buttons">
      {actions.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          className="buttons__btn"
          onClick={() => onAction(id)}
          disabled={disabled}
        >
          {label}
        </button>
      ))}
    </section>
  );
}

export default Buttons;
