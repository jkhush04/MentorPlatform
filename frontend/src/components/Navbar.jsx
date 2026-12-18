import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <nav className="navbar">
      <Link to="/">Mentor Platform</Link>
      <span>
        {user.name} ({user.role}) <button onClick={logout}>Logout</button>
      </span>
    </nav>
  );
}