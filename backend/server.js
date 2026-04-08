const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const fs = require("fs/promises");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, "data", "db.json");

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function normalizeQuery(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim().toLowerCase();
}

function matchesText(item, keys, search) {
  if (!search) return true;
  return keys.some((key) => String(item[key] || "").toLowerCase().includes(search));
}

async function readDb() {
  const raw = await fs.readFile(DB_PATH, "utf8");
  return JSON.parse(raw);
}

async function writeDb(db) {
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function responseSession({ email, role }) {
  const normalizedRole = role === "teacher" ? "teacher" : role === "admin" || role === "administrator" ? "admin" : "student";
  const route = normalizedRole === "teacher" ? "/teacher-dashboard" : normalizedRole === "admin" ? "/dashboard" : "/student-dashboard";

  return {
    id: createId("sess"),
    email,
    role: normalizedRole,
    route,
    loginAt: new Date().toISOString(),
  };
}

function deriveLocationFromPayload(payload, fallbackLabel) {
  const parts = String(payload || "").split("|");
  return parts[1] ? parts[1].replace(/-/g, " ") : fallbackLabel;
}

function averageScore(items) {
  if (!items.length) return 0;
  return Math.round(items.reduce((sum, item) => sum + Number(item.score || 0), 0) / items.length);
}

function generateBotReply(message) {
  const text = String(message || "").toLowerCase();
  if (text.includes("student")) {
    return "You can manage students with full CRUD operations from the Students module.";
  }
  if (text.includes("teacher")) {
    return "Teachers can review marks, profile details, attendance, and faculty timetables.";
  }
  if (text.includes("attendance") || text.includes("location")) {
    return "Attendance supports QR scan, date-based filtering, and live location capture.";
  }
  if (text.includes("qr")) {
    return "QR entries can be created, edited, copied, and used to auto-mark attendance.";
  }
  return "I can help with students, teachers, attendance, QR workflows, and timetable support.";
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "EduERP backend", time: new Date().toISOString() });
});

app.post("/api/auth/login", (req, res) => {
  const { email = "", password = "", role = "student" } = req.body || {};
  const session = responseSession({ email, role, password });
  res.json({ success: true, session });
});

app.get("/api/meta", async (req, res, next) => {
  try {
    const db = await readDb();
    const locations = [...new Set(db.attendance.map((item) => item.location).filter(Boolean))];
    res.json({
      studentCount: db.students.length,
      teacherCount: db.teachers.length,
      attendanceCount: db.attendance.length,
      qrCount: db.qrCodes.length,
      locations,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/dashboard/summary", async (req, res, next) => {
  try {
    const db = await readDb();
    const present = db.attendance.filter((row) => row.status === "Present").length;
    const attendanceRate = db.attendance.length ? Math.round((present / db.attendance.length) * 100) : 0;
    res.json({
      students: db.students.length,
      teachers: db.teachers.length,
      attendanceRate,
      attendanceCount: db.attendance.length,
      qrCount: db.qrCodes.length,
      present,
      absent: db.attendance.filter((row) => row.status === "Absent").length,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/students", async (req, res, next) => {
  try {
    const db = await readDb();
    const search = normalizeQuery(req.query.search);
    const branch = normalizeQuery(req.query.branch);
    const year = normalizeQuery(req.query.year);

    let items = db.students.filter((item) => matchesText(item, ["name", "rollNo", "email", "branch"], search));
    if (branch) items = items.filter((item) => normalizeQuery(item.branch) === branch);
    if (year) items = items.filter((item) => normalizeQuery(item.year) === year);

    res.json(items);
  } catch (error) {
    next(error);
  }
});

app.post("/api/students", async (req, res, next) => {
  try {
    const db = await readDb();
    const student = {
      id: createId("stu"),
      name: req.body.name || "",
      rollNo: req.body.rollNo || "",
      branch: req.body.branch || "",
      year: req.body.year || "",
      email: req.body.email || "",
      createdAt: new Date().toISOString(),
    };
    db.students.unshift(student);
    await writeDb(db);
    res.status(201).json(student);
  } catch (error) {
    next(error);
  }
});

app.put("/api/students/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    const index = db.students.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Student not found" });
    db.students[index] = { ...db.students[index], ...req.body };
    await writeDb(db);
    res.json(db.students[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/students/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    db.students = db.students.filter((item) => item.id !== req.params.id);
    db.attendance = db.attendance.filter((item) => item.studentId !== req.params.id);
    db.marks = (db.marks || []).filter((item) => item.studentId !== req.params.id);
    await writeDb(db);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/teachers", async (req, res, next) => {
  try {
    const db = await readDb();
    const search = normalizeQuery(req.query.search);
    const department = normalizeQuery(req.query.department);

    let items = db.teachers.filter((item) => matchesText(item, ["name", "employeeId", "department", "subject", "email"], search));
    if (department) items = items.filter((item) => normalizeQuery(item.department) === department);

    res.json(items);
  } catch (error) {
    next(error);
  }
});

app.post("/api/teachers", async (req, res, next) => {
  try {
    const db = await readDb();
    const teacher = {
      id: createId("tch"),
      name: req.body.name || "",
      employeeId: req.body.employeeId || "",
      department: req.body.department || "",
      subject: req.body.subject || "",
      email: req.body.email || "",
      phone: req.body.phone || "",
      createdAt: new Date().toISOString(),
    };
    db.teachers.unshift(teacher);
    await writeDb(db);
    res.status(201).json(teacher);
  } catch (error) {
    next(error);
  }
});

app.put("/api/teachers/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    const index = db.teachers.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Teacher not found" });
    db.teachers[index] = { ...db.teachers[index], ...req.body };
    await writeDb(db);
    res.json(db.teachers[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/teachers/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    db.teachers = db.teachers.filter((item) => item.id !== req.params.id);
    await writeDb(db);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/attendance", async (req, res, next) => {
  try {
    const db = await readDb();
    const search = normalizeQuery(req.query.search);
    const status = normalizeQuery(req.query.status);
    const location = normalizeQuery(req.query.location);
    const date = normalizeQuery(req.query.date);

    let items = db.attendance.filter((item) => matchesText(item, ["studentName", "location", "remarks"], search));
    if (status) items = items.filter((item) => normalizeQuery(item.status) === status);
    if (location) items = items.filter((item) => normalizeQuery(item.location) === location);
    if (date) items = items.filter((item) => normalizeQuery(item.date) === date);

    res.json(items);
  } catch (error) {
    next(error);
  }
});

app.post("/api/attendance", async (req, res, next) => {
  try {
    const db = await readDb();
    const row = {
      id: createId("att"),
      studentId: req.body.studentId || "",
      studentName: req.body.studentName || "",
      date: req.body.date || new Date().toISOString().slice(0, 10),
      location: req.body.location || "",
      status: req.body.status || "Present",
      remarks: req.body.remarks || "",
      latitude: req.body.latitude || "",
      longitude: req.body.longitude || "",
      accuracy: req.body.accuracy || "",
      geoCapturedAt: req.body.geoCapturedAt || "",
      qrId: req.body.qrId || "",
      qrPayload: req.body.qrPayload || "",
      scannedAt: req.body.scannedAt || "",
      createdAt: new Date().toISOString(),
    };
    db.attendance.unshift(row);
    await writeDb(db);
    res.status(201).json(row);
  } catch (error) {
    next(error);
  }
});

app.put("/api/attendance/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    const index = db.attendance.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Attendance row not found" });
    db.attendance[index] = { ...db.attendance[index], ...req.body };
    await writeDb(db);
    res.json(db.attendance[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/attendance/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    db.attendance = db.attendance.filter((item) => item.id !== req.params.id);
    await writeDb(db);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/attendance/scan", async (req, res, next) => {
  try {
    const db = await readDb();
    const { studentId = "", payload = "", geo = {} } = req.body || {};
    const student = db.students.find((item) => item.id === studentId);
    if (!student) return res.status(404).json({ message: "Student not found" });

    const qr = db.qrCodes.find((item) => item.payload === String(payload).trim() && item.category === "attendance");
    if (!qr) return res.status(400).json({ message: "QR not recognized for attendance" });

    if (qr.expiresAt) {
      const expiry = new Date(qr.expiresAt).getTime();
      if (!Number.isNaN(expiry) && Date.now() > expiry) {
        return res.status(400).json({ message: "This attendance QR has expired" });
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    const existing = db.attendance.find((item) => item.studentId === studentId && item.date === today && item.qrId === qr.id);
    const location = deriveLocationFromPayload(payload, qr.label);

    if (existing) {
      existing.status = "Present";
      existing.location = existing.location || location;
      existing.remarks = "Re-scanned via Student Portal";
      existing.scannedAt = new Date().toISOString();
      existing.latitude = geo.latitude || existing.latitude || "";
      existing.longitude = geo.longitude || existing.longitude || "";
      existing.accuracy = geo.accuracy || existing.accuracy || "";
      existing.geoCapturedAt = geo.geoCapturedAt || existing.geoCapturedAt || "";
      await writeDb(db);
      return res.json(existing);
    }

    const row = {
      id: createId("att"),
      studentId,
      studentName: student.name,
      date: today,
      location,
      status: "Present",
      remarks: "Marked via QR scan",
      qrId: qr.id,
      qrPayload: qr.payload,
      scannedAt: new Date().toISOString(),
      latitude: geo.latitude || "",
      longitude: geo.longitude || "",
      accuracy: geo.accuracy || "",
      geoCapturedAt: geo.geoCapturedAt || "",
      createdAt: new Date().toISOString(),
    };
    db.attendance.unshift(row);
    await writeDb(db);
    res.status(201).json(row);
  } catch (error) {
    next(error);
  }
});

app.get("/api/qr-codes", async (req, res, next) => {
  try {
    const db = await readDb();
    const search = normalizeQuery(req.query.search);
    const category = normalizeQuery(req.query.category);
    let items = db.qrCodes.filter((item) => matchesText(item, ["label", "payload", "category"], search));
    if (category) items = items.filter((item) => normalizeQuery(item.category) === category);
    res.json(items);
  } catch (error) {
    next(error);
  }
});

app.post("/api/qr-codes", async (req, res, next) => {
  try {
    const db = await readDb();
    const row = {
      id: createId("qr"),
      label: req.body.label || "",
      category: req.body.category || "attendance",
      payload: req.body.payload || "",
      expiresAt: req.body.expiresAt || "",
      createdAt: new Date().toISOString(),
    };
    db.qrCodes.unshift(row);
    await writeDb(db);
    res.status(201).json(row);
  } catch (error) {
    next(error);
  }
});

app.put("/api/qr-codes/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    const index = db.qrCodes.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "QR not found" });
    db.qrCodes[index] = { ...db.qrCodes[index], ...req.body };
    await writeDb(db);
    res.json(db.qrCodes[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/qr-codes/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    db.qrCodes = db.qrCodes.filter((item) => item.id !== req.params.id);
    await writeDb(db);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/chat-history", async (req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.chatHistory);
  } catch (error) {
    next(error);
  }
});

app.post("/api/chat-history", async (req, res, next) => {
  try {
    const db = await readDb();
    const row = {
      id: createId("msg"),
      userMessage: req.body.userMessage || "",
      botReply: req.body.botReply || generateBotReply(req.body.userMessage),
      tag: req.body.tag || "general",
      starred: Boolean(req.body.starred),
      createdAt: new Date().toISOString(),
    };
    db.chatHistory.unshift(row);
    await writeDb(db);
    res.status(201).json(row);
  } catch (error) {
    next(error);
  }
});

app.put("/api/chat-history/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    const index = db.chatHistory.findIndex((item) => item.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Chat message not found" });
    db.chatHistory[index] = { ...db.chatHistory[index], ...req.body };
    await writeDb(db);
    res.json(db.chatHistory[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/chat-history/:id", async (req, res, next) => {
  try {
    const db = await readDb();
    db.chatHistory = db.chatHistory.filter((item) => item.id !== req.params.id);
    await writeDb(db);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/chat-history", async (req, res, next) => {
  try {
    const db = await readDb();
    db.chatHistory = [];
    await writeDb(db);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/students/:id/marks", async (req, res, next) => {
  try {
    const db = await readDb();
    const marks = db.marks || [];
    res.json(marks.filter((item) => item.studentId === req.params.id));
  } catch (error) {
    next(error);
  }
});

app.put("/api/students/:id/marks", async (req, res, next) => {
  try {
    const db = await readDb();
    const marks = db.marks || [];
    const payload = req.body || {};
    const index = marks.findIndex((item) => item.studentId === req.params.id && item.subject === payload.subject);
    const record = {
      studentId: req.params.id,
      subject: payload.subject || "",
      score: Number(payload.score) || 0,
      total: Number(payload.total) || 100,
      grade: payload.grade || "",
      updatedAt: new Date().toISOString(),
    };

    if (index >= 0) marks[index] = record;
    else marks.push(record);

    db.marks = marks;
    await writeDb(db);
    res.json(record);
  } catch (error) {
    next(error);
  }
});

app.get("/api/faculty/timetable", async (req, res) => {
  res.json({
    days: [
      { day: "Monday", slots: [{ code: "CS301", title: "Data Structures", time: "9:00 - 10:00", room: "Room 301", type: "Lecture" }] },
      { day: "Wednesday", slots: [{ code: "CS302", title: "Database Systems", time: "10:30 - 11:30", room: "Room 205", type: "Lecture" }] },
      { day: "Friday", slots: [{ code: "CS305L", title: "Operating Systems Lab", time: "2:00 - 4:00", room: "Lab 303", type: "Lab" }] },
    ],
  });
});

app.get("/api/faculty/classes", async (req, res) => {
  res.json([
    { code: "CS301", title: "Data Structures", credits: 4 },
    { code: "CS302", title: "Database Systems", credits: 4 },
    { code: "CS305L", title: "Operating Systems Lab", credits: 2 },
  ]);
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`EduERP backend running on http://localhost:${PORT}`);
});
