# Installation Guide

This guide walks through running College Resource Hub locally — both the backend API and the frontend SPA.

## Prerequisites

- **Node.js** 18 or later (check with `node -v`)
- **npm** (ships with Node)
- A **MongoDB** instance — either:
  - A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster (recommended, works with the deployment guide as-is), or
  - A local MongoDB install (`mongod` running on `localhost:27017`)
- A **Cloudinary** account (free tier is enough) — required for file uploads (resources, avatars, assignment attachments)
- *(Optional)* An SMTP provider (e.g. Gmail with an App Password) for sending real password-reset emails. Without this, the backend logs reset emails to the console instead — useful for local testing.

## 1. Clone and install

```bash
git clone <your-repo-url> college-hub
cd college-hub
```

The project has two independent npm packages — `backend/` and `frontend/` — each with its own `package.json`. Install each separately.

### Backend

```bash
cd backend
npm install
```

### Frontend

```bash
cd frontend
npm install
```

## 2. Configure environment variables

Both apps read configuration from a `.env` file that you create from the provided `.env.example`. See **[Environment Variables](./ENVIRONMENT_VARIABLES.md)** for what every variable means and where to get the values (MongoDB URI, Cloudinary credentials, etc.).

```bash
# from backend/
cp .env.example .env
# then edit .env with your real values

# from frontend/
cp .env.example .env
# the default (VITE_API_URL=/api) works out of the box for local dev — no edits needed
```

## 3. Run the backend

```bash
cd backend
npm run dev      # nodemon — auto-restarts on file changes
# or: npm start  # plain node, no auto-restart
```

On success you'll see:

```
✅ MongoDB connected
🚀 Server running on port 5000
```

Verify it's up: `curl http://localhost:5000/api/health` should return `{"success":true,"message":"College Hub API is running 🚀", ...}`.

If MongoDB connection fails, double-check `MONGODB_URI` in `backend/.env` — see the [Environment Variables](./ENVIRONMENT_VARIABLES.md) guide for the exact format Atlas expects.

## 4. Run the frontend

In a separate terminal:

```bash
cd frontend
npm run dev
```

Vite starts on `http://localhost:5173` and proxies all `/api/*` requests to `http://localhost:5000` (configured in `frontend/vite.config.js`), so the frontend and backend talk to each other automatically in development — no CORS configuration needed locally.

Open `http://localhost:5173` in your browser.

## 5. Create your first account

**Fastest option — seed demo data:** instead of manually registering and promoting an account, run `npm run seed` from `backend/` to populate the database with demo accounts (admin, faculty, student), subjects for all 8 semesters, and sample notes/PYQs/assignments/notices — see [Demo Data / Seeding](#demo-data--seeding) below. Skip to that section if you'd rather not set things up by hand.

**Manual setup:**

1. Go to `http://localhost:5173/register`.
2. Register as either **Student** or **Faculty** (admin accounts can't self-register — see below).
3. Log in.

### Creating an admin account

There's no public admin signup (by design — see `backend/routes/auth.js`, the register validator only allows `student`/`faculty`). To create your first admin:

1. Register a normal account through the UI.
2. Connect to your MongoDB database (via Atlas's web UI, MongoDB Compass, or the `mongo`/`mongosh` shell) and manually update that user's `role` field to `"admin"` in the `users` collection.
3. Log out and back in (or refresh) — the navbar will now show an "Admin Panel" link.

From then on, that admin can promote/demote other users' roles directly from **Admin Panel → Users**.

### Adding subjects

Upload and assignment forms require selecting a **Subject**, but subjects aren't seeded automatically by registration. Once you have an admin account, go to **Admin Panel → Subjects** and add a few subjects for the branches/semesters you want to test (e.g. "Data Structures" for CSE Semester 3) — otherwise the subject dropdown on the upload/assignment forms will be empty. (Running `npm run seed` does this for you automatically — see below.)

## Demo Data / Seeding

For local development, `backend/utils/seed.js` populates the database with demo accounts and realistic sample data so the app never looks empty. Run it once after your `.env` is configured and MongoDB is reachable:

```bash
cd backend
npm run seed
```

This creates:
- **Demo accounts** — `admin@sstc.ac.in` / `Admin@123`, `faculty@sstc.ac.in` / `Faculty@123`, `student@sstc.ac.in` / `Student@123` (plus a couple of extra faculty/student accounts so engagement data has more than one real actor behind it)
- **31 subjects** across all 8 semesters (CSE)
- **18 notes, 10 PYQs** (uploaded by the seeded faculty accounts, never by students — students don't have upload permission)
- **8 assignments**
- **8 notices** (5 general + 3 tagged as events)
- Realistic likes, bookmarks, and download history tied to the seeded student accounts

The script is idempotent — re-running it skips insertion if the demo admin account already exists, so it's safe to run more than once.

## 6. Production build (frontend)

To verify the frontend builds cleanly for deployment:

```bash
cd frontend
npm run build      # outputs to frontend/dist/
npm run preview    # serves the production build locally for a final check
```

## Troubleshooting

| Problem | Likely cause |
|---|---|
| `MongoDB connection error` on backend start | `MONGODB_URI` is missing, malformed, or your Atlas cluster's IP allowlist doesn't include your current IP. |
| File uploads fail with a Cloudinary error | `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` are missing or incorrect. |
| Login works but `/auth/me` returns 401 immediately | Check `JWT_SECRET` is set and hasn't changed between when the token was issued and now. |
| Frontend shows network errors for every request | Confirm the backend is actually running on port 5000, or that `VITE_API_URL` (frontend) points to the right place. |
| Subject dropdown is empty on Upload/Assignments page | No subjects exist yet for that branch/semester — add some via **Admin Panel → Subjects**. |
| Password reset email never arrives | No SMTP configured — check the backend console, it logs the reset link there instead in dev mode. |
