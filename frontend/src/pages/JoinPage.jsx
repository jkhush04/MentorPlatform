import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { sessionApi } from "../api/sessionApi";
import { errorMessage } from "../utils/errors";

export default function JoinPage() {
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    if (user.role !== "STUDENT") {
      setError("Only students can join a session.");
      return;
    }
    sessionApi
      .join(code)
      .then((res) => navigate(`/session/${res.data.id}`, { replace: true }))
      .catch((e) => setError(errorMessage(e)));
  }, [code]);

  return <div className="page">{error ? <p className="error">{error}</p> : <p>Joining session...</p>}</div>;
}