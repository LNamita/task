# 🧠 AI Learning Card Generator

A full-stack web app where you enter a learning topic (e.g. _Photosynthesis_,
_Newton's Laws_, _Artificial Intelligence_) and watch **3 learning cards stream
in one-by-one** over a WebSocket connection. Each card has a **title**, a
**key concept** (2–3 sentences), and a **fun fact**.

Built for the _Ask Ainstein — Full Stack Intern Trial Task_.

| Layer | Tech |
| --- | --- |
| Frontend | React + Vite + TypeScript |
| Backend | Node.js + Express + `ws` (WebSocket) |
| AI | Google Gemini, with a **zero-config mock fallback** |
| Communication | WebSockets (one persistent connection, reused for retries) |

---

## ✨ Features

- Topic input box + **Generate** button (with quick-pick topic suggestions).
- Cards **stream in progressively**, one at a time, with skeleton + typing
  loading indicators.
- A visible **Success / Failure mode toggle** to test both scenarios.
- **Failure mode**: cards 1 & 2 succeed, card 3 fails on purpose, a clear error
  is shown, and a **Retry** button regenerates _only_ card 3 — over the **same
  WebSocket connection**.
- Completion banner when all 3 cards finish.
- Connection status indicator with **auto-reconnect**.
- **Bonus:** dark/light mode toggle, animations, typing indicator, responsive
  card grid.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (developed on Node 22)

### 1. Install dependencies

From the project root:

```bash
npm run install:all
```

> This installs the root, `backend/`, and `frontend/` packages.
> (You can also run `npm install` inside each folder manually.)

### 2. (Optional) Add a Gemini API key

The app **runs out-of-the-box with no key** thanks to a built-in mock generator.
To use real AI, copy the example env file and add a key:

```bash
cp backend/.env.example backend/.env
# then edit backend/.env and set GEMINI_API_KEY
```

Get a free key at <https://aistudio.google.com/app/apikey>.
When `GEMINI_API_KEY` is set, the backend automatically switches to Gemini;
otherwise it uses the mock generator. Check which one is active at
<http://localhost:4000/health>.

### 3. Run the app

**Option A — one command (recommended):** from the project root,

```bash
npm run dev
```

This starts the **backend** (`http://localhost:4000`) and the **frontend**
(`http://localhost:5173`) together. Open <http://localhost:5173>.

**Option B — two terminals:**

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

---

## 🔌 How the WebSocket flow works

There is **one persistent WebSocket connection**, opened by the frontend on
load (`useCardSocket` hook) and reused for everything — including retries.

**Client → Server messages**

```jsonc
{ "type": "generate", "topic": "Photosynthesis", "mode": "success" } // or "failure"
{ "type": "retry",    "topic": "Photosynthesis", "index": 2 }        // regenerate one card
```

**Server → Client messages**

```jsonc
{ "type": "status",   "index": 0, "total": 3, "message": "Generating card 1 of 3…" }
{ "type": "card",     "card": { "index": 0, "title": "...", "keyConcept": "...", "funFact": "..." } }
{ "type": "error",    "index": 2, "message": "Card 3 failed to generate..." }
{ "type": "complete", "message": "All 3 cards generated successfully! 🎉" }
```

**Sequence for a normal (success) run:**

1. User enters a topic and clicks **Generate**.
2. Frontend sends a `generate` message over the open socket.
3. For each card `0 → 2`, the backend sends a `status` event (UI shows a loading
   placeholder), generates the card, then sends a `card` event (UI replaces the
   placeholder with the real card).
4. After all 3 cards, the backend sends `complete` → UI shows the success banner.

The protocol types live in `backend/src/types.ts` and are mirrored in
`frontend/src/types.ts`.

---

## ⚠️ How the failure & retry scenario works

1. Flip the toggle to **Failure Mode** and click **Generate**.
2. The backend streams cards 1 and 2 normally.
3. For card 3, the backend **intentionally** sends an `error` event instead of a
   card (`mode === "failure" && index === 2`). It does **not** send `complete`.
4. The UI keeps cards 1 & 2 visible and renders card 3 as an **error card** with
   a clear message and a **Retry** button.
5. Clicking **Retry** sends a `retry` message **on the same WebSocket
   connection**, asking the backend to regenerate just card 3.
6. The backend regenerates card 3 in success mode and finishes with `complete`.

---

## 📁 Project structure

```
.
├── package.json              # root scripts (install:all, dev) via concurrently
├── README.md
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.ts         # Express + WebSocket server, streaming logic
│       ├── cardGenerator.ts  # Gemini call + mock fallback (only file that knows the AI)
│       └── types.ts          # shared WebSocket message contracts
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── main.tsx
        ├── App.tsx               # layout, mode + theme state
        ├── types.ts              # client mirror of the protocol
        ├── styles.css            # theming, animations, skeletons
        ├── hooks/
        │   └── useCardSocket.ts  # owns the WS connection + all socket state
        └── components/
            ├── TopicInput.tsx
            ├── ModeToggle.tsx
            └── LearningCardView.tsx  # loading / done / error states
```

---

## 🧭 Key technical decisions

- **Standalone `ws` server (not Next.js API routes):** a long-lived, full-duplex
  WebSocket is exactly what the task needs, and a dedicated server keeps the
  streaming logic explicit and easy to read.
- **One connection, reused for retries:** the requirement is that Retry uses the
  *same* connection, so all socket state lives in a single `useCardSocket` hook
  that opens the connection once and exposes `generate` / `retry`.
- **Provider abstraction + mock fallback:** the rest of the app only calls
  `generateCard()`. Swapping Gemini for OpenAI would touch one file, and the mock
  fallback means a reviewer can run the project with zero setup.
- **Artificial per-card delay (~900ms):** makes the one-by-one streaming clearly
  visible regardless of how fast the AI responds.
- **Server-driven failure injection:** failure mode is enforced on the backend,
  so it's a real streamed error path, not a UI fake.

---

## 📝 Assumptions & extras

- **Assumption:** "stream cards one-by-one" means streaming at the *card* level
  (one full card per WebSocket message), which matches the card-based UI. Token
  level streaming would be a natural next step.
- **Assumption:** Retry regenerates only the failed card, not the whole deck.
- **Extras added (bonus):** dark/light theme toggle, slide-in + shimmer
  animations, typing indicator, topic suggestion chips, connection status with
  auto-reconnect, and a `/health` endpoint reporting the active AI provider.

## 🔮 With more time

- Token-by-token streaming from Gemini for a true "typing" effect.
- Persist generated decks / history.
- Tests (protocol unit tests + an end-to-end WebSocket test) and CI.
- Configurable card count and difficulty level.
