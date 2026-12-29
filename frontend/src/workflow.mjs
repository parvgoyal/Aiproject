export const MAX_INPUT_CHARS = 12000;
export const TASKS = [
  { id: "summarize", name: "Smart summary", short: "Summary", symbol: "≡", description: "Condense information into a concise overview." },
  { id: "keypoints", name: "Key insights", short: "Key points", symbol: "✳", description: "Extract the most important details." },
  { id: "email", name: "Email draft", short: "Email", symbol: "↗", description: "Turn source material into a professional message." }
];
export const TEMPLATES = [
  { name: "Project update", text: "The engineering team completed the authentication redesign and resolved two critical API bugs this week. The staging environment is ready for QA. The next sprint starts Monday, with integration tests and performance profiling as priorities. Please share feedback by Friday so we can finalize the release plan." },
  { name: "Meeting notes", text: "In today's project meeting, the team agreed to simplify the onboarding flow. Asha will prepare wireframes by Wednesday. Rahul will assess the API changes and flag risks. The next review is Friday. The team will measure completion rate and collect feedback from five pilot users." },
  { name: "Research notes", text: "The initial experiment compared two approaches to reducing latency in a task queue. The priority-based approach processed urgent jobs earlier, while the FIFO approach was simpler to implement. Both approaches need repeatable benchmarks under realistic workloads. Next steps include testing dependency chains, retry handling and memory consumption." }
];
export function textMetrics(text) {
  const trimmed = text.trim();
  return { characters: text.length, words: trimmed ? trimmed.split(/\s+/).length : 0, minutes: Math.max(1, Math.ceil((trimmed ? trimmed.split(/\s+/).length : 0) / 220)) };
}
export function validateInput(text, tasks) {
  if (!text.trim()) return "Add source text to get started.";
  if (text.trim().length > MAX_INPUT_CHARS) return "Source text exceeds the 12,000-character limit.";
  if (!tasks.length || tasks.some(id => !TASKS.some(task => task.id === id))) return "Select at least one valid task.";
  return "";
}
function fragments(text) {
  return text.trim().split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
}
export function localResult(task, text) {
  const parts = fragments(text);
  const clip = (value, length) => value.length > length ? value.slice(0, length).trimEnd() + "…" : value;
  if (task === "email") return "Subject: Update and next steps\n\nHello,\n\n" + parts.slice(0, 4).map(p => clip(p, 300)).join(" ") + "\n\nPlease let me know if you have any questions or feedback.\n\nBest regards,\n[Your name]";
  if (task === "keypoints") return parts.slice(0, 6).map(p => "• " + clip(p, 260)).join("\n");
  if (task === "summarize") return parts.slice(0, 3).map(p => "• " + clip(p, 260)).join("\n");
  throw new Error("Unsupported task.");
}
export async function executeTask({ task, text, mode, apiBase = "", signal, fetchImpl = fetch }) {
  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
  const started = Date.now();
  if (mode === "local") return { task, result: localResult(task, text), source: "local", elapsed: Date.now() - started };
  const response = await fetchImpl(apiBase + "/" + task, {
    method: "POST", signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  let data;
  try { data = await response.json(); } catch { throw new Error("The API returned an unreadable response."); }
  if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "API request failed (" + response.status + ").");
  if (typeof data?.result !== "string" || !data.result.trim()) throw new Error("The API returned no usable result.");
  return { task, result: data.result.trim(), source: data.source === "ai" ? "ai" : data.source === "demo" ? "demo" : "unknown", elapsed: Date.now() - started };
}
export function exportResults(results) {
  return results.filter(r => r.status === "done").map(r => {
    const label = TASKS.find(t => t.id === r.task)?.name || r.task;
    return "## " + label + "\nSource: " + ({ ai: "Gemini AI", demo: "Server demo", local: "Local preview", unknown: "Unverified" }[r.source] || "Unverified") + "\n\n" + r.result;
  }).join("\n\n---\n\n");
}
