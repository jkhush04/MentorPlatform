# Mentor Platform

A 1-on-1 live mentoring platform. A mentor creates a session and shares an invite link. The student joins, and both work in one room with a **shared code editor**, **chat**, **video call**, and a **JavaScript runner**, all in real time. Sessions and their history (code and chat) are saved, so they can be reviewed later.

<!-- Add a screenshot of the session room here: -->
![Session room](docs/screenshots/room.png)

## Features

- **Accounts and roles:** sign up as a Mentor or a Student, with JWT login and role-based rules (only mentors create, start, and end sessions).
- **Sessions:** create a session, share an invite link/code, student joins, mentor starts and ends it. Status flows `CREATED → ACTIVE → ENDED`, and every status changes what you can do in the room.
- **Live collaborative editor:** Monaco editor with conflict-free real-time sync (Yjs). Both people can type at once, see each other's cursors, and nothing is overwritten.
- **Saved code:** the document is stored in PostgreSQL, so refreshing, late joining, and reviewing an ended session all work.
- **Chat:** real-time messages over STOMP, saved to the database and loaded as history.
- **Video call:** peer-to-peer WebRTC with mute and camera toggles. Media never passes through the server.
- **Run JavaScript:** code runs in a sandboxed Web Worker in the browser (5-second limit), and the output is shared with both people.
- **Instant updates:** session changes (student joined, started, ended) are pushed to the room, with no polling.
- **History:** a dashboard lists all your past and current sessions.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), React Router, Axios, Monaco Editor, Yjs, y-websocket, y-monaco, @stomp/stompjs |
| Backend | Java 21, Spring Boot 3, Spring Security (JWT), Spring Data JPA, Spring WebSocket + STOMP |
| Database | PostgreSQL |
| Real-time | Raw WebSocket (editor relay), STOMP (chat, signaling, status), WebRTC (video) |

## Architecture

```mermaid
flowchart LR
    A["Browser A (mentor)"]
    B["Browser B (student)"]
    subgraph S["Spring Boot server"]
        R["REST API + JWT filter"]
        E["Editor relay (raw WebSocket)"]
        T["STOMP broker (chat, signaling, status)"]
    end
    D[("PostgreSQL")]

    A -- "REST" --> R
    B -- "REST" --> R
    A -- "Yjs updates" --> E
    B -- "Yjs updates" --> E
    A -- "STOMP" --> T
    B -- "STOMP" --> T
    A <-. "WebRTC audio/video" .-> B
    R --> D
    T --> D
```

### How the real-time parts work

- **Editor.** Each browser keeps a Yjs document. Typing creates small binary updates that are sent over a WebSocket to `/ws/editor/{sessionId}`. The server authenticates the connection, then forwards every message to the other participant in that session. It never needs to understand Yjs. The browsers merge the edits, and Yjs guarantees both end up with identical text. Every second after a change, the browser saves the full document state to the server (`PUT /api/sessions/{id}/code`), and loads it before connecting.
- **Chat.** A message is sent to `/app/session/{id}/chat`. The server takes the sender from the JWT, validates and saves the message, then broadcasts it to `/topic/session/{id}/chat`. The sender sees their message when the broadcast comes back, so what is shown is always what was saved.
- **Video.** The server only relays WebRTC *signaling* (offer, answer, ICE candidates) over `/topic/session/{id}/signal`. The mentor makes the offer, and once both browsers have exchanged their details, audio and video flow directly between them.
- **Status events.** After `join`, `start`, or `end` is committed to the database, the server publishes a small notification to `/topic/session/{id}/status`. The room page then refetches the session once.
- **Code execution.** The code runs in a Web Worker created for each run. It has no DOM and no access to the app's storage, network APIs are removed, and the run is killed after 5 seconds. Output lines are written into the shared Yjs document, so both people see them.

## Data model

| Table | Purpose |
|---|---|
| `users` | id, name, email (unique), password hash (BCrypt), role (`MENTOR` / `STUDENT`) |
| `sessions` | mentor, student (null until joined), title, invite code (unique), status, created/started/ended times |
| `code_snapshots` | one row per session: the Yjs document state (`bytea`) |
| `chat_messages` | session, sender, content, created time |

## API

All endpoints except `/api/auth/**` need `Authorization: Bearer <token>`.

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/signup` | public | register |
| POST | `/api/auth/login` | public | get a JWT |
| GET | `/api/users/me` | any user | current user |
| POST | `/api/sessions` | mentor | create a session |
| POST | `/api/sessions/join` | student | join with an invite code |
| GET | `/api/sessions` | any user | my sessions (history) |
| GET | `/api/sessions/{id}` | participants | session details |
| PUT | `/api/sessions/{id}/start` | mentor | start (needs a joined student) |
| PUT | `/api/sessions/{id}/end` | mentor | end |
| GET / PUT | `/api/sessions/{id}/code` | participants | load / save the editor snapshot (saving only while active) |
| GET | `/api/sessions/{id}/messages` | participants | chat history |

**Real-time endpoints**

| Endpoint | Protocol | Notes |
|---|---|---|
| `/ws/editor/{sessionId}?token=<jwt>` | raw WebSocket | participants only, active sessions only |
| `/ws/chat` | STOMP | token sent in the STOMP `CONNECT` header |
| `/app/session/{id}/chat`, `/app/session/{id}/signal` | STOMP send | chat messages and WebRTC signaling |
| `/topic/session/{id}/chat`, `.../signal`, `.../status` | STOMP subscribe | participants only, anything else is denied |
| `/user/queue/errors` | STOMP subscribe | errors for the sender only |

## Getting started

### Prerequisites

- Java 21, Node.js 18+, Docker (or a local PostgreSQL)

### 1. Database

```bash
docker run --name mentor-db -e POSTGRES_DB=mentor_platform -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=change_me -p 5432:5432 -d postgres:16
```

### 2. Backend

Copy `backend/src/main/resources/application-local.properties.example` to `application-local.properties` (it is git-ignored) and fill it in:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/mentor_platform
spring.datasource.username=postgres
spring.datasource.password=change_me
jwt.secret=<base64 secret, generate with: openssl rand -base64 32>
```

Then run it (tables are created automatically on the first start):

```bash
cd backend
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

The API starts on `http://localhost:8080`.

### 3. Frontend

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080/ws/editor
VITE_WS_CHAT_URL=ws://localhost:8080/ws/chat
```

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 4. Try it with two people on one computer

1. Sign up a **Mentor** in a normal browser window and a **Student** in an incognito window.
2. The mentor creates a session and copies the invite link. The student opens it.
3. The mentor presses **Start**. The editor, chat, video, and runner all become live.
4. Two windows on one machine can't always share one webcam. For the second window, you can start Chrome with `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`.

## Project structure

```
MentorPlatform/
├── backend/src/main/java/com/mentorplatform/backend/
│   ├── auth/  user/  session/        accounts, JWT login, session lifecycle
│   ├── editor/                       WebSocket relay + code snapshots
│   ├── chat/                         STOMP chat + persisted history
│   ├── signaling/                    WebRTC signaling
│   ├── security/                     JWT service/filter, STOMP auth interceptor
│   ├── config/  common/              WebSocket/STOMP config, error handling
└── frontend/src/
    ├── api/  context/  hooks/  utils/
    ├── pages/                        login, signup, dashboard, join, session room
    ├── components/room/              editor, chat, video, execution panels
    └── workers/                      sandboxed JavaScript runner
```

## Security notes

- Passwords are hashed with BCrypt. The API is stateless (JWT), and the user's id always comes from the verified token, never from request bodies.
- Every session endpoint checks that the caller is a participant, and role rules are enforced on the server (not only hidden in the UI).
- WebSocket connections are authenticated during the handshake (editor) or the STOMP `CONNECT` (chat, video, status). STOMP subscriptions are deny-by-default, and only a session's participants can subscribe to its topics.
- Editor connections and saves are only allowed while a session is `ACTIVE`, and open editor sockets are closed when the session ends.
- User code never runs on the server. It runs in a worker with a time limit and no access to the app's storage. Removing network APIs inside the worker is best-effort, not a hard security boundary.

## Design decisions

- **Yjs (CRDT) instead of sending the whole text.** Sending full text means the last writer wins and edits get lost. Yjs merges concurrent edits correctly, and the server can stay a simple relay.
- **Notify, then fetch.** Pushed status events carry only "something changed", and the client refetches over REST. This keeps one source of truth for the data shape.
- **After-commit events.** Notifications and socket closing happen only after the database transaction commits, so clients never act on a change that didn't save.
- **Snapshots saved by the browsers.** The relay doesn't understand Yjs, so it can't rebuild the document. Each client saves the merged state instead, and applying the same snapshot twice is harmless in Yjs.

## Known limitations and roadmap

- Video uses only a public STUN server. Some strict networks need a TURN relay.
- The STOMP broker is in-memory, so it works for a single server instance. Scaling out would need an external broker.
- The JWT is stored in `localStorage` (simple, but exposed if the page has an XSS bug).
- Code execution supports JavaScript only. Other languages would need a server-side sandbox.
- Chat, video, and status each open their own STOMP connection. A shared connection would be cleaner.
- To do: automated tests, refresh tokens, TURN server, deployment.