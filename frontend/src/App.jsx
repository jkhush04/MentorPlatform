import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import DashboardPage from "./pages/DashboardPage";
import JoinPage from "./pages/JoinPage";
import SessionRoomPage from "./pages/SessionRoomPage";


export default function App(){
    return(
        <>
        <Navbar/>
        <Routes>
            <Route path="/login" element ={<LoginPage/>}/>
            <Route path="/signup" element ={<SignupPage/>}/>
             <Route path="/" element = {<ProtectedRoute><DashboardPage/></ProtectedRoute>}/>
               <Route path="/join/:code"  element = {<ProtectedRoute><JoinPage/></ProtectedRoute>}/>
                <Route path="/session/:id" element = {<ProtectedRoute><SessionRoomPage/></ProtectedRoute>}/>

                </Routes>
                </>
        );
    }