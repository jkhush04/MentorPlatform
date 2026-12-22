// Runs code in a fresh worker. Returns { done, stop }.
// done resolves with: "done" | "timeout" | "truncated" | "error" | "cancelled"
export function startRun(code, { onLine, timeoutMs = 5000, maxLines = 600 } = {}) {
  const worker = new Worker(
    new URL("../workers/runner.worker.js", import.meta.url),
    { type: "module" }
  );

  let settled = false;
  let lineCount = 0;
  let resolveDone;
  const done = new Promise((resolve) => { resolveDone = resolve; });

  const finish = (result) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    worker.terminate();          // kills even an infinite loop
    resolveDone(result);
  };

  const timer = setTimeout(() => {
    if (settled) return;
    onLine({ type: "warn", text: `Stopped: ${timeoutMs / 1000}s time limit reached` });
    finish("timeout");
  }, timeoutMs);

  worker.onmessage = (event) => {
    if (settled) return;
    const msg = event.data;
    if (msg?.type === "done") return finish("done");

    if (["log", "warn", "error"].includes(msg?.type)) {
      lineCount += 1;
      if (lineCount > maxLines) {
        onLine({ type: "warn", text: "Stopped: too much output" });
        return finish("truncated");
      }
      onLine({ type: msg.type, text: String(msg.text).slice(0, 5000) });
    }
  };

  worker.onerror = (event) => {
    event.preventDefault?.();
    if (settled) return;
    onLine({ type: "error", text: event.message || "Worker error" });
    finish("error");
  };

  worker.postMessage({ code });
  return { done, stop: () => finish("cancelled") };
}