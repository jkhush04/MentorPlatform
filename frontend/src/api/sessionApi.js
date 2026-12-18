import api from "./axios";

export const sessionApi = {
create: (title) => api.post("/api/sessions", {title}),
join: (inviteCode) => api.post("/api/sessions/join", {inviteCode}),
list: ()=> api.get("/api/sessions"),
start: (id) => api.put(`/api/sessions/${id}/start`),
end: (id) => api.put(`/api/sessions/${id}/end`),
get: (id) => api.get(`/api/sessions/${id}`)
};