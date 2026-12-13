# Society League Auction Portal

A local-only, real-time draft manager web application built to run society league cricket matches. This portal runs fully on your laptop with a local SQLite database and Socket.IO real-time event broadcasting, allowing league administrators to conduct players drafting seamlessly.

## Working with leagues

Set `OPERATOR_PASSWORD` in `server/.env` and start or restart the server. Open `http://localhost:5173/operator` and enter that shared password. The operator session lasts up to 12 hours and ends on sign-out or server restart. The password and sessions require no database setup.

Spectators can open `http://localhost:5173/` and choose a league. Use **Spectator view** in the operator sidebar to open the direct link and share it. On other devices connected to the same local network, use the host computer's LAN IP in place of `localhost`, for example `http://192.168.1.20:5173/live/default`.

After signing in, choose an existing league or create a new one. Each league has its own players, teams, rules, auction progress, and results. Use **Change league** in the header to switch. The original `server/database/auction.db` is preserved as the first league; new leagues are stored in separate `server/database/league-<id>.db` files. Back up all of these files together to retain every league and the league list. Creating a league starts with an empty player pool; add players and teams and save its rules before starting the auction.

The seed command resets the original league's database. It does not seed the other leagues.

## Deploy online (Render)

The full app (UI + API + live auction) runs on one Render **Web Service**. See [docs/RENDER.md](docs/RENDER.md): connect GitHub → **New Blueprint** → set `OPERATOR_PASSWORD` → deploy.

---

## Tech Stack
*   **Frontend:** React (Vite + TypeScript)
*   **Styling:** Tailwind CSS (Custom sports navy/gold theme)
*   **Backend:** Node.js (Express + ES Modules)
*   **Database:** SQLite via `better-sqlite3`
*   **Realtime Communication:** Socket.IO
*   **Process Concurrency:** `concurrently` (for running frontend/backend together)

---

## Folder Structure
```
local-auction/
├── client/                      # Frontend Vite + React + TS (workspace)
│   ├── src/
│   │   ├── components/          # Reusable cards, controls, forms
│   │   ├── lib/                 # Fetch API wrapper and Socket client
│   │   ├── pages/               # Routing page views
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx              # Main Router and Socket sync
│   │   └── main.tsx
│   ├── tailwind.config.js
│   └── vite.config.ts
├── server/                      # Backend Express + SQLite + Socket.IO (workspace)
│   ├── database/
│   │   ├── db.js                # SQLite Database connection
│   │   ├── schema.sql           # SQL tables definitions
│   │   └── seed.js              # Database seed scripts
│   ├── .env.example
│   └── server.js                # Express REST and Socket.IO hub
├── docs/                        # Complete Markdown Documentation
│   ├── FEATURES.md
│   ├── DATABASE.md
│   ├── AUCTION_RULES.md
│   └── USER_GUIDE.md
├── package.json                 # Root package.json (npm workspaces config)
└── README.md
```

---

## Getting Started

### Prerequisites
*   Node.js (v18.x, v20.x, or v22.x recommended)
*   npm (v9.x or later)

### Installation & Setup

1.  **Initialize Workspaces and Install Dependencies:**
    From the project root folder, run:
    ```bash
    npm run setup
    ```
    *(This runs npm install across workspaces, installing all packages for root, client, and server).*

2.  **Seed the Database:**
    Reset and seed the local SQLite database with 4 pre-assigned teams and 35 sample cricket candidates by running:
    ```bash
    npm run seed
    ```

3.  **Start Dev Servers:**
    Launch both the frontend client and the backend server concurrently:
    ```bash
    npm run dev
    ```

4.  **Access the Application:**
    Open your browser and navigate to:
    *   **Live Web Portal:** `http://localhost:5173`
    *   **Backend REST Endpoint check:** `http://localhost:5000/api/health`

---

## Available Root CLI Scripts

*   `npm run setup` - Installs all workspace and root node dependencies.
*   `npm run dev` - Starts the backend server (on port `5000`) and the frontend Vite server (on port `5173`) concurrently.
*   `npm run server` - Runs the backend Node server using `nodemon` (auto-reloading).
*   `npm run client` - Runs the frontend dev server.
*   `npm run seed` - Re-seeds the SQLite database file (`server/database/auction.db`), resetting all players to available status and restoring team balances to 500,000 Coins.
*   `npm run build` - Compiles the React + Vite static bundle for production output (saved inside `client/dist`).

---

## Bidding & Drafting Rules

1.  **Budget Purser:** Every team starts with 500,000 Coins. Purchases deduct from this balance. Teams cannot place bids exceeding their remaining purses.
2.  **Squad Cap:** Teams are capped at a maximum of 11 players. Bidding is automatically locked for teams that hit the cap.
3.  **Bidding Steps:** The first bid for a candidate starts at their base price. Subsequent bids must follow the set increment (e.g. +5,000 Coins). Custom bid jumps are supported.
4.  **Sold & Unsold:** Flagging a player sold or unsold preserves their winning stats on screen. Click `NEXT PLAYER` to retrieve the next draft candidate.
5.  **Reverts (Undo):** Reversing the last transaction restores team balances and places the candidate back in the drafting circle.

For more details, see [docs/AUCTION_RULES.md](file:///d:/projects/local-auction/docs/AUCTION_RULES.md).

---

## Troubleshooting

### EBUSY: resource busy or locked on Windows
If npm warns about locked files when installing, close any active terminal shells or processes that might be reading from `node_modules` (such as background runners or text editors) and retry `npm run setup`.

### Prebuild Binary Failures for Native Modules
If native compilation fails on Windows due to a missing Visual Studio environment, ensure you are running `better-sqlite3` version `^11.3.0` which supports prebuilt binaries for modern Node versions (like Node 22) out-of-the-box, bypassing C++ compilers.

### Projector display doesn't update in real time
Check if the green **"Realtime Connected"** indicator is glowing in the top-right header of your browser window. If it shows reconnecting, verify the backend process is running on port 5000 and that you don't have another process blockading port 5000.
