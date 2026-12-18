import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../utils/errors";

export  default function SignupPage(){
    const {signup} = useAuth();
    const navigate = useNavigate();
    const [ form , setForm] = useState({name:"", email:"", password:"", role:"STUDENT"});
    const [error, setError] = useState("");


    const update = (e) => setForm({...form, [e.target.name]:e.target.value});

    const handleSubmit = async(e)=>{
        e.preventDefault();
        setError("");
        try{
            await signup(form);
            navigate("/",{replace:true});
            }
        catch(err){
            setError(errorMessage(err));
            }
        };

  return (
    <div className="card">
      <h2>Sign up</h2>
      <form onSubmit={handleSubmit}>
        <input name="name" placeholder="Name" value={form.name} onChange={update} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={update} required />
        <input name="password" type="password" placeholder="Password (min 8 chars)" value={form.password} onChange={update} required />
        <select name="role" value={form.role} onChange={update}>
          <option value="STUDENT">Student</option>
          <option value="MENTOR">Mentor</option>
        </select>
        <button type="submit">Create account</button>
      </form>
      {error && <p className="error">{error}</p>}
      <p>Already registered? <Link to="/login">Login</Link></p>
    </div>
  );
    }