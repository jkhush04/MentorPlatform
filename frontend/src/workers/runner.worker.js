const post = self.postMessage.bind(self);

// ---------- output ----------
const MAX_LINES = 500;
let sent = 0;

function format(v) {
  if (typeof v === "string") return v;
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (typeof v === "function") return `[Function ${v.name || "anonymous"}]`;
  if (v === undefined || typeof v === "number" || typeof v === "boolean" ||
      typeof v === "symbol" || typeof v === "bigint") return String(v);
  try {
    const seen = new WeakSet();
    return JSON.stringify(v, (key, val) => {
      if (typeof val === "bigint") return String(val);
      if (val instanceof Map) return Object.fromEntries(val);
      if (val instanceof Set) return Array.from(val);
      if (typeof val === "object" && val !== null) {
        if (seen.has(val)) return "[Circular]";
        seen.add(val);
      }
      return val;
    }, 2);
  } catch {
    return String(v);
  }
}

function emit(type, args) {
  if (sent >= MAX_LINES) return;
  sent += 1;
  post({ type, text: args.map(format).join(" ") });
  if (sent === MAX_LINES) {
    post({ type: "warn", text: "Output limit reached - further output is hidden." });
  }
}

const log = (...args) => emit("log", args);
self.console = {
  log, info: log, debug: log, dir: log, table: log,
  warn: (...args) => emit("warn", args),
  error: (...args) => emit("error", args),
};

const logError = (e) => emit("error", ["Uncaught", e]);

// ---------- remove network and storage APIs (best effort) ----------
for (const name of [
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts",
  "indexedDB", "caches", "Worker", "SharedWorker", "BroadcastChannel",
]) {
  try {
    Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
  } catch {
    /* some properties cannot be redefined */
  }
}

// ---------- know when the program is really finished ----------
// A program is finished when the main code has returned AND no timers are pending.
// (setInterval stays pending until cleared, so the 5s limit in the parent stops it.)
let mainFinished = false;
let finished = false;
const active = new Set();

function finishIfIdle() {
  if (finished || !mainFinished || active.size > 0) return;
  finished = true;
  post({ type: "done" });
}

const nativeSetTimeout = self.setTimeout.bind(self);
const nativeSetInterval = self.setInterval.bind(self);
const nativeClear = self.clearTimeout.bind(self);   // shares the id space with clearInterval

self.setTimeout = (fn, ms, ...args) => {
  const id = nativeSetTimeout(() => {
    active.delete(id);
    try { if (typeof fn === "function") fn(...args); } catch (e) { logError(e); }
    finishIfIdle();
  }, ms);
  active.add(id);
  return id;
};

self.setInterval = (fn, ms, ...args) => {
  const id = nativeSetInterval(() => {
    try { if (typeof fn === "function") fn(...args); } catch (e) { logError(e); }
  }, ms);
  active.add(id);
  return id;
};

self.clearTimeout = self.clearInterval = (id) => {
  active.delete(id);
  nativeClear(id);
  finishIfIdle();
};

self.addEventListener("unhandledrejection", (e) => { e.preventDefault(); logError(e.reason); });
self.addEventListener("error", (e) => { e.preventDefault(); logError(e.error ?? e.message); });

// ---------- run ----------
self.onmessage = async (event) => {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  try {
    // AsyncFunction lets the user's code use top-level await
    await new AsyncFunction(String(event.data.code))();
  } catch (err) {
    logError(err);   // includes SyntaxError from bad code
  }
  mainFinished = true;
  finishIfIdle();
};