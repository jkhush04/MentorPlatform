import { useEffect, useRef } from "react";
import { Client } from "@stomp/stompjs";
import { getToken } from "../utils/token";

// Calls onChange whenever the server says the session changed,
// and once on every (re)connect to catch anything missed while offline.
export function useSessionEvents(sessionId, enabled, onChange) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!enabled) return;

    const client = new Client({
      brokerURL: import.meta.env.VITE_WS_CHAT_URL,
      reconnectDelay: 5000,
      beforeConnect: (c) => {
        c.connectHeaders = { Authorization: `Bearer ${getToken()}` };
      },
      onConnect: () => {
        client.subscribe(`/topic/session/${sessionId}/status`, () => onChangeRef.current());
        onChangeRef.current();   // catch-up fetch
      },
    });
    client.activate();

    return () => {
      client.deactivate();
    };
  }, [sessionId, enabled]);
}