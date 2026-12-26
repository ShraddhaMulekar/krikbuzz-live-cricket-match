# Architecture

## Overview

A real-time cricket match companion platform built with a **React (Vite)** frontend and a **Node.js / Express + MongoDB (Mongoose)** backend. It simulates live T20 matches ball-by-ball, broadcasts updates over **WebSockets** (with optional **Redis Pub/Sub** fan-out), supports **over-by-over run predictions & leaderboards**, **moderated live chat**, and **AI-powered commentary, innings summaries, and Q&A** (Gemini / Groq with deterministic fallbacks).

---

## System Diagram

```
flowchart LR
    Client["React SPA (Vite)"] -->|REST + JWT| API["Express API Server"]
    Client <-->|WebSocket /ws?matchId&since| Hub["WS Hub (ws/hub.js)"]
    API --> Mongo[("MongoDB")]
    API --> Sim["Match Simulator (services/simulator.js)"]
    Sim --> Mongo
    Sim --> Scoring["Prediction Scoring (services/scoring.js)"]
    Scoring --> Mongo
    Sim -->|broadcastToMatch| Hub
    API --> AI["AI Service (services/ai.js)"]
    AI -->|HTTPS| LLM["Gemini / Groq API"]
    Hub <-->|Optional Pub/Sub| Redis[("Redis")]
```

### Key Components
- **Frontend (`src/`)**: React app with routes for Matches, Live, Predict, Leaderboard, Chat, Ask, Admin, Login, and Signup. Uses `api/client.js` for REST calls and `hooks/useMatchSocket.js` for real-time match state and ball catch-up (`since` cursor).
- **Express API (`app.js`, `index.js`)**: Mounts `/api/health`, `/api/auth`, and `/api/matches` (matches, balls, simulate, predictions, leaderboard, chat, ask).
- **WebSocket Hub (`ws/hub.js`)**: Upgrades `/ws?matchId=<id>&since=<seq>`, sends current `match` snapshot and missed `ball` events, and fans out live events locally (or across instances via Redis Pub/Sub when `REDIS_URL` is configured).
- **Match Simulator (`services/simulator.js`)**: Runs ball-by-ball T20 simulation, ensures the demo match exists, persists `Ball` documents, advances innings, and triggers prediction scoring (`services/scoring.js`) and WS broadcasts.
- **AI Service (`services/ai.js`)**: Handles `moderateMessage`, `generateBallCommentary`, `answerMatchQuestion`, and `generateInningsSummary` using Gemini (`GEMINI_API_KEY`) or Groq (`GROQ_API_KEY`) with built-in deterministic fallbacks.
- **Middleware (`middlewares/`)**: `authMiddleware` (JWT verification), `adminMiddleware` (role check for `admin`), and `chatRateLimit` (rate limiting on chat posts).

---

## Data Model

All data is stored in MongoDB using Mongoose schemas in `models/`:

```
erDiagram
    USER ||--o{ PREDICTION : submits
    USER ||--o{ CHAT_MESSAGE : sends
    MATCH ||--o{ BALL : has
    MATCH ||--o{ PREDICTION : receives
    MATCH ||--o{ CHAT_MESSAGE : contains

    USER {
        ObjectId _id PK
        string name "minlength 3"
        string email UK "lowercase"
        string password "hashed, stripped in toJSON"
        string role "fan | admin"
    }
    MATCH {
        string _id PK
        string title
        string[] teams
        string batting
        string bowling
        string status "live | upcoming | completed"
        string format "default T20"
        number overs "default 20"
        number innings "default 1"
        number cycle "default 1"
        number target "nullable"
    }
    BALL {
        ObjectId _id PK
        string matchId FK
        number seq "unique with matchId"
        number cycle
        number innings
        number over
        number ball
        number runs
        string extra "nullable"
        number extraRuns
        number total
        boolean legal
        boolean wicket
        string batter
        string bowler
        string summary
        string commentary "nullable"
    }
    PREDICTION {
        ObjectId _id PK
        string matchId FK
        number cycle
        number innings
        number over
        ObjectId userId FK
        string userName
        string bucket "0-5 | 6-10 | 11+"
        number points "nullable"
        number actualRuns "nullable"
        string actualBucket "nullable"
        Date scoredAt "nullable"
    }
    CHAT_MESSAGE {
        ObjectId _id PK
        string matchId FK
        ObjectId userId FK
        string userName
        string text "maxlength 500"
    }
```

### Indexes & Invariants
- **`Ball`**: Unique compound index `{ matchId: 1, seq: 1 }` guarantees strict ball ordering and idempotent catch-up via `?since=<seq>`.
- **`Prediction`**: Unique compound index `{ matchId: 1, cycle: 1, innings: 1, over: 1, userId: 1 }` enforces one prediction per user per over.
- **`ChatMessage`**: Compound index `{ matchId: 1, createdAt: -1 }` supports fast reverse-chronological chat history queries.
- **`User`**: Unique `email`; `toJSON` transform strips `password` and `__v`.

---

## Required Endpoints

All endpoints are preserved exactly as implemented in `app.js` and `routes/`:

| Method | Endpoint | Auth | Handler |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check (`{ status: "ok" }`) |
| `POST` | `/api/auth/signup` | Public | `SignupController` |
| `POST` | `/api/auth/login` | Public | `LogInController` |
| `GET` | `/api/matches` | Public | `listMatches` |
| `GET` | `/api/matches/:id` | Public | `getMatch` |
| `GET` | `/api/matches/:id/balls` | Public | `listBalls` |
| `POST` | `/api/matches/:id/simulate` | JWT + Admin | `simulateMatch` |
| `POST` | `/api/matches/:id/predictions` | JWT | `createPrediction` |
| `GET` | `/api/matches/:id/predictions/mine` | JWT | `getMyPredictions` |
| `GET` | `/api/matches/:id/leaderboard` | Public | `getLeaderboard` |
| `GET` | `/api/matches/:id/chat` | JWT | `listChatMessages` |
| `POST` | `/api/matches/:id/chat` | JWT + Rate Limit | `postChatMessage` |
| `POST` | `/api/matches/:id/ask` | JWT | `askMatch` |
| `WS` | `/ws?matchId=<id>&since=<seq>` | Public | `initWebSocketHub` |

---

## Trade-offs & Decisions

| Decision | Why we chose it | Trade-off / Downside | Alternative considered |
| :--- | :--- | :--- | :--- |
| **Raw `ws` WebSocket hub with `since` cursor** | Low overhead and deterministic replay of missed balls on reconnect | Must manage rooms, ping/heartbeat, and message framing manually | Socket.IO or SSE |
| **Optional Redis Pub/Sub for WS fan-out** | Works locally with zero extra infra while scaling to multiple API instances in production | Single-node mode if `REDIS_URL` is unset | Always-on Redis / message broker |
| **MongoDB with string `_id` for `Match`** | Human-readable match IDs in URLs and flexible document schemas | No DB-enforced foreign keys; relies on application logic and compound indexes | PostgreSQL |
| **LLM calls with deterministic fallbacks** | App stays functional (moderation, commentary, Q&A) even without API keys or during rate limits | Fallback answers/commentary are less dynamic than live LLM output | Hard dependency on LLM API |
| **Denormalized `userName` in `ChatMessage` & `Prediction`** | Fast reads for chat feeds and leaderboards without `$lookup` joins | Renaming a user won't retroactively update old messages/predictions | Join against `User` on every read |
| **In-memory `chatRateLimit` middleware** | Simple, zero-dependency spam protection for chat | Resets on server restart and doesn't share state across multiple instances | Redis-backed rate limiter |
| **JWT stateless auth** | Easy to use across REST requests without server-side session storage | Cannot immediately revoke an issued token before expiry without a blocklist | Cookie-based sessions in Redis |
| **Hardcoded public DNS (`8.8.8.8`, `8.8.4.4`) in `config/db.js`** | Avoids SRV lookup issues on restrictive local networks | May fail in air-gapped or corporate environments that block external DNS | Rely on system DNS |
