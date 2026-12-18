import {useState} from "react";
import {Link, useLocation , useNavigate} from "react-router-dom";
import {useAuth} from "../context/AuthContext";
import {errorMessage} from "../utils/errors";

export default function LoginPage(){

    const {login} = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error , setError] = useState("");


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        try{
            await login(email, password);
           // console.log("login done");
            navigate(location.state?.from || "/", {replace:true});
            }
        catch(err){
            setError(errorMessage(err));
            }
        };


    return(
        <div className =  "card">
            <h2>Login</h2>
            <form onSubmit = {handleSubmit}>
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="submit">Login</button>
                </form>
                {error &&  <p className="error">{error}</p>}
                <p>No account? <Link to="/signup"> Sign up</Link></p>
                </div>

            );

    }