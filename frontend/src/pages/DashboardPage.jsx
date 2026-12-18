import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { sessionApi } from "../api/sessionApi";
import { errorMessage } from "../utils/errors";

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const load = () =>
    sessionApi.list().then((res) => setSessions(res.data)).catch((e) => setError(errorMessage(e)));

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await sessionApi.create(title);
      setTitle("");
      navigate(`/session/${data.id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await sessionApi.join(code);
      navigate(`/session/${data.id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="page">
      <h2>Dashboard</h2>

      {user.role === "MENTOR" ? (
        <form onSubmit={handleCreate} className="row">
          <input placeholder="Session title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <button type="submit">Create session</button>
        </form>
      ) : (
        <form onSubmit={handleJoin} className="row">
          <input placeholder="Invite code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <button type="submit">Join session</button>
        </form>
      )}
      {error && <p className="error">{error}</p>}

      <h3>My sessions</h3>
      {sessions.length === 0 && <p>No sessions yet.</p>}
      <ul className="sessions">
        {sessions.map((s) => (
          <li key={s.id}>
            <Link to={`/session/${s.id}`}>{s.title}</Link>
            <span> {s.status} · {new Date(s.createdAt).toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}