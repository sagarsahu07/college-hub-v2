# API Documentation

Base URL: `http://localhost:5000/api` (dev) or `https://your-api.onrender.com/api` (prod).

All endpoints return JSON in the shape `{ success: boolean, ...data }` on success, or `{ success: false, message: string }` on error. Validation errors from `express-validator` return `{ success: false, errors: [...] }`.

## Authentication

Protected endpoints require a JWT in the `Authorization` header:

```
Authorization: Bearer <token>
```

Tokens are issued on register/login/reset-password. Role-based endpoints additionally require the authenticated user to have one of the listed roles (`student`, `faculty`, `admin`) — otherwise they return `403 Forbidden`.

## Rate Limits

| Scope | Limit | Window |
|---|---|---|
| All `/api/*` routes | 200 requests | 15 minutes |
| `/api/auth/*` (register, login, etc.) | 20 requests | 15 minutes |
| `/api/auth/forgot-password`, `/api/auth/reset-password/:token` | 5 requests | 1 hour |
| `/api/resources/*` (includes uploads) | 30 requests | 15 minutes |

Rate-limited requests return `429` with `{ success: false, message: "..." }`.

---

## Auth — `/api/auth`

### `POST /api/auth/register`
Public. Body: `{ name, email, password, role?, branch?, semester? }`. `role` must be `student` or `faculty` (admins can't self-register — see [Installation Guide](./INSTALLATION.md#creating-an-admin-account)). `password` must be at least 6 characters.
Returns `{ success, token, user: { id, name, email, role, branch } }`.

### `POST /api/auth/login`
Public. Body: `{ email, password, rememberMe? }`. `rememberMe: true` issues a longer-lived token.
After 5 failed attempts, the account locks for 15 minutes (`423 Locked`).
Returns `{ success, token, user: { id, name, email, role, branch, semester } }`.

### `GET /api/auth/me`
Auth required. Returns the current user: `{ success, user: { id, name, email, role, branch, semester, avatar, ... } }`.

### `PUT /api/auth/update-profile`
Auth required. Body: `{ name?, branch?, semester? }`. Email cannot be changed here.
Returns `{ success, message, user }`.

### `PUT /api/auth/change-password`
Auth required. Body: `{ currentPassword, newPassword }`. `newPassword` must be at least 6 characters.
Returns `{ success, message }`.

### `POST /api/auth/forgot-password`
Public. Body: `{ email }`. Always returns a generic success message regardless of whether the email exists (prevents account enumeration). Sends a reset link via email, or logs it to the server console if SMTP isn't configured.

### `POST /api/auth/reset-password/:token`
Public. Body: `{ password }`. `token` is the raw token from the emailed reset link (expires after 1 hour).
Returns `{ success, token, user }` — the user is automatically logged in on successful reset.

---

## Resources — `/api/resources`

### `GET /api/resources`
Public (optional auth — affects visibility of pending items to their owner/moderators). Query: `type, branch, semester, subject, status, tags, search, sort, page, limit` (max `limit` is 50). `sort` is one of `newest|oldest|downloads|popular|views`. Students only see `status=approved` resources unless it's their own.
Returns `{ success, data: [...], pagination: { total, page, limit, pages } }`.

### `GET /api/resources/trending`
Public. Top resources ranked by a combination of downloads, likes, and views.
Returns `{ success, data: [...] }`.

### `GET /api/resources/recommended`
Optional auth. Logged-in users get resources matching their branch/semester, excluding ones they've already downloaded; falls back to trending for guests.
Returns `{ success, data: [...] }`.

### `GET /api/resources/:id`
Optional auth. Increments the view count. If authenticated, also returns whether the requester has bookmarked it.
Returns `{ success, data: {...resource}, bookmarked: boolean }`.

### `POST /api/resources`
Auth required. `multipart/form-data` with field `file` (for notes/PYQs/assignments/books, max 50MB — PDF, DOC, DOCX, PPT, PPTX, JPG, PNG) or a `videoUrl` field instead (for `type=video_link`). Other fields: `title, description, type, subject, branch, semester, tags, year?, examType?`.
Faculty/admin uploads auto-approve; student uploads start as `pending`.
Returns `{ success, data: {...resource} }`.

### `POST /api/resources/:id/download`
Auth required. Increments the download counter and logs the download to the user's history.
Returns `{ success, fileUrl }`.

### `POST /api/resources/:id/like`
Auth required. Toggles a like from the current user.
Returns `{ success, liked: boolean, likeCount: number }`.

### `PATCH /api/resources/:id/status`
Auth required, role `faculty` or `admin`. Body: `{ status: 'approved'|'rejected', rejectionReason? }`. Notifies the uploader.
Returns `{ success, data: {...resource} }`.

### `DELETE /api/resources/:id`
Auth required — the resource's owner, or `faculty`/`admin`. Deletes the file from Cloudinary and cleans up associated bookmarks.
Returns `{ success, message }`.

---

## Bookmarks — `/api/bookmarks`

### `GET /api/bookmarks`
Auth required. Query: `page, limit`. Returns the user's bookmarked resources (resources that were since deleted are filtered out), each annotated with `bookmarkedAt`.
Returns `{ success, data: [...], pagination }`.

### `POST /api/bookmarks/:resourceId`
Auth required. Toggles a bookmark on/off.
Returns `{ success, bookmarked: boolean, message }`.

### `GET /api/bookmarks/check/:resourceId`
Auth required. Returns `{ success, bookmarked: boolean }`.

---

## Reports — `/api/reports`

### `POST /api/reports`
Auth required. Body: `{ resource, reason, details? }`. `reason` is one of `copyright|spam|inappropriate|wrong_category|broken_link|duplicate|other`. Rejects a duplicate pending report from the same user on the same resource.
Returns `{ success, data: {...report} }`.

### `GET /api/reports`
Auth required, role `admin` or `faculty`. Query: `status` (`pending|reviewed|dismissed|actioned|all`, default `pending`), `page, limit`.
Returns `{ success, data: [...], pagination }`.

### `PATCH /api/reports/:id`
Auth required, role `admin` or `faculty`. Body: `{ status: 'reviewed'|'dismissed'|'actioned', removeResource?: boolean, reviewNote? }`. If `removeResource` is true, the underlying resource's status is set to `rejected`. Notifies the original reporter.
Returns `{ success, message }`.

---

## Notifications — `/api/notifications`

### `GET /api/notifications`
Auth required. Query: `unreadOnly` (`'true'` to filter), `page, limit`.
Returns `{ success, data: [...], unreadCount, pagination }`.

### `PATCH /api/notifications/:id/read`
Auth required. Marks one notification as read.

### `PATCH /api/notifications/read-all`
Auth required. Marks every notification for the current user as read.

### `DELETE /api/notifications/:id`
Auth required.

---

## Notices — `/api/notices`

### `GET /api/notices`
Public (optional auth). Query: `branch` (filters to that branch + branch-agnostic `ALL` notices), `category`, `page, limit`. Expired notices (`expiresAt` in the past) are excluded automatically.
Returns `{ success, data: [...], pagination }`.

### `POST /api/notices`
Auth required, role `faculty` or `admin`. Body: `{ title, message, category, priority, targetBranch }`. `category` is one of `general|exam|event|holiday|urgent|result`; `targetBranch` is a branch code or `ALL`.

### `DELETE /api/notices/:id`
Auth required, role `faculty` or `admin`.

---

## Assignments — `/api/assignments`

### `GET /api/assignments`
Auth required. Query: `branch, semester, subject, page, limit`. Students are automatically filtered to their own branch/semester.
Returns `{ success, data: [...], pagination }`. Each assignment's `submissions[].student` is a plain string id (not populated), so the frontend can directly compare it against the logged-in user's id.

### `POST /api/assignments`
Auth required, role `faculty` or `admin`. `multipart/form-data`. Fields: `title, description?, subject, branch, semester, dueDate, maxMarks?`, optional `file` attachment.

### `POST /api/assignments/:id/submit`
Auth required, role `student`. `multipart/form-data` with a `file` field. Rejects submissions after the due date, and rejects a second submission from the same student.

---

## Subjects — `/api/subjects`

### `GET /api/subjects`
Public. Query: `branch, semester`. Used to populate the subject dropdown on upload/assignment forms.
Returns `{ success, data: [...] }`.

### `POST /api/subjects`
Auth required, role `admin`. Body: `{ name, code?, branch, semester, description? }`.

### `PUT /api/subjects/:id`
Auth required, role `admin`.

### `DELETE /api/subjects/:id`
Auth required, role `admin`. Soft-deletes (sets `isActive: false`) rather than removing the document, so existing resources/assignments referencing the subject don't break.

---

## Users — `/api/users` (self-service, current user only)

### `GET /api/users/my-uploads`
Auth required. Query: `status, page, limit`.
Returns `{ success, data: [...], pagination }`.

### `GET /api/users/downloads`
Auth required. Query: `page, limit`. Returns the user's download history.
Returns `{ success, data: [...], pagination }`.

### `GET /api/users/dashboard`
Auth required. Returns aggregated stats and recent activity for the dashboard page.
Returns `{ success, data: { stats: { uploadCount, approvedCount, pendingCount, rejectedCount, downloadCount, bookmarkCount, unreadNotifications, totalLikesReceived }, recentUploads: [...], recentDownloads: [...] } }`.

### `POST /api/users/avatar`
Auth required. `multipart/form-data` with a single `avatar` field (image, max 5MB — JPG, PNG, WEBP). Image is cropped to 200×200 on upload.
Returns `{ success, avatarUrl }`.

---

## Admin — `/api/admin` (role `admin` only on every route)

### `GET /api/admin/stats`
Returns full platform analytics: user/resource/notice/report counts, a 30-day daily uploads trend, a 30-day daily new-users trend, resources-by-branch breakdown, users-by-role breakdown, and the top-downloaded resources.

### `GET /api/admin/pending`
Returns all resources with `status=pending`, for the approval queue.

### `GET /api/admin/resources`
Query: `status, branch, type, search, page, limit`. Full resource management table. `search` matches against the title (safely escaped against regex injection).
Returns `{ success, data: [...], pagination }`.

### `DELETE /api/admin/resources/:id`
Deletes a resource (cleans up its Cloudinary file and any bookmarks referencing it).

### `GET /api/admin/users`
Query: `role, search, page, limit`. `search` matches name or email.
Returns `{ success, data: [...], pagination }`.

### `PATCH /api/admin/users/:id/toggle`
Activates/deactivates a user account. Deactivated users are rejected by the auth middleware on their next request, even with a still-valid token.
Returns `{ success, message, isActive }`.

### `PATCH /api/admin/users/:id/role`
Body: `{ role }`. Changes a user's role and notifies them.

---

## Health Check

### `GET /api/health`
Public, unauthenticated, not rate-limited beyond the global limiter. Use this for your hosting provider's health-check / uptime monitoring.
Returns `{ success: true, message: "College Hub API is running 🚀", time: <ISO timestamp> }`.
