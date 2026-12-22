import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import { getToken } from "../../utils/token";

// STUN only helps browsers discover their public address. Strict networks need TURN too.
const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

const STATUS_TEXT = {
  starting: "Starting camera...",
  waiting: "Waiting for the other person...",
  new: "Connecting...",
  connecting: "Connecting...",
  connected: "Connected",
  disconnected: "Other person disconnected",
  failed: "Connection failed",
  closed: "Call ended",
};

export default function VideoPanel({ sessionId, currentUserId, isMentor, active }) {
  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState("starting");
  const [error, setError] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    const instance = Math.random().toString(36).slice(2);   // identifies this page load
    let client = null;
    let stream = null;
    let pc = null;
    let peerInstance = null;      // mentor: which student page load we are calling
    let pendingCandidates = [];   // ICE candidates that arrived before the remote description

    setStatus("starting");
    setError("");

    const send = (type, data) => {
      if (!client?.connected) return;
      client.publish({
        destination: `/app/session/${sessionId}/signal`,
        body: JSON.stringify({ type, instance, data }),
      });
    };

    const closePeer = () => {
      if (!pc) return;
      pc.ontrack = null;
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.close();
      pc = null;
    };

    const createPeer = () => {
      closePeer();
      pendingCandidates = [];
      const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pc = peer;

      stream.getTracks().forEach((track) => peer.addTrack(track, stream));

      peer.onicecandidate = (e) => {
        if (e.candidate) send("candidate", e.candidate);
      };
      peer.ontrack = (e) => {
        if (remoteRef.current) remoteRef.current.srcObject = e.streams[0];
      };
      peer.onconnectionstatechange = () => setStatus(peer.connectionState);
      return peer;
    };

    const flushCandidates = async () => {
      const queued = pendingCandidates;
      pendingCandidates = [];
      for (const c of queued) {
        try { await pc.addIceCandidate(c); } catch (e) { console.warn("ICE candidate rejected", e); }
      }
    };

    // ----- mentor side: start (or restart) a call to this student page -----
    const startCall = async (studentInstance) => {
      const alive = pc && !["closed", "failed"].includes(pc.connectionState);
      if (studentInstance === peerInstance && alive) return;   // already calling this page
      peerInstance = studentInstance;

      const peer = createPeer();
      setStatus("connecting");
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      send("offer", peer.localDescription);
    };

    // ----- student side: answer an offer -----
    const handleOffer = async (offer) => {
      const peer = createPeer();
      setStatus("connecting");
      await peer.setRemoteDescription(offer);
      await flushCandidates();
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      send("answer", peer.localDescription);
    };

    // ----- mentor side: the student answered -----
    const handleAnswer = async (answer) => {
      if (!pc || pc.signalingState !== "have-local-offer") return;   // stale answer
      await pc.setRemoteDescription(answer);
      await flushCandidates();
    };

    const handleCandidate = async (candidate) => {
      if (!pc || !pc.remoteDescription) {
        pendingCandidates.push(candidate);
        return;
      }
      try { await pc.addIceCandidate(candidate); } catch (e) { console.warn("ICE candidate rejected", e); }
    };

    const onSignal = (frame) => {
      const msg = JSON.parse(frame.body);
      if (msg.from === currentUserId) return;   // my own message coming back

      const run = (promise) =>
        promise.catch((e) => {
          console.error("Signaling error", e);
          setError("Video error: " + e.message);
        });

      switch (msg.type) {
        case "join":
          send("present");                                   // tell the newcomer I'm here
          if (isMentor) run(startCall(msg.instance));
          break;
        case "present":
          if (isMentor) run(startCall(msg.instance));
          break;
        case "offer":
          if (!isMentor) run(handleOffer(msg.data));
          break;
        case "answer":
          if (isMentor) run(handleAnswer(msg.data));
          break;
        case "candidate":
          run(handleCandidate(msg.data));
          break;
      }
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (e) {
        if (!cancelled) setError("Could not use camera/microphone: " + e.message);
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (localRef.current) localRef.current.srcObject = stream;
      setMicOn(true);
      setCamOn(true);
      setStatus("waiting");

      client = new Client({
        brokerURL: import.meta.env.VITE_WS_CHAT_URL,
        reconnectDelay: 5000,
        beforeConnect: (c) => {
          c.connectHeaders = { Authorization: `Bearer ${getToken()}` };
        },
        onConnect: () => {
          client.subscribe(`/topic/session/${sessionId}/signal`, onSignal);
          client.subscribe("/user/queue/errors", (f) => setError(JSON.parse(f.body).message));
          send("join");
        },
        onStompError: (frame) => setError(frame.headers["message"] || "Signaling error"),
      });
      client.activate();
    })();

    return () => {
      cancelled = true;
      client?.deactivate();
      closePeer();
      stream?.getTracks().forEach((t) => t.stop());   // turns the camera light off
      streamRef.current = null;
      if (localRef.current) localRef.current.srcObject = null;
      if (remoteRef.current) remoteRef.current.srcObject = null;
    };
  }, [sessionId, active, currentUserId, isMentor]);

  const toggle = (kind) => {
    const stream = streamRef.current;
    if (!stream) return;
    const tracks = kind === "audio" ? stream.getAudioTracks() : stream.getVideoTracks();
    const next = !tracks.some((t) => t.enabled);
    tracks.forEach((t) => (t.enabled = next));
    kind === "audio" ? setMicOn(next) : setCamOn(next);
  };

  if (!active) {
    return <div className="video-idle">Video is available while the session is live.</div>;
  }

  return (
    <div className="video-panel">
      <video ref={remoteRef} className="video-remote" autoPlay playsInline />
      <video ref={localRef} className="video-local" autoPlay playsInline muted />

      {error && <div className="video-error">{error}</div>}

      <div className="video-bar">
        <button onClick={() => toggle("audio")}>{micOn ? "Mute" : "Unmute"}</button>
        <button onClick={() => toggle("video")}>{camOn ? "Camera off" : "Camera on"}</button>
        <span>{STATUS_TEXT[status] ?? status}</span>
      </div>
    </div>
  );
}