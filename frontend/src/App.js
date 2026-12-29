import React, { useEffect, useRef, useState } from "react";
import { MAX_INPUT_CHARS, TASKS, TEMPLATES, textMetrics, validateInput, localResult, executeTask, exportResults } from "./workflow.mjs";
import "./App.css";

const API_BASE = (process.env.REACT_APP_API_URL || "").replace(/\/+$/, "");
const SOURCE_LABELS = { ai: "Gemini AI", demo: "Server demo", local: "Local preview", unknown: "Source unverified" };
const NEW_RESULTS = ids => ids.map(task => ({ task, status: "queued" }));
const getTask = id => TASKS.find(t => t.id === id);
const newId = () => Date.now() + "-" + Math.random().toString(36).slice(2, 7);

function App() {
  const [text, setText] = useState("");
  const [selected, setSelected] = useState(TASKS.map(t => t.id));
  const [mode, setMode] = useState("ai");
  const [results, setResults] = useState([]);
  const [active, setActive] = useState("summarize");
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const controllerRef = useRef(null);
  const metrics = textMetrics(text);
  const completed = results.filter(r => r.status === "done");
  const current = results.find(r => r.task === active);
  const hasErrors = results.some(r => r.status === "error");
  useEffect(() => () => controllerRef.current?.abort(), []);

  function toggleTask(id) {
    setSelected(old => old.includes(id) ? old.filter(x => x !== id) : TASKS.filter(t => t.id === id || old.includes(t.id)).map(t => t.id));
  }
  function loadTemplate(template) { setText(template.text); setResults([]); setNotice(""); }
  function reset() { setText(""); setResults([]); setNotice(""); setActive(selected[0] || "summarize"); }
  async function runWorkflow(runMode = mode) {
    const input = text.trim(), tasks = [...selected];
    const error = validateInput(input, tasks);
    if (error) { setNotice(error); return; }
    if (controllerRef.current) return;
    const runController = new AbortController();
    controllerRef.current = runController;
    setRunning(true); setNotice(""); setActive(tasks[0]); setResults(NEW_RESULTS(tasks));
    const runResults = NEW_RESULTS(tasks);
    const update = (index, changes) => {
      runResults[index] = { ...runResults[index], ...changes };
      setResults(runResults.map(r => ({ ...r })));
    };
    try {
      await Promise.all(tasks.map(async (task, index) => {
        if (runController.signal.aborted) { update(index, { status: "cancelled" }); return; }
        update(index, { status: "running" });
        const taskController = new AbortController();
        const stop = () => taskController.abort();
        runController.signal.addEventListener("abort", stop, { once: true });
        const timer = setTimeout(stop, 30000);
        try {
          const output = await executeTask({ task, text: input, mode: runMode, apiBase: API_BASE, signal: taskController.signal });
          update(index, { ...output, status: runController.signal.aborted ? "cancelled" : "done" });
        } catch (err) {
          if (runController.signal.aborted) update(index, { status: "cancelled" });
          else update(index, { status: "error", error: err.name === "AbortError" ? "Request timed out after 30 seconds." : err.message || "Could not reach the API." });
        } finally {
          clearTimeout(timer);
          runController.signal.removeEventListener("abort", stop);
        }
      }));
      if (!runController.signal.aborted) {
        setHistory(old => [{ id: newId(), date: new Date().toISOString(), text: input, tasks, mode: runMode, results: runResults.map(r => ({ ...r })) }, ...old].slice(0, 8));
      }
    } finally { controllerRef.current = null; setRunning(false); }
  }
  function previewFailed() {
    setResults(old => old.map(r => r.status === "error" ? { task: r.task, status: "done", source: "local", elapsed: 0, result: localResult(r.task, text.trim()) } : r));
    setNotice("Failed tasks replaced with explicitly labeled local previews.");
  }
  async function copy(value) {
    try { await navigator.clipboard.writeText(value); setNotice("Copied to clipboard."); } catch { setNotice("Copy unavailable. Select the output text or download it."); }
  }
  function download() {
    const payload = exportResults(results);
    if (!payload) return;
    const url = URL.createObjectURL(new Blob([payload], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "workflow-results.md"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function restore(item) { setText(item.text); setSelected(item.tasks); setMode(item.mode); setResults(item.results); setActive(item.tasks[0]); setHistoryOpen(false); setNotice("Restored session run."); }

  return (
    <div className="shell">
      <header className="topbar">
        <a className="brand" href="#workspace"><span className="brand-mark" aria-hidden="true">✳</span><span>AI Task <strong>Automation</strong></span></a>
        <div className="top-actions"><button className="text-button" onClick={() => setHistoryOpen(v => !v)} aria-expanded={historyOpen} disabled={running}>History <span className="count">{history.length}</span></button><a className="ghost-link" href="https://github.com/parvgoyal/Aiproject" target="_blank" rel="noreferrer">Source ↗</a></div>
      </header>
      <main id="workspace" className="workspace">
        <section className="intro">
          <div><p className="eyebrow"><span className="dot" /> INTELLIGENT PRODUCTIVITY WORKSPACE</p><h1>From raw text to<br/><span>actionable output.</span></h1><p>Summarize information, surface key insights and draft emails in a single, repeatable workflow.</p></div>
          <div className="mode-control"><span>Execution mode</span><div className="segmented" role="group" aria-label="Execution mode"><button aria-pressed={mode === "ai"} disabled={running} onClick={() => setMode("ai")}>✳ AI workflow</button><button aria-pressed={mode === "local"} disabled={running} onClick={() => setMode("local")}>Local preview</button></div><small>{mode === "ai" ? "Text is sent to the configured API." : "Runs in your browser. No API required."}</small></div>
        </section>
        {historyOpen && <section className="history-panel panel" aria-label="Session history"><div className="panel-heading"><h2>Session history</h2><button className="text-button" onClick={() => setHistory([])} disabled={!history.length}>Clear history</button></div>{history.length ? <div className="history-list">{history.map(item => <button className="history-row" key={item.id} onClick={() => restore(item)}><span>{item.text.slice(0, 80)}{item.text.length > 80 ? "…" : ""}</span><small>{item.results.filter(r => r.status === "done").length}/{item.tasks.length} completed · {new Date(item.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></button>)}</div> : <p className="muted">Completed runs will appear here during this session.</p>}</section>}
        <div className="studio">
          <section className="panel input-panel" aria-labelledby="input-heading">
            <div className="panel-heading"><span className="step-icon">✎</span><div><h2 id="input-heading">Source material</h2><p>Paste notes, research or project context.</p></div><button className="text-button push" disabled={running || !text} onClick={reset}>Clear</button></div>
            <div className="templates"><span>Try an example</span><div>{TEMPLATES.map(t => <button key={t.name} className="chip" disabled={running} onClick={() => loadTemplate(t)}>{t.name}</button>)}</div></div>
            <label className="sr-only" htmlFor="source-text">Source text</label>
            <textarea id="source-text" value={text} onChange={e => { setText(e.target.value); setResults([]); setNotice(""); }} maxLength={MAX_INPUT_CHARS} disabled={running} placeholder="Paste your text here, or choose an example above…" />
            <div className="metrics"><span>{metrics.words.toLocaleString()} words</span><span>{text.trim() ? metrics.minutes + " min read" : "— min read"}</span><span className="push">{metrics.characters.toLocaleString()} / 12,000</span></div>
          </section>
          <section className="panel workflow-panel" aria-labelledby="workflow-heading">
            <div className="panel-heading"><span className="step-icon">⌘</span><div><h2 id="workflow-heading">Workflow builder</h2><p>Select the outputs to generate.</p></div></div>
            <div className="task-list">{TASKS.map(task => <label className={"task-option " + (selected.includes(task.id) ? "selected" : "")} key={task.id}><span className="task-symbol" aria-hidden="true">{task.symbol}</span><span className="task-text"><strong>{task.name}</strong><small>{task.description}</small></span><input type="checkbox" checked={selected.includes(task.id)} disabled={running} onChange={() => toggleTask(task.id)} /></label>)}</div>
            <div className="workflow-action"><button className="primary" disabled={running || !selected.length || !text.trim()} onClick={() => runWorkflow()}> {running ? "Running workflow…" : "Run workflow"} <span>{running ? "◌" : "→"}</span></button>{running ? <button className="text-button" onClick={() => controllerRef.current?.abort()}>Cancel run</button> : <small>{selected.length} task{selected.length !== 1 ? "s" : ""} selected · {mode === "local" ? "On-device templates" : "Gemini API + server fallback"}</small>}</div>
          </section>
        </div>
        <section className="panel output-panel" aria-labelledby="output-heading">
          <div className="panel-heading output-heading"><span className="step-icon">▤</span><div><h2 id="output-heading">Workflow results</h2><p>{results.length ? completed.length + " of " + results.length + " tasks completed" : "Your generated outputs appear here."}</p></div><div className="push output-actions"><button className="outline" disabled={!completed.length} onClick={() => copy(exportResults(results))}>Copy all</button><button className="outline" disabled={!completed.length} onClick={download}>↓ Export</button></div></div>
          {results.length > 0 && <><div className="progress-track" aria-label={completed.length + " tasks completed"}><div style={{ width: (completed.length / results.length * 100) + "%" }} /></div><div className="result-tabs" role="group" aria-label="Task outputs">{results.map(r => <button key={r.task} className={active === r.task ? "active-tab" : ""} onClick={() => setActive(r.task)} aria-pressed={active === r.task}><span>{getTask(r.task).short}</span><span className={"status-dot " + r.status} aria-label={r.status} /></button>)}</div></>}
          {!current ? <div className="empty-state"><div className="empty-icon" aria-hidden="true">✳</div><h3>Ready for your first workflow</h3><p>Choose sample text or paste your own, then run one or more tasks.</p></div> : current.status === "done" ? <div className="result-body"><div className="result-meta"><span className={"source-tag " + current.source}>{SOURCE_LABELS[current.source]}</span><span>{current.source === "ai" ? "Provider-generated" : "Not model-generated"}</span><span className="push">{current.elapsed < 1000 ? "<1s" : (current.elapsed / 1000).toFixed(1) + "s"}</span><button className="outline" onClick={() => copy(current.result)}>Copy</button></div><pre>{current.result}</pre></div> : current.status === "error" ? <div className="empty-state error-state"><h3>Task could not complete</h3><p>{current.error}</p><p>Run again or use local preview for failed tasks.</p></div> : <div className="empty-state"><div className={current.status === "running" ? "loading-spinner" : "empty-icon"} aria-hidden="true">{current.status === "running" ? "" : "○"}</div><h3>{current.status === "cancelled" ? "Task cancelled" : "Processing " + getTask(current.task).short.toLowerCase() + "…"}</h3><p>{current.status === "cancelled" ? "You can start another run." : "Results appear independently as each task finishes."}</p></div>}
          {!running && hasErrors && <div className="fallback-actions"><button className="outline" onClick={() => runWorkflow()}>Retry workflow</button><button className="outline" onClick={previewFailed}>Preview failed tasks locally</button></div>}
          {notice && <div role="status" className="notice">{notice}</div>}
        </section>
        <footer><span>Built by <a href="https://github.com/parvgoyal">Parv Goyal</a> · React + Flask + Gemini</span><span>Session history stays in memory. AI mode sends source text to the API.</span></footer>
      </main>
    </div>
  );
}
export default App;
