import {createContext , useContext ,  useEffect , useState} from "react";
import {authApi} from "../api/authApi";
import {getToken , setToken , removeToken } from "../utils/token";

const AuthContext = createContext(null);

export function AuthProvider({children}){

    const [user, setUser] = useState(null);
    const [loading , setLoading] = useState(true);


   useEffect(()=>{
     if(!getToken()){
        setLoading(false);
        return;
        }

        authApi
        .me()
        .then((res)=> setUser(res.data))
        .catch(()=> removeToken())
        .finally(()=> setLoading(false));
   },[]);

 const login = async (email, password) => {
      const {data} = await authApi.login({email, password});
      setToken(data.token);
      setUser(data.user);
    };

const signup = async (form) => {
    await authApi.signup(form);
await login(form.email, form.password);
}

const logout = () =>{
removeToken();
setUser(null);
};

return (
  <AuthContext.Provider value={{ user, loading , login ,signup, logout }}>
    {children}
  </AuthContext.Provider>
);
}

export const useAuth = () => useContext(AuthContext);