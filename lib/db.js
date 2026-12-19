/**
 * BrightPath Academy data layer.
 *
 * The uploaded source used MongoDB/Mongoose, which cannot run inside
 * Vercel serverless functions. To keep the same API and UI, the whole
 * database is stored as ONE JSON document in a dedicated private
 * Vercel Blob store for this project (BLOB_READ_WRITE_TOKEN), the same
 * pattern BizPilot uses. Locally, BRIGHTPATH_LOCAL_DB points at a file.
 *
 * Limitation: concurrent writes from different serverless instances are
 * last-save-wins. Sequential use (one admin/teacher form at a time) is
 * fine; heavy concurrent use should move to Postgres/Mongo Atlas.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export const TABLES = ["users", "students", "teachers", "courses", "classes", "attendance", "fees", "exams"];
const BLOB_NAME = "brightpath-academy-db.json";

export const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function seedData() {
  const t = now();
  // Initial passwords come from env vars. The known demo passwords are a
  // LOCAL-ONLY fallback (local DB file); in production without env vars a
  // random password is generated so a fresh database never ships with
  // publicly known credentials. Set ADMIN_PASSWORD / TEACHER_PASSWORD
  // before first run to choose them.
  const isLocal = Boolean(process.env.BRIGHTPATH_LOCAL_DB);
  const initialPassword = (envValue, localFallback) =>
    envValue || (isLocal ? localFallback : crypto.randomBytes(24).toString("hex"));
  const adminPassword = initialPassword(process.env.ADMIN_PASSWORD, "Admin123!");
  const teacherPassword = initialPassword(process.env.TEACHER_PASSWORD, "Teacher123!");
  const rec = (obj) => ({ _id: newId(), createdAt: t, updatedAt: t, ...obj });
  return {
    users: [
      rec({ name: "BrightPath Admin", email: "admin@brightpath.local", password: bcrypt.hashSync(adminPassword, 12), role: "admin", linkedTeacher: null }),
      rec({ name: "Sara Ahmed (Demo)", email: "teacher@brightpath.local", password: bcrypt.hashSync(teacherPassword, 12), role: "teacher", linkedTeacher: null }),
    ],
    teachers: [
      rec({ name: "Sara Ahmed (Demo)", email: "teacher@brightpath.local", phone: "0300-0000001", subject: "Mathematics", qualification: "MSc Mathematics", salary: 60000 }),
      rec({ name: "Bilal Hussain (Demo)", email: "bilal.demo@brightpath.local", phone: "0300-0000002", subject: "Physics", qualification: "MSc Physics", salary: 55000 }),
    ],
    courses: [
      rec({ name: "Matric Science (Demo)", subject: "Science", duration: "10 months", monthlyFee: 5000, description: "Class 9-10 science subjects" }),
      rec({ name: "FSc Pre-Engineering (Demo)", subject: "Pre-Engineering", duration: "10 months", monthlyFee: 7000, description: "Class 11-12 maths, physics, chemistry" }),
      rec({ name: "English Language (Demo)", subject: "English", duration: "3 months", monthlyFee: 3000, description: "Spoken and written English" }),
    ],
    classes: [],
    students: [
      rec({ name: "Ayesha Khan (Demo)", email: "ayesha.demo@example.com", phone: "0300-0000011", guardian: "Demo Guardian", course: "Matric Science (Demo)", className: "Class 10-A (Demo)", monthlyFee: 5000, status: "Active" }),
      rec({ name: "Ali Raza (Demo)", email: "ali.demo@example.com", phone: "0300-0000012", guardian: "Demo Guardian", course: "Matric Science (Demo)", className: "Class 10-A (Demo)", monthlyFee: 5000, status: "Active" }),
      rec({ name: "Hassan Tariq (Demo)", email: "hassan.demo@example.com", phone: "0300-0000013", guardian: "Demo Guardian", course: "FSc Pre-Engineering (Demo)", className: "Class 12-A (Demo)", monthlyFee: 7000, status: "Active" }),
      rec({ name: "Mahnoor Fatima (Demo)", email: "mahnoor.demo@example.com", phone: "0300-0000014", guardian: "Demo Guardian", course: "English Language (Demo)", className: "Class 10-A (Demo)", monthlyFee: 3000, status: "Active" }),
      rec({ name: "Usman Ghani (Demo)", email: "usman.demo@example.com", phone: "0300-0000015", guardian: "Demo Guardian", course: "FSc Pre-Engineering (Demo)", className: "Class 12-A (Demo)", monthlyFee: 7000, status: "Inactive" }),
    ],
    attendance: [
      rec({ student: "Ayesha Khan (Demo)", className: "Class 10-A (Demo)", date: "2026-12-18", status: "Present", markedBy: "Sara Ahmed (Demo)" }),
      rec({ student: "Ali Raza (Demo)", className: "Class 10-A (Demo)", date: "2026-12-18", status: "Late", markedBy: "Sara Ahmed (Demo)" }),
      rec({ student: "Hassan Tariq (Demo)", className: "Class 12-A (Demo)", date: "2026-12-18", status: "Present", markedBy: "Bilal Hussain (Demo)" }),
      rec({ student: "Mahnoor Fatima (Demo)", className: "Class 10-A (Demo)", date: "2026-12-18", status: "Absent", markedBy: "Sara Ahmed (Demo)" }),
    ],
    fees: [
      rec({ student: "Ayesha Khan (Demo)", amount: 5000, month: "2026-12", dueDate: "2026-12-10", paidDate: "2026-12-05", status: "Paid", method: "Cash" }),
      rec({ student: "Ali Raza (Demo)", amount: 5000, month: "2026-12", dueDate: "2026-12-10", paidDate: "", status: "Pending", method: "" }),
      rec({ student: "Hassan Tariq (Demo)", amount: 7000, month: "2026-12", dueDate: "2026-12-10", paidDate: "2026-12-08", status: "Paid", method: "Bank transfer" }),
      rec({ student: "Mahnoor Fatima (Demo)", amount: 3000, month: "2026-11", dueDate: "2026-11-10", paidDate: "", status: "Overdue", method: "" }),
    ],
    exams: [],
  };
}

let cache = null;

async function loadRaw() {
  if (process.env.BRIGHTPATH_LOCAL_DB) {
    const file = process.env.BRIGHTPATH_LOCAL_DB;
    if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");
    return null;
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { get } = await import("@vercel/blob");
    const res = await get(BLOB_NAME, { access: "private", useCache: false });
    if (res && res.stream) return await new Response(res.stream).text();
    return null;
  }
  return null;
}

async function saveRaw(text) {
  if (process.env.BRIGHTPATH_LOCAL_DB) {
    const file = process.env.BRIGHTPATH_LOCAL_DB;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return;
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    await put(BLOB_NAME, text, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
    return;
  }
  throw new Error("No persistent storage configured (BLOB_READ_WRITE_TOKEN missing)");
}

export async function loadDb() {
  // Always reload from the shared store so different serverless
  // instances never serve stale data.
  let data = null;
  try {
    const text = await loadRaw();
    if (text) data = JSON.parse(text);
  } catch (e) {
    console.error("[db] load failed:", e.message);
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.users) || data.users.length === 0) {
    data = seedData();
    await saveRaw(JSON.stringify(data));
  }
  for (const t of TABLES) if (!Array.isArray(data[t])) data[t] = [];
  cache = data;
  return data;
}

export async function saveDb(data) {
  cache = data;
  await saveRaw(JSON.stringify(data));
}
