# Publish on Cloudflare (`league-auction`)

Your public site URL will be:

**https://league-auction.pages.dev**

(You can add a custom domain later in the Cloudflare Pages dashboard.)

## Why the API is still required

The operator password is only one small part of the backend. The Node server also:

- Stores **teams, players, leagues, and bids** in SQLite
- Runs **live bidding** and enforces purse / squad rules
- Broadcasts **Socket.IO** updates so spectators see the auction in real time

Putting the password in frontend code would expose it to anyone who opens the site, and would **not** replace the database or live updates. Keep `OPERATOR_PASSWORD` in `server/.env` on the machine that runs the API.

## What Cloudflare hosts

| Part | Where it runs |
|------|----------------|
| React UI (`client/dist`) | **Cloudflare Pages** |
| Express + SQLite + Socket.IO | Your PC or a Node host (see below) |

## One-time setup

1. Install dependencies and build:

   ```bash
   npm run setup
   npm run build
   ```

2. Log in to Cloudflare (opens a browser):

   ```bash
   npx wrangler login
   ```

3. Deploy the site:

   ```bash
   npm run deploy:pages
   ```

## Connect Pages to your API

During an auction, the API must be reachable on the internet.

### Option A — Cloudflare Tunnel (good for events on your laptop)

1. Start the auction server:

   ```bash
   npm run server
   ```

2. In another terminal, expose it (quick try URL):

   ```bash
   npx cloudflared tunnel --url http://localhost:5000
   ```

3. Copy the `https://….trycloudflare.com` URL.

4. In **Cloudflare Pages** → **league-auction** → **Settings** → **Environment variables**, add:

   - `VITE_API_URL` = that tunnel URL (no trailing slash)

5. **Redeploy** (Pages → Deployments → Retry deployment, or run `npm run deploy:pages` locally with the same env in `.env.production` for client build):

   ```bash
   # client/.env.production (do not commit secrets)
   VITE_API_URL=https://your-tunnel-url.trycloudflare.com
   npm run deploy:pages
   ```

Spectators and operators use **https://league-auction.pages.dev**; the UI talks to your tunnel for `/api` and Socket.IO.

### Option B — Always-on API (Render, Railway, Fly.io)

Deploy the `server/` workspace there, set `OPERATOR_PASSWORD` and `CLIENT_URL=https://league-auction.pages.dev`, then set `VITE_API_URL` to that API URL and redeploy Pages.

## Custom domain (optional)

Cloudflare Pages → **league-auction** → **Custom domains** → add e.g. `auction.yourclub.com`.

## Troubleshooting

- **Login works locally but not on Pages** — `VITE_API_URL` must point at a running API; rebuild after changing it.
- **Socket stuck on “reconnecting”** — API not running or wrong `VITE_API_URL`.
- **Operator changes fail from Pages** — cross-origin writes are restricted by design; use a tunnel/API URL that matches your deployment plan, or serve UI and API from the same hostname via a custom domain setup.