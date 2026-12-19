# BrightPath Academy — Tuition Management CMS (live deployable version)

React/Vite frontend (original UI preserved) + Express API as a Vercel
serverless function. Sections: Dashboard, Students, Teachers, Courses,
Attendance, Fees. (Classes and Exams sections removed at owner's request.)

## Storage
The uploaded source used MongoDB/Mongoose, which cannot run in Vercel
serverless functions. This version stores the database as one JSON
document in a dedicated private Vercel Blob store for this project
(`BLOB_READ_WRITE_TOKEN`, created by connecting a Blob store to the
Vercel project). Locally set `BRIGHTPATH_LOCAL_DB=/path/to/db.json`.
Limitation: concurrent writes from different instances are last-save-wins;
sequential admin/teacher use is fine.

## Environment variables (Vercel project)
- `JWT_SECRET` — long random string
- `BLOB_READ_WRITE_TOKEN` — added automatically when the Blob store is connected
- `ADMIN_PASSWORD` / `TEACHER_PASSWORD` — initial seed passwords (only used when a fresh database is first seeded; set them before first run)

## Accounts (seeded on first run)
- Admin: admin@brightpath.local
- Teacher: teacher@brightpath.local
Initial passwords are set via the `ADMIN_PASSWORD` / `TEACHER_PASSWORD`
environment variables (local development falls back to demo passwords;
production without env vars generates random ones). Signed-in users can
change their password via `POST /api/auth/change-password`.
Seed also creates exactly 2 demo teachers plus demo students, courses,
attendance and fee records.

## Roles
Admin: full access. Teacher: view records, create/edit attendance only,
no deletes. Creating a teacher with a password (Teachers page, optional
field) also creates that teacher's login account.

## Local run
```bash
npm install
npm run build
BRIGHTPATH_LOCAL_DB=/tmp/brightpath-db.json JWT_SECRET=dev-secret npm start
```
