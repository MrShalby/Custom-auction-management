# Deploy everything on Render

Render can host the **full app** in one **Web Service**:

- React UI (built into `client/dist`, served by Express)
- REST API
- SQLite database
- Socket.IO live updates

One public URL — operator login and auctions work without a separate frontend host.

---

## Quick deploy (Blueprint)

1. Push this repo to **GitHub** (never commit `server/.env` or `*.db` files).

2. Open [Render Dashboard](https://dashboard.render.com/) → **New** → **Blueprint**.

3. Connect the repo. Render reads `render.yaml` at the root.

4. Set **OPERATOR_PASSWORD** when prompted (required for operator sign-in).

5. Deploy. Your app will be at:

   `https://society-league-auction.onrender.com`

   (exact hostname depends on the service name.)

6. Open **`/operator`** on that URL to sign in and run the auction.

---

## Manual Web Service (without Blueprint)

| Setting | Value |
|--------|--------|
| Root Directory | *(repo root)* |
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm run start` |
| Health Check Path | `/api/health` |

**Environment variables**

| Key | Required | Notes |
|-----|----------|--------|
| `OPERATOR_PASSWORD` | Yes | Shared operator password |
| `NODE_ENV` | No | `production` |
| `CLIENT_URL` | No | Set to your `https://….onrender.com` URL if needed |
| `AUCTION_DB_DIR` | No | Use with a persistent disk (see below) |

Render sets **`RENDER_EXTERNAL_URL`** automatically.

---

## Database persistence

On the **free** plan, the filesystem is **ephemeral** — data may reset when the service redeploys or restarts.

To keep leagues and auction data long-term:

1. Upgrade to a plan that supports **Persistent Disks**.
2. Add a disk mounted at `/var/data`.
3. Set `AUCTION_DB_DIR=/var/data`.

---

## Local development (unchanged)

```bash
npm run dev
```

→ UI on http://localhost:5173 (Vite proxy to API).

Production on Render uses one port: the server serves both API and static UI.

---

## Free tier note

Free web services **spin down after inactivity** (~15 min). The first visit after sleep can take 30–60 seconds to wake up.