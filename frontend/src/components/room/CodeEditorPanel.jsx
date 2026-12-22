import { useEffect, useState, useRef } from "react";
import Editor from "@monaco-editor/react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { MonacoBinding } from "y-monaco";
import { getToken } from "../../utils/token";
import { toArrayBuffer } from "../../utils/bytes";
import { sessionApi } from "../../api/sessionApi";

export default function CodeEditorPanel({ sessionId, userName, readOnly , onEnded, onDocReady}) {
  const [editor, setEditor] = useState(null);
  const [status, setStatus] = useState(readOnly ? "session ended (read-only)" : "connecting");
 const [ ended, setEnded] = useState(false);

const locked = readOnly || ended;

  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  // (b) next to the other refs near the top
  const onDocReadyRef = useRef(onDocReady);
  onDocReadyRef.current = onDocReady;

 useEffect(() => {
    if (readOnly) setStatus("session ended (read-only)");
  }, [readOnly]);

  useEffect(() => {
    if (!editor) return;

    let cancelled = false;
    let cleanup = () => {};

    (async () => {
      const doc = new Y.Doc();

      // 1. Load the saved state BEFORE connecting, so we start from the stored code
      try {
        const { data } = await sessionApi.getCode(sessionId);
        if (data && data.byteLength > 0) Y.applyUpdate(doc, new Uint8Array(data));
      } catch (e) {
        console.error("Could not load saved code", e);
      }

      // The effect may have been cleaned up while we were waiting (StrictMode, navigation)
      if (cancelled) {
        doc.destroy();
        return;
      }

      // 2. Live sync only for sessions that haven't ended
      let provider = null;
      if (!lockedRef.current) {
        provider = new WebsocketProvider(import.meta.env.VITE_WS_URL, sessionId, doc, {
          params: { token: getToken() },
        });
        provider.on("status", (e) => setStatus(e.status));
        provider.awareness.setLocalStateField("user", { name: userName });


        provider.on("closed", ({code})=>{
                 if(code === 4410){
                     setEnded(true);
                     setStatus("session ended (read-only)");
                    onEndedRef.current?.();
                 }

        });
      }



      const binding = new MonacoBinding(
        doc.getText("code"),
        editor.getModel(),
        new Set([editor]),
        provider?.awareness
      );


        onDocReadyRef.current?.(doc);

      // 3. Save a snapshot 1s after the last change (local or remote)
      let timer;
      const onUpdate = () => {
        if (lockedRef.current) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          sessionApi
            .saveCode(sessionId, toArrayBuffer(Y.encodeStateAsUpdate(doc)))
            .catch((e) => console.error("Could not save code", e));
        }, 1000);
      };
      doc.on("update", onUpdate);

      cleanup = () => {
        clearTimeout(timer);
        doc.off("update", onUpdate);
        binding.destroy();
        provider?.destroy();
        doc.destroy();
        onDocReadyRef.current?.(null);
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [editor, sessionId]);

  return (
    <div className="editor-panel">
      <div className="editor-status">Editor: {status}</div>
      <div className="editor-body">
        <Editor
          height="100%"
          defaultLanguage="javascript"
          theme="vs-dark"
          onMount={(ed) => setEditor(ed)}
          options={{ minimap: { enabled: false }, fontSize: 14, readOnly }}
        />
      </div>
    </div>
  );
}