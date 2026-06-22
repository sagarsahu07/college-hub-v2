# Deployment Guide

This guide deploys College Resource Hub using:

- **Frontend** → [Vercel](https://vercel.com)
- **Backend** → [Render](https://render.com)
- **Database** → [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- **File Storage** → [Cloudinary](https://cloudinary.com)

Do these roughly in order — the backend needs Atlas + Cloudinary credentials before it can run, and the frontend needs the backend's live URL before it can be built correctly.

---

## 1. MongoDB Atlas

1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create a new **Project**.
2. Build a **free M0 cluster** (Shared tier is enough for this app).
3. **Database Access** → Add a new database user with a username/password (not OAuth) — Mongoose connects with this. Save the password somewhere safe; you'll paste it into the connection string.
4. **Network Access** → Add an IP allowlist entry. For Render specifically (which uses dynamic outbound IPs on most plans), allow `0.0.0.0/0` (anywhere) — this is the standard approach for PaaS backends without a static IP. If your Render plan supports a static outbound IP, allowlist that instead for tighter security.
5. **Database → Connect → Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Edit it: replace `<username>`/`<password>` with your real credentials, and add your database name before the `?` — this app expects something like `collegehub`:
   ```
   mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/collegehub?retryWrites=true&w=majority
   ```
   This full string is your `MONGODB_URI`.

---

## 2. Cloudinary

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. On the dashboard home page, you'll see **Cloud name**, **API Key**, and **API Secret** — copy all three. These map directly to `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. No bucket/folder setup needed — the app creates `college-hub/resources` and `college-hub/avatars` folders automatically on first upload.

---

## 3. Backend → Render

1. Push your code to GitHub (Render deploys from a Git repo).
2. In the Render dashboard, click **New → Web Service** and connect your repository.
3. Configure:
   | Setting | Value |
   |---|---|
   | **Root Directory** | `backend` (this is Render's [monorepo support](https://render.com/docs/monorepo-support) — it scopes the build/deploy to this subfolder, so you don't need `cd backend &&` workarounds) |
   | **Environment** | `Node` |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | **Instance Type** | Free (or a paid tier for production traffic — see note below) |
4. Add environment variables (Render's dashboard has an **Environment** tab with key/value pairs, or "Add from .env" to paste them all at once). Set every variable from the [Environment Variables guide](./ENVIRONMENT_VARIABLES.md#backend-backendenv):
   - `MONGODB_URI` — from step 1
   - `JWT_SECRET` — generate a fresh one, don't reuse a dev value (see the guide for how)
   - `JWT_EXPIRE` — e.g. `7d`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — from step 2
   - `CLIENT_URL` — your Vercel frontend URL. You won't have this yet on the first deploy — use a placeholder like `https://placeholder.vercel.app` for now and **come back to update it** once the frontend is deployed in step 4. The app's CORS policy rejects requests from any origin that doesn't exactly match this value, so it must be correct before the frontend can talk to the backend.
   - `SMTP_*` — optional but recommended for production (real password-reset emails). See the guide for Gmail app-password setup.
   - `NODE_ENV` = `production`
   - Do **not** set `PORT` — Render injects its own `PORT` value automatically, and `server.js` already falls back to `process.env.PORT`.
5. Click **Create Web Service**. Render builds and deploys; watch the logs for `✅ MongoDB connected` and `🚀 Server running on port ...`.
6. Copy your live backend URL (e.g. `https://college-hub-api.onrender.com`) — you'll need it for the frontend's `VITE_API_URL`.
7. Verify: visit `https://<your-backend>.onrender.com/api/health` — you should see `{"success":true,...}`.

**Free tier note:** Render's free web services spin down after a period of inactivity and take 30-60 seconds to wake up on the next request. This is fine for testing/demo use but means the first request after idle time will be slow — for real production traffic, use a paid instance type that stays warm.

---

## 4. Frontend → Vercel

1. In the Vercel dashboard, click **Add New → Project** and import the same GitHub repository.
2. Configure:
   | Setting | Value |
   |---|---|
   | **Root Directory** | `frontend` |
   | **Framework Preset** | Vite (Vercel auto-detects this from `package.json`) |
   | **Build Command** | `npm run build` (auto-filled by the Vite preset) |
   | **Output Directory** | `dist` (auto-filled) |
3. Add an environment variable:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com/api` (the full backend URL from step 3, **including** `/api` and **without** a trailing slash)
4. Click **Deploy**.
5. A `vercel.json` file is already committed at `frontend/vercel.json` with a SPA rewrite rule:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
   This is required for React Router — without it, refreshing the browser on any non-root route (e.g. `/resources/abc123`) returns Vercel's static-host 404 instead of letting React Router handle it client-side. It's already in place, so no action needed here, but it's worth knowing what it does.
6. Once deployed, copy your live frontend URL (e.g. `https://college-hub.vercel.app`).

---

## 5. Connect the two: fix CORS

Go back to **Render → your backend service → Environment**, and update `CLIENT_URL` to your real Vercel URL from step 4 (exactly — including `https://`, no trailing slash). Save; Render automatically redeploys with the new value.

This step is easy to miss and is the most common cause of a freshly deployed app failing with CORS errors in the browser console — the backend's `cors()` middleware only allows requests from whatever `CLIENT_URL` is currently set to.

---

## 6. Post-deploy checklist

- [ ] Visit your Vercel URL — the homepage loads.
- [ ] Register a new account — confirms the frontend can reach the backend and the backend can reach MongoDB.
- [ ] Check the browser console for CORS errors — if present, re-check step 5.
- [ ] Upload a test resource — confirms Cloudinary credentials are correct.
- [ ] Promote your account to `admin` directly in the Atlas web UI's data browser (see [Installation Guide → Creating an admin account](./INSTALLATION.md#creating-an-admin-account) — same process works against Atlas, just use Atlas's **Browse Collections** UI instead of a local Mongo shell).
- [ ] Add at least one subject via **Admin Panel → Subjects** so the upload/assignment forms have something to select.
- [ ] If using real SMTP, test the forgot-password flow end-to-end and confirm the email arrives.

## Updating environment variables after launch

Both Render and Vercel redeploy automatically when you change an environment variable in their dashboard — no code change or git push needed. The one exception: if you change `VITE_API_URL` on Vercel, you do need a fresh deploy (which Vercel triggers automatically), because Vite bakes `VITE_*` variables into the static build at build time, not at runtime.
