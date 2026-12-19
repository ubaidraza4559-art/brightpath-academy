# BrightPath Academy — Tuition Management CMS

A MERN-stack tuition management starter with Admin and Teacher dashboards.

## Features
- JWT login and role-based access (Admin / Teacher)
- Dashboard summary cards
- CRUD: Students, Teachers, Courses, Classes, Attendance, Fees, Exams
- Teachers can view records and manage attendance / exam records; Admin has full access
- Responsive sidebar dashboard
- MongoDB persistence and demo admin seeding

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas connection string

## 1. Backend setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
Edit `backend/.env` and set `MONGO_URI` and a long random `JWT_SECRET`.
Demo admin account is seeded on first run; see README.md for password setup.

## 2. Frontend setup
Open another terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open the Vite URL (normally http://localhost:5173).

## 3. Create teacher accounts
Sign in as Admin, open Teachers, then create a teacher record with a login email and password.
The teacher can sign in using those credentials.

## Notes
- This is a functional starter suitable for coursework and further customization, not a hosted production deployment.
- Before production: use HTTPS, rotate secrets, configure CORS to your domain, add rate limiting, backups, audit logs, stronger validation, and password reset.
- Do not expose `.env` or commit secrets.
