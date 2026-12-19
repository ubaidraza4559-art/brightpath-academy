import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { loadDb, saveDb, newId } from "./db.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

const JWT_SECRET = process.env.JWT_SECRET || "brightpath-dev-secret-change-in-production";

// Resource config mirrors the uploaded backend, minus Classes/Exams
// (removed at the user's request). Teacher writes: attendance only.
const RESOURCES = {
  students: {
    adminWrite: true,
    fields: { name: "string*", email: "string", phone: "string", guardian: "string", course: "string", className: "string", monthlyFee: "number", status: ["Active", "Inactive"] },
  },
  teachers: {
    adminWrite: true,
    fields: { name: "string*", email: "string*", phone: "string", subject: "string", qualification: "string", salary: "number" },
  },
  courses: {
    adminWrite: true,
    fields: { name: "string*", subject: "string", duration: "string", monthlyFee: "number", description: "string" },
  },
  attendance: {
    adminWrite: false,
    fields: { student: "string*", className: "string", date: "string*", status: ["Present", "Absent", "Late"], markedBy: "string" },
  },
  fees: {
    adminWrite: true,
    fields: { student: "string*", amount: "number*", month: "string*", dueDate: "string", paidDate: "string", status: ["Paid", "Pending", "Overdue"], method: "string" },
  },
};

function cleanRecord(resource, body, existing = {}) {
  const cfg = RESOURCES[resource];
  const out = { ...existing };
  for (const [key, rule] of Object.entries(cfg.fields)) {
    let value = body?.[key];
    if (value === undefined) {
      if (out[key] === undefined) out[key] = Array.isArray(rule) ? rule[0] : rule.startsWith("number") ? 0 : "";
      continue;
    }
    if (Array.isArray(rule)) {
      if (!rule.includes(value)) throw Object.assign(new Error(`${key} must be one of: ${rule.join(", ")}`), { status: 400 });
      out[key] = value;
    } else if (rule.startsWith("number")) {
      const n = Number(value);
      if (Number.isNaN(n)) throw Object.assign(new Error(`${key} must be a number`), { status: 400 });
      out[key] = n;
    } else {
      out[key] = String(value).trim();
      if (key === "email") out[key] = out[key].toLowerCase();
    }
    const required = Array.isArray(rule) ? false : rule.endsWith("*");
    if (required && (out[key] === "" || out[key] === null || out[key] === undefined))
      throw Object.assign(new Error(`${key} is required`), { status: 400 });
  }
  return out;
}

const safeUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

async function protect(req, res, next) {
  try {
    const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : null;
    if (!token) return res.status(401).json({ message: "Authentication required" });
    const decoded = jwt.verify(token, JWT_SECRET);
    const db = await loadDb();
    const user = db.users.find((u) => u._id === decoded.id);
    if (!user) return res.status(401).json({ message: "User no longer exists" });
    req.db = db;
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}
const adminOnly = (req, res, next) =>
  req.user?.role === "admin" ? next() : res.status(403).json({ message: "Admin access required" });

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "BrightPath Academy API" }));

app.post("/api/auth/login", wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const db = await loadDb();
  const user = db.users.find((u) => u.email === String(email || "").toLowerCase().trim());
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return res.status(401).json({ message: "Incorrect email or password" });
  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: "12h" });
  res.json({ token, user: safeUser(user) });
}));

app.get("/api/auth/me", protect, (req, res) => res.json({ user: safeUser(req.user) }));

app.post("/api/auth/change-password", protect, wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 8)
    return res.status(400).json({ message: "New password must be at least 8 characters" });
  if (!(await bcrypt.compare(currentPassword || "", req.user.password)))
    return res.status(401).json({ message: "Current password is incorrect" });
  req.user.password = await bcrypt.hash(String(newPassword), 12);
  req.user.updatedAt = new Date().toISOString();
  await saveDb(req.db);
  res.json({ message: "Password changed" });
}));

app.post("/api/auth/create-teacher", protect, adminOnly, wrap(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({ message: "Name, email and password (8+ characters) are required" });
  const db = req.db;
  if (db.users.some((u) => u.email === String(email).toLowerCase()))
    return res.status(409).json({ message: "Email already has an account" });
  const t = new Date().toISOString();
  // Reuse an existing teacher record with the same email (giving an
  // existing teacher a login must not create a duplicate record).
  let teacher = db.teachers.find((x) => x.email === String(email).toLowerCase().trim());
  if (teacher) {
    teacher.updatedAt = t;
  } else {
    teacher = { _id: newId(), createdAt: t, updatedAt: t, ...cleanRecord("teachers", req.body) };
    db.teachers.unshift(teacher);
  }
  const user = {
    _id: newId(), createdAt: t, updatedAt: t,
    name: teacher.name, email: teacher.email,
    password: await bcrypt.hash(password, 12), role: "teacher", linkedTeacher: teacher._id,
  };
  db.users.push(user);
  await saveDb(db);
  res.status(201).json({ teacher, account: safeUser(user) });
}));

app.get("/api/dashboard", protect, (req, res) => {
  const db = req.db;
  res.json({
    students: db.students.filter((s) => s.status === "Active").length,
    teachers: db.teachers.length,
    courses: db.courses.length,
    collectedFees: db.fees.filter((f) => f.status === "Paid").reduce((sum, f) => sum + Number(f.amount || 0), 0),
    pendingFees: db.fees.filter((f) => ["Pending", "Overdue"].includes(f.status)).length,
    attendance: db.attendance.length,
  });
});

app.get("/api/records/:resource", protect, (req, res) => {
  if (!RESOURCES[req.params.resource]) return res.status(404).json({ message: "Unknown resource" });
  const rows = [...req.db[req.params.resource]].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json(rows.slice(0, 500));
});

app.post("/api/records/:resource", protect, wrap(async (req, res) => {
  const cfg = RESOURCES[req.params.resource];
  if (!cfg) return res.status(404).json({ message: "Unknown resource" });
  if (cfg.adminWrite && req.user.role !== "admin")
    return res.status(403).json({ message: "Admin access required" });
  const t = new Date().toISOString();
  const row = { _id: newId(), createdAt: t, updatedAt: t, ...cleanRecord(req.params.resource, req.body) };
  req.db[req.params.resource].unshift(row);
  await saveDb(req.db);
  res.status(201).json(row);
}));

app.put("/api/records/:resource/:id", protect, wrap(async (req, res) => {
  const cfg = RESOURCES[req.params.resource];
  if (!cfg) return res.status(404).json({ message: "Unknown resource" });
  if (cfg.adminWrite && req.user.role !== "admin")
    return res.status(403).json({ message: "Admin access required" });
  const rows = req.db[req.params.resource];
  const idx = rows.findIndex((r) => r._id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: "Record not found" });
  const updated = { ...cleanRecord(req.params.resource, req.body, rows[idx]), _id: rows[idx]._id, createdAt: rows[idx].createdAt, updatedAt: new Date().toISOString() };
  rows[idx] = updated;
  await saveDb(req.db);
  res.json(updated);
}));

app.delete("/api/records/:resource/:id", protect, adminOnly, wrap(async (req, res) => {
  if (!RESOURCES[req.params.resource]) return res.status(404).json({ message: "Unknown resource" });
  const rows = req.db[req.params.resource];
  const idx = rows.findIndex((r) => r._id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: "Record not found" });
  rows.splice(idx, 1);
  await saveDb(req.db);
  res.json({ message: "Record deleted" });
}));

app.use("/api", (_req, res) => res.status(404).json({ message: "Not found" }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

export default app;
