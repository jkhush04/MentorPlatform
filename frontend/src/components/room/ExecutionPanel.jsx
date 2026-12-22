import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { startRun } from "../../utils/runJs";

const STATUS_TEXT = {
  idle: "Ready",
  running: "Running...",
  done: "Finished",
  timeout: "Stopped (time limit)",
  truncated: "Stopped (too much output)",
  error: "Failed",
  cancelled: "Stopped",
};

export default function ExecutionPanel({ doc, userName, active }) {
  const [view, setView] = useState({ by: null, status: "idle", lines: [] });
  const [running, setRunning] = useState(false);   // true only in the browser that started the run
  const stopRef = useRef(null);
  const listRef = useRef(null);

  // mirror the shared "run" map (written by whoever pressed Run) into React state
  useEffect(() => {
    if (!doc) return;
    const shared = doc.getMap("run");
    const read = () =>
      setView({
        by: shared.get("by") ?? null,
        status: shared.get("status") ?? "idle",
        lines: shared.get("lines")?.toArray() ?? [],
      });
    read();
    shared.observeDeep(read);
    return () => shared.unobserveDeep(read);
  }, [doc]);

  // keep the newest output in view
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [view.lines]);

  // leaving the page stops a running program
  useEffect(() => () => stopRef.current?.(), []);

  const run = () => {
    if (!doc || running) return;
    const code = doc.getText("code").toString();
    if (!code.trim()) return;

    const shared = doc.getMap("run");
    const lines = new Y.Array();

    // starting a run replaces the previous output for everyone
    doc.transact(() => {
      shared.set("by", userName);
      shared.set("status", "running");
      shared.set("lines", lines);
    });

    const isCurrent = () => shared.get("lines") === lines;   // false if a newer run replaced this one

    const { done, stop } = startRun(code, {
      onLine: (line) => {
        if (!isCurrent()) return;
        try { lines.push([line]); } catch { /* document already closed */ }
      },
    });

    stopRef.current = stop;
    setRunning(true);

    done.then((result) => {
      stopRef.current = null;
      setRunning(false);
      try { if (isCurrent()) shared.set("status", result); } catch { /* document already closed */ }
    });
  };

  const label = STATUS_TEXT[view.status] ?? view.status;

  return (
    <div className="exec-panel">
      <div className="exec-bar">
        <button onClick={run} disabled={!doc || !active || running}>Run</button>
        {running && <button onClick={() => stopRef.current?.()}>Stop</button>}
        <span>{view.by ? `${label} · run by ${view.by}` : label}</span>
        <span className="exec-hint">JavaScript · runs in your browser · 5s limit</span>
      </div>

      <div className="exec-output" ref={listRef}>
        {view.lines.length === 0 && <span className="exec-empty">Output appears here.</span>}
        {view.lines.map((l, i) => (
          <div key={i} className={`exec-line ${l.type}`}>{l.text}</div>
        ))}
      </div>
    </div>
  );
}