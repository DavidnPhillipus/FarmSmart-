# Deploy FarmSmart on Render

This app deploys as **one Web Service**: Express API + the built React app (same origin, so `/api` keeps working).

Database stays on **Supabase** (already configured).

## 1. Push the repo to GitHub

Render deploys from Git. From the project root:

```bash
git add .
git commit -m "Prepare FarmSmart for Render deployment"
git push -u origin master
```

Make sure `server/.env` is **not** committed (it is in `.gitignore`).

## 2. Create the Render service

### Option A — Blueprint (recommended)

1. Open [Render Dashboard](https://dashboard.render.com)
2. **New → Blueprint**
3. Connect `DavidnPhillipus/farm-smart`
4. Apply `render.yaml`

### Option B — Manual Web Service

1. **New → Web Service** → connect the repo
2. Settings:

| Field | Value |
|--------|--------|
| Root Directory | leave empty (repo root) |
| Runtime | Node |
| Build Command | see below |
| Start Command | `npm --prefix server start` |
| Health Check Path | `/api/test` |

**Build Command:**

```bash
cd server && npm install --include=dev && npx prisma generate && npx prisma migrate deploy && npm run build && cd ../client && npm install --include=dev && npm run build && rm -rf ../server/public && mkdir -p ../server/public && cp -R dist/. ../server/public/
```

**Start Command:**

```bash
NODE_ENV=production npm --prefix server start
```

## 3. Environment variables (Web Service)

| Key | Value |
|-----|--------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Your Supabase Postgres URI (pooler session mode, port `5432`, `sslmode=require`) |
| `JWT_SECRET` | Long random string (Render can generate this) |
| `CLIENT_ORIGIN` | Optional. Your Render URL, e.g. `https://farmsmart.onrender.com` |

Example `DATABASE_URL` shape:

```text
postgresql://postgres.PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres?sslmode=require
```

URL-encode special characters in the password (`@` → `%40`).

Do **not** set `PORT` — Render injects it.

## 4. After deploy

1. Open `https://<your-service>.onrender.com/api/test` — should return `{ "message": "Server is running" }`
2. Open `https://<your-service>.onrender.com` — FarmSmart UI
3. Register a farmer and a buyer, then test listings / chat

## Notes

- **Free tier** spins down after idle; first request can take ~30–60s.
- Migrations run on each build via `prisma migrate deploy`.
- Local development is unchanged: API on `8742`, Vite on `3847` with proxy.

## Optional: separate Static Site + API

Not required. If you split later, set `VITE_API_URL` on the static site to the API URL and point all client fetches at that base URL.
