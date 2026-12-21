import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import { getToken } from "../../utils/token";
import { sessionApi } from "../../api/sessionApi";

export default function ChatPanel({ sessionId, currentUserId, active }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("connecting");
  const [error, setError] = useState("");
  const clientRef = useRef(null);
  const listRef = useRef(null);

  // merge by id, so a message that arrives twice (live + history) shows once
  const addMessages = (incoming) =>
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      incoming.forEach((m) => byId.set(m.id, m));
      return [...byId.values()].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
    });

  const loadHistory = () =>
    sessionApi
      .messages(sessionId)
      .then((res) => addMessages(res.data))
      .catch((e) => console.error("Could not load chat history", e));

  useEffect(() => {
    // not live (lobby or ended): history only, no connection
    if (!active) {
      setStatus(active ? "connecting" : "chat closed");
      loadHistory();
      return;
    }

    const client = new Client({
      brokerURL: import.meta.env.VITE_WS_CHAT_URL,
      reconnectDelay: 5000,
      // runs before every (re)connect, so the token is always current
      beforeConnect: (c) => {
        c.connectHeaders = { Authorization: `Bearer ${getToken()}` };
      },
      onConnect: () => {
        setStatus("connected");
        setError("");
        client.subscribe(`/topic/session/${sessionId}/chat`, (frame) =>
          addMessages([JSON.parse(frame.body)])
        );
        client.subscribe("/user/queue/errors", (frame) =>
          setError(JSON.parse(frame.body).message)
        );
        // subscribe first, then load history, so nothing falls in the gap
        loadHistory();
      },
      onWebSocketClose: () => setStatus("disconnected"),
      onStompError: (frame) => setError(frame.headers["message"] || "Chat error"),
    });

    client.activate();
    clientRef.current = client;

    return () => {
      client.deactivate();
      clientRef.current = null;
    };
  }, [sessionId, active]);

  // keep the newest message in view
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const send = (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !clientRef.current?.connected) return;
    setError("");
    clientRef.current.publish({
      destination: `/app/session/${sessionId}/chat`,
      body: JSON.stringify({ content }),
    });
    setText("");
  };

  return (
    <div className="chat-panel">
      <div className="chat-status">Chat: {status}</div>

      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && <p className="chat-empty">No messages yet.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`chat-msg ${m.senderId === currentUserId ? "mine" : ""}`}>
            <div className="chat-meta">
              {m.senderName} · {new Date(m.createdAt).toLocaleTimeString()}
            </div>
            <div className="chat-text">{m.content}</div>
          </div>
        ))}
      </div>

      {error && <div className="chat-error">{error}</div>}

      <form className="chat-form" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={active ? "Type a message..." : "Chat opens when the session is live"}
          maxLength={2000}
          disabled={!active || status !== "connected"}
        />
        <button type="submit" disabled={!active || status !== "connected"}>Send</button>
      </form>
    </div>
  );
}