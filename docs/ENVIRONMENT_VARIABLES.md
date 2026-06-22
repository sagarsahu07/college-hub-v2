# Environment Variables

Both `backend/` and `frontend/` have their own `.env.example` file. Copy each to `.env` in the same directory and fill in real values. **Never commit `.env` files** — they're already covered by `.gitignore`.

## Backend (`backend/.env`)

| Variable | Required | Example | Notes |
|---|---|---|---|
| `PORT` | No | `5000` | Defaults to `5000` if unset. Render assigns its own port via `process.env.PORT` automatically in production — leave this as a local-dev fallback. |
| `MONGODB_URI` | **Yes** | `mongodb+srv://user:pass@cluster.mongodb.net/collegehub` | Full connection string including the database name. See [Deployment Guide → MongoDB Atlas](./DEPLOYMENT.md#mongodb-atlas) for how to generate this. |
| `JWT_SECRET` | **Yes** | a long random string | Signs and verifies all auth tokens. Use a long, random, unguessable value in production (e.g. `openssl rand -base64 48`). If this ever changes, every existing user is logged out. |
| `JWT_EXPIRE` | No | `7d` | Token lifetime for normal logins. Accepts [zeit/ms](https://github.com/vercel/ms) style strings (`7d`, `12h`, etc). |
| `CLOUDINARY_CLOUD_NAME` | **Yes** | `dabc123xy` | From your Cloudinary dashboard. Required for any file upload (resources, avatars, assignment attachments) to work. |
| `CLOUDINARY_API_KEY` | **Yes** | `123456789012345` | From your Cloudinary dashboard. |
| `CLOUDINARY_API_SECRET` | **Yes** | a secret string | From your Cloudinary dashboard. **Keep this secret** — it's not a public key. |
| `CLIENT_URL` | **Yes** | `http://localhost:5173` (dev) / `https://your-app.vercel.app` (prod) | Used for two things: (1) the CORS `origin` allowlist — requests from any other origin are rejected, and (2) building the password-reset link sent in emails. Must match your actual deployed frontend URL exactly, including `https://` and no trailing slash. |
| `SMTP_HOST` | No | `smtp.gmail.com` | If unset, the backend doesn't attempt to send real email — it logs the email content to the server console instead. Useful for local dev, **not acceptable in production** since real users won't see their reset link anywhere. |
| `SMTP_PORT` | No | `587` | Standard TLS submission port for most providers. |
| `SMTP_USER` | No | `you@gmail.com` | SMTP account username. |
| `SMTP_PASS` | No | an app password | **Use an app-specific password**, not your real account password — Gmail and most providers require this for SMTP access from third-party apps. |
| `SMTP_FROM` | No | `"College Hub <no-reply@collegehub.app>"` | The From header on outgoing emails. Falls back to `SMTP_USER` if unset. |
| `NODE_ENV` | No | `production` | Controls a few behaviors: Morgan logging format (`combined` vs `dev`), and whether error responses include a stack trace (`development` only — never expose stack traces in production). **Set this to `production` on your deployed backend.** |

### Generating a strong `JWT_SECRET`

```bash
openssl rand -base64 48
```

Or, without `openssl`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

### Getting Gmail SMTP app password (if using Gmail)

Gmail no longer accepts your normal account password for SMTP. You need an **App Password**:

1. Enable 2-Step Verification on the Google account.
2. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
3. Generate a new app password for "Mail".
4. Use that 16-character value as `SMTP_PASS` (your real Gmail address stays as `SMTP_USER`).

## Frontend (`frontend/.env`)

| Variable | Required | Example | Notes |
|---|---|---|---|
| `VITE_API_URL` | No (dev) / **Yes** (prod) | `/api` (dev) or `https://your-api.onrender.com/api` (prod) | In dev, leave as `/api` — Vite's dev server proxies it to `localhost:5000` automatically (see `vite.config.js`). **In production, this must point to your deployed backend's full URL**, since there's no dev proxy once the static build is served from Vercel. |

Vite only exposes environment variables prefixed with `VITE_` to client-side code — any other variable name is silently ignored. This is a Vite security feature (it prevents accidentally bundling server secrets into the client JS), not a bug.

## A note on `.env.example` files

Both `backend/.env.example` and `frontend/.env.example` are committed to the repo as templates — they contain placeholder values only, never real secrets. When setting up a new environment (local, staging, production), always start by copying the example file and replacing every placeholder with a real value.
