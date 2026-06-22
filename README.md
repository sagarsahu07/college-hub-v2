# College Resource Hub

A full-stack academic resource platform for Indian engineering colleges. Students browse and download notes, previous-year question papers (PYQs), and assignments; faculty upload material, post assignments and notices, and moderate submissions; admins manage users, resources, subjects, and platform-wide reports from an analytics dashboard.

## Tech Stack

| Layer          | Technology                                              |
|----------------|----------------------------------------------------------|
| Frontend       | React 18 + Vite                                          |
| Backend        | Node.js + Express                                        |
| Database       | MongoDB + Mongoose                                       |
| Authentication | JWT (role-based: student / faculty / admin)               |
| File Storage   | Cloudinary                                                |
| Email          | Nodemailer (SMTP, with console-log fallback in dev)        |

## Features

- **Auth** — register, login, logout, "remember me", forgot/reset password, account lockout after repeated failed logins.
- **Resources** — upload notes/PYQs/assignments/books/video links, search and filter by branch/semester/subject/type, like, bookmark, download, report.
- **Moderation** — student uploads require faculty/admin approval before becoming visible; faculty/admin uploads auto-approve.
- **Assignments** — faculty post assignments with due dates and attachments; students submit files before the deadline.
- **Notices** — branch-targeted announcements with priority levels.
- **Notifications** — in-app notifications for approvals, rejections, likes, and report resolutions.
- **Admin panel** — analytics dashboard (uploads/users trends, branch breakdown), pending-approval queue, resource/user/subject management, report moderation.
- **Security** — rate limiting, NoSQL-injection sanitization, ReDoS-safe search, account lockout, role-based access control on every protected route.

## Project Structure

```
college-hub/
├── backend/              Node.js + Express API
│   ├── models/           Mongoose schemas (User, Resource, Subject, Notice, Assignment, Bookmark, Report, Notification, Download)
│   ├── routes/           Express route handlers, one file per resource
│   ├── middleware/        Auth (JWT + RBAC), file upload (Cloudinary/Multer)
│   ├── utils/             Email (Nodemailer), notifications
│   └── server.js          App entry point, middleware wiring, rate limiters
│
└── frontend/              React + Vite SPA
    ├── src/pages/          One file per route (lazy-loaded except Home)
    ├── src/components/     Reusable UI (layout, resources, admin, common)
    ├── src/context/        Auth + Theme React context
    ├── src/utils/api.js    Centralized axios client + endpoint groups
    └── src/styles/         global.css (shared design system + utility classes)
```

## Documentation

- **[Installation Guide](./docs/INSTALLATION.md)** — local setup, running both servers.
- **[Environment Variables](./docs/ENVIRONMENT_VARIABLES.md)** — every variable, what it does, where to get it.
- **[API Documentation](./docs/API_DOCUMENTATION.md)** — every endpoint, auth requirements, request/response shapes.
- **[Deployment Guide](./docs/DEPLOYMENT.md)** — Vercel (frontend), Render (backend), MongoDB Atlas, Cloudinary.

## Quick Start

```bash
# Backend
cd backend
npm install
cp .env.example .env   # fill in your values — see docs/ENVIRONMENT_VARIABLES.md
npm run dev             # http://localhost:5000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev              # http://localhost:5173
```

See the [Installation Guide](./docs/INSTALLATION.md) for full details, including MongoDB and Cloudinary setup.

## License

This project is provided as-is for educational use.
