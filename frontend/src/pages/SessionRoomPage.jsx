import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { sessionApi } from "../api/sessionApi";
import { errorMessage } from "../utils/errors";
import CodeEditorPanel from "../components/room/CodeEditorPanel";
import ChatPanel from "../components/room/ChatPanel";
import ExecutionPanel from "../components/room/ExecutionPanel";
import VideoPanel from "../components/room/VideoPanel";

export default function SessionRoomPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [doc, setDoc] = useState(null);


const refresh = () =>
    sessionApi.get(id).then((res) => setSession(res.data));

 useEffect(()=>{
     refresh().catch((e)=> setError(errorMessage(e)));
     },[id]);



  // keep status and participants fresh until the session ends
  useEffect(() => {
    if (!session || session.status === "ENDED") return;
    const t = setInterval(() => {
      refresh().catch((e) => console.error("Session poll failed", e));
    }, 3000);
    return () => clearInterval(t);
  }, [id, session?.status]);


  const act = (fn) =>
    fn(id).then((res) => setSession(res.data)).catch((e) => setError(errorMessage(e)));

  if (error) return <div className="page"><p className="error">{error}</p></div>;
  if (!session) return <div className="page"><p>Loading...</p></div>;

  const isMentor = user.role === "MENTOR";

  return (
    <div className="room-wrap">
      <div className="room-header">
        <strong>{session.title}</strong>
        <span>Status: {session.status}</span>
        <span>Student: {session.student ? session.student.name : "not joined yet"}</span>
        {isMentor && (
          <span>Invite link: {window.location.origin}/join/{session.inviteCode}</span>
        )}
        {isMentor && session.status === "CREATED" && (
          <button disabled={!session.student} onClick={() => act(sessionApi.start)}>
            Start
          </button>
        )}
        {isMentor && session.status !== "ENDED" && (
          <button onClick={() => act(sessionApi.end)}>End</button>
        )}
      </div>

      <div className="room">
      <div className="panel editor">
        {session.status === "CREATED" ? (
          <p style={{ padding: 16 }}>
            {isMentor
              ? "Waiting for the student to join, then press Start."
              : "Waiting for the mentor to start the session..."}
          </p>
        ) : (
          <CodeEditorPanel
            sessionId={session.id}
            userName={user.name}
            readOnly={session.status === "ENDED"}
            onEnded={() => refresh().catch(()=>{})}
            onDocReady={setDoc}
          />
        )}
      </div>
        <div className="panel chat">
          <ChatPanel sessionId={session.id} currentUserId={user.id} active={session.status === "ACTIVE"} />
        </div>
        <div className="panel exec">
          <ExecutionPanel doc={doc} userName={user.name} active={session.status === "ACTIVE"} />
        </div>
       <div className="panel video">
         <VideoPanel
           sessionId={session.id}
           currentUserId={user.id}
           isMentor={isMentor}
           active={session.status === "ACTIVE"}
         />
       </div>
      </div>
    </div>
  );
}