import api from "./axios";

export const sessionApi = {
create: (title) => api.post("/api/sessions", {title}),
join: (inviteCode) => api.post("/api/sessions/join", {inviteCode}),
list: ()=> api.get("/api/sessions"),
start: (id) => api.put(`/api/sessions/${id}/start`),
end: (id) => api.put(`/api/sessions/${id}/end`),
get: (id) => api.get(`/api/sessions/${id}`),
getCode: (id) => api.get(`/api/sessions/${id}/code`, { responseType: "arraybuffer" }),
saveCode: (id, buffer) =>
  api.put(`/api/sessions/${id}/code`, buffer, {
    headers: { "Content-Type": "application/octet-stream" },
  }),
messages: (id) => api.get(`/api/sessions/${id}/messages`)
};