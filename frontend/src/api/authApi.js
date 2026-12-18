import api from "./axios";

export const authApi = {
     signup: (data) => api.post("/api/auth/signup",data),
     login: (data) => api.post("/api/auth/login",data),
     me: ()=>api.get("/api/users/me")
};

