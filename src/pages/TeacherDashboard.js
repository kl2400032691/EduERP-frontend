import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getTeacherAssistantReply,
  listAttendance,
  listChatHistory,
  listQrCodes,
  listStudentMarks,
  listStudents,
  markAttendanceFromQrScan,
  sendChatMessage,
  upsertStudentMark,
} from "../services/api";
import "./teacher-dashboard.css";

const menu = [
  "Dashboard",
  "Marks",
  "Grades",
  "Student Profile",
  "Attendance",
  "Time Table",
  "Communication",
  "Notifications",
];

const facultyClasses = [
  { code: "CS301", title: "Data Structures", time: "9:00 - 10:00", room: "Room 301", type: "Lecture" },
  { code: "CS302", title: "Database Systems", time: "10:30 - 11:30", room: "Room 205", type: "Lecture" },
  { code: "CS305L", title: "Operating Systems Lab", time: "2:00 - 4:00", room: "Lab 303", type: "Lab" },
];

const facultyTimetable = [
  { day: "Monday", slots: facultyClasses.slice(0, 2) },
  { day: "Wednesday", slots: facultyClasses.slice(1, 3) },
  { day: "Friday", slots: facultyClasses.slice(0, 3) },
];

export default function TeacherDashboard() {
  const [active, setActive] = useState("Dashboard");
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [attendanceQr, setAttendanceQr] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [search, setSearch] = useState("");
  const [marks, setMarks] = useState([]);
  const [message, setMessage] = useState("");
  const [scanPayload, setScanPayload] = useState("");
  const [scanMessage, setScanMessage] = useState("");
  const [scanError, setScanError] = useState("");
  const [tracking, setTracking] = useState(false);
  const [geoStatus, setGeoStatus] = useState("Location not captured");
  const [geo, setGeo] = useState({ latitude: "", longitude: "", accuracy: "", geoCapturedAt: "" });
  const [teacherChatInput, setTeacherChatInput] = useState("");
  const [teacherChatRows, setTeacherChatRows] = useState([]);
  const watchIdRef = useRef(null);

  const load = useCallback(async () => {
    const [studentData, attendanceData, qrData, markData, chats] = await Promise.all([
      listStudents(),
      listAttendance(),
      listQrCodes({ category: "attendance" }),
      listStudentMarks(),
      listChatHistory(),
    ]);
    setStudents(studentData);
    setAttendance(attendanceData);
    setAttendanceQr(qrData);
    setMarks(markData);
    setTeacherChatRows(chats.filter((row) => row.tag === "teacher-assistant").slice(0, 8));
    if (!selectedStudentId && studentData.length > 0) {
      setSelectedStudentId(studentData[0].id);
    }
  }, [selectedStudentId]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedStudent = useMemo(
    () => students.find((student) => student.id === selectedStudentId),
    [students, selectedStudentId]
  );

  const selectedMarks = useMemo(
    () => marks.filter((item) => item.studentId === selectedStudentId),
    [marks, selectedStudentId]
  );

  const selectedAttendance = useMemo(
    () =>
      attendance.filter(
        (row) =>
          (!selectedStudentId || row.studentId === selectedStudentId) &&
          (!search || row.studentName?.toLowerCase().includes(search.toLowerCase()) || row.location?.toLowerCase().includes(search.toLowerCase()))
      ),
    [attendance, selectedStudentId, search]
  );

  const today = new Date().toISOString().slice(0, 10);
  const todayRows = useMemo(
    () => selectedAttendance.filter((row) => row.date === today),
    [selectedAttendance, today]
  );
  const todayPresent = todayRows.filter((row) => row.status === "Present").length;
  const todayAbsent = todayRows.filter((row) => row.status === "Absent").length;

  const presentCount = attendance.filter((row) => row.status === "Present").length;
  const absentCount = attendance.filter((row) => row.status === "Absent").length;
  const attendanceRate = attendance.length ? `${Math.round((presentCount / attendance.length) * 100)}%` : "0%";

  const handleSaveMark = async (subject, score) => {
    if (!selectedStudentId) return;
    const numericScore = Math.max(0, Math.min(100, Number(score) || 0));
    const grade = numericScore >= 90 ? "A+" : numericScore >= 80 ? "A" : numericScore >= 70 ? "B+" : numericScore >= 60 ? "B" : "C";
    await upsertStudentMark({
      studentId: selectedStudentId,
      subject,
      score: numericScore,
      total: 100,
      grade,
    });
    setMessage(`Saved ${subject} mark for ${selectedStudent?.name || "student"}.`);
    load();
  };

  const askTeacherAssistant = async () => {
    if (!teacherChatInput.trim()) return;
    const botReply = await getTeacherAssistantReply({
      message: teacherChatInput.trim(),
      studentId: selectedStudentId,
    });
    await sendChatMessage(teacherChatInput.trim(), {
      botReply,
      tag: "teacher-assistant",
    });
    setTeacherChatInput("");
    load();
  };

  const applyGeo = useCallback((position) => {
    setGeo({
      latitude: Number(position.coords.latitude).toFixed(6),
      longitude: Number(position.coords.longitude).toFixed(6),
      accuracy: String(Math.round(position.coords.accuracy)),
      geoCapturedAt: new Date(position.timestamp).toISOString(),
    });
    setGeoStatus(`Live location captured (${Math.round(position.coords.accuracy)}m accuracy)`);
  }, []);

  const onGeoError = useCallback((error) => {
    if (error.code === 1) {
      setGeoStatus("Location permission denied.");
      return;
    }
    if (error.code === 2) {
      setGeoStatus("Location unavailable.");
      return;
    }
    setGeoStatus("Location request timed out.");
  }, []);

  const captureCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation not supported in this browser.");
      return;
    }
    setGeoStatus("Capturing location...");
    navigator.geolocation.getCurrentPosition(applyGeo, onGeoError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  };

  const startLiveTracking = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation not supported in this browser.");
      return;
    }
    if (watchIdRef.current !== null) return;
    const watchId = navigator.geolocation.watchPosition(applyGeo, onGeoError, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    });
    watchIdRef.current = watchId;
    setTracking(true);
    setGeoStatus("Live tracking started.");
  };

  const stopLiveTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTracking(false);
    setGeoStatus((prev) => (prev.includes("captured") ? prev : "Live tracking stopped."));
  }, []);

  const scanAndMarkAttendance = async () => {
    if (!selectedStudentId || !scanPayload.trim()) return;
    setScanMessage("");
    setScanError("");
    try {
      await markAttendanceFromQrScan({
        studentId: selectedStudentId,
        payload: scanPayload.trim(),
        geo,
      });
      setScanPayload("");
      setScanMessage("Attendance marked as Present via QR scan.");
      await load();
    } catch (error) {
      setScanError(error.message || "Unable to mark attendance via QR.");
    }
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const contentDashboard = () => (
    <>
      <h2>Faculty Dashboard</h2>
      <p className="teacher-sub">Only faculty classes, faculty attendance access, and faculty timetable</p>
      <div className="teacher-grid">
        <div className="teacher-card">
          <span className="teacher-chip">Classes</span>
          <div className="teacher-row"><span>Assigned Classes</span><strong>{facultyClasses.length}</strong></div>
          <div className="teacher-row"><span>Students</span><strong>{students.length}</strong></div>
          <div className="teacher-row"><span>Attendance Rate</span><strong>{attendanceRate}</strong></div>
        </div>
        <div className="teacher-card">
          <span className="teacher-chip">Attendance</span>
          <div className="teacher-row"><span>Present</span><strong>{presentCount}</strong></div>
          <div className="teacher-row"><span>Absent</span><strong>{absentCount}</strong></div>
          <div className="teacher-row"><span>Records</span><strong>{attendance.length}</strong></div>
        </div>
        <div className="teacher-card">
          <span className="teacher-chip">Timetable</span>
          <div className="teacher-row"><span>Faculty Slots</span><strong>Morning + Lab</strong></div>
          <div className="teacher-row"><span>Room</span><strong>301 / 205 / Lab 303</strong></div>
          <div className="teacher-row"><span>Mode</span><strong>Faculty only</strong></div>
        </div>
      </div>
    </>
  );

  const contentMarks = () => {
    const subjects = ["Data Structures", "Database Systems", "Operating Systems"];
    return (
      <>
        <h2>Students Marks</h2>
        <p className="teacher-sub">Manage internal marks for faculty classes</p>
        <div className="teacher-section-grid">
          <div className="teacher-panel">
            <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} - {student.rollNo}
                </option>
              ))}
            </select>
            {subjects.map((subject) => {
              const current = marks.find((item) => item.studentId === selectedStudentId && item.subject === subject);
              return (
                <div key={subject} className="teacher-note">
                  <strong>{subject}</strong>
                  <p className="teacher-meta">Current: {current ? `${current.score}/100 (${current.grade})` : "Not set"}</p>
                  <input
                    defaultValue={current?.score || ""}
                    placeholder="Enter score"
                    onBlur={(e) => handleSaveMark(subject, e.target.value)}
                  />
                </div>
              );
            })}
            {message && <p className="teacher-meta">{message}</p>}
          </div>
          <div className="teacher-panel">
            <h3 style={{ marginTop: 0 }}>Selected Student</h3>
            <p><strong>Name:</strong> {selectedStudent?.name || "-"}</p>
            <p><strong>Roll No:</strong> {selectedStudent?.rollNo || "-"}</p>
            <p><strong>Branch:</strong> {selectedStudent?.branch || "-"}</p>
            <p><strong>Year:</strong> {selectedStudent?.year || "-"}</p>
          </div>
        </div>
      </>
    );
  };

  const contentGrades = () => (
    <>
      <h2>Student Grades</h2>
      <p className="teacher-sub">View and update grade distribution for faculty classes</p>
      <div className="teacher-panel">
        <table className="teacher-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Subject</th>
              <th>Score</th>
              <th>Grade</th>
            </tr>
          </thead>
          <tbody>
            {selectedMarks.length === 0 && (
              <tr><td colSpan="4">No marks set for the selected student.</td></tr>
            )}
            {selectedMarks.map((item) => (
              <tr key={`${item.studentId}-${item.subject}`}>
                <td>{selectedStudent?.name || selectedStudentId}</td>
                <td>{item.subject}</td>
                <td>{item.score}/100</td>
                <td>{item.grade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const contentProfile = () => (
    <>
      <h2>Student Profile</h2>
      <p className="teacher-sub">Faculty view of student profile data</p>
      <div className="teacher-grid">
        {students.slice(0, 6).map((student) => {
          const studentMarks = marks.filter((item) => item.studentId === student.id);
          const avg = studentMarks.length
            ? Math.round(studentMarks.reduce((sum, item) => sum + item.score, 0) / studentMarks.length)
            : 0;
          return (
            <div className="teacher-card" key={student.id}>
              <span className="teacher-chip">{student.rollNo}</span>
              <div className="teacher-row"><span>Name</span><strong>{student.name}</strong></div>
              <div className="teacher-row"><span>Branch</span><strong>{student.branch}</strong></div>
              <div className="teacher-row"><span>Year</span><strong>{student.year}</strong></div>
              <div className="teacher-row"><span>Average</span><strong>{avg || "-"}</strong></div>
            </div>
          );
        })}
      </div>
    </>
  );

  const contentAttendance = () => (
    <>
      <h2>Faculty Attendance</h2>
      <p className="teacher-sub">Faculty can scan student QR and capture live location to mark attendance</p>

      <div className="teacher-grid teacher-grid-compact">
        <div className="teacher-card"><div className="teacher-row"><span>Date</span><strong>{today}</strong></div></div>
        <div className="teacher-card"><div className="teacher-row"><span>Present</span><strong>{todayPresent}</strong></div></div>
        <div className="teacher-card"><div className="teacher-row"><span>Absent</span><strong>{todayAbsent}</strong></div></div>
      </div>

      <div className="teacher-section-grid">
        <div className="teacher-panel">
          <h3 style={{ marginTop: 0 }}>QR Attendance Scan</h3>
          <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name} - {student.rollNo}
              </option>
            ))}
          </select>
          <input
            placeholder="Scan QR payload"
            value={scanPayload}
            onChange={(e) => setScanPayload(e.target.value)}
          />

          <div>
            <button type="button" className="teacher-mini-btn" onClick={captureCurrentLocation}>
              Capture Location
            </button>
            {!tracking && (
              <button type="button" className="teacher-mini-btn" onClick={startLiveTracking}>
                Start Tracking
              </button>
            )}
            {tracking && (
              <button type="button" className="teacher-mini-btn" onClick={stopLiveTracking}>
                Stop Tracking
              </button>
            )}
            <button type="button" className="teacher-btn" onClick={scanAndMarkAttendance}>
              Scan and Mark Present
            </button>
          </div>

          <p className="teacher-meta" style={{ marginTop: "10px" }}>{geoStatus}</p>
          {geo.latitude && (
            <p className="teacher-meta">
              Geo: {geo.latitude}, {geo.longitude} ({geo.accuracy}m)
            </p>
          )}
          {scanMessage && <p className="teacher-ok-text">{scanMessage}</p>}
          {scanError && <p className="teacher-error-text">{scanError}</p>}

          <p className="teacher-sub" style={{ marginTop: "10px" }}>Quick QR payloads:</p>
          {attendanceQr.map((qr) => (
            <button
              key={qr.id}
              type="button"
              className="teacher-mini-btn"
              onClick={() => setScanPayload(qr.payload)}
            >
              {qr.label}
            </button>
          ))}
        </div>

        <div className="teacher-panel">
          <h3 style={{ marginTop: 0 }}>Today Records</h3>
          <input placeholder="Search student or location" value={search} onChange={(e) => setSearch(e.target.value)} />
          <table className="teacher-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Status</th>
                <th>Location</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {todayRows.length === 0 && (
                <tr><td colSpan="4">No attendance rows found for today.</td></tr>
              )}
              {todayRows.map((row) => (
                <tr key={row.id}>
                  <td>{row.studentName}</td>
                  <td>
                    <span className={`teacher-status ${row.status === "Present" ? "ok" : "warn"}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>{row.location}</td>
                  <td>{row.scannedAt ? new Date(row.scannedAt).toLocaleTimeString() : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const contentTimeTable = () => (
    <>
      <h2>Faculty Time Table</h2>
      <p className="teacher-sub">Only your assigned faculty classes are shown here</p>
      {facultyTimetable.map((day) => (
        <div className="teacher-panel" key={day.day}>
          <h3 style={{ marginTop: 0 }}>{day.day}</h3>
          <div className="teacher-grid">
            {day.slots.map((slot) => (
              <div className="teacher-card" key={slot.code}>
                <span className="teacher-chip">{slot.code}</span>
                <div className="teacher-row"><span>Class</span><strong>{slot.title}</strong></div>
                <div className="teacher-row"><span>Time</span><strong>{slot.time}</strong></div>
                <div className="teacher-row"><span>Room</span><strong>{slot.room}</strong></div>
                <div className="teacher-row"><span>Type</span><strong>{slot.type}</strong></div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );

  const contentCommunication = () => (
    <>
      <h2>Communication</h2>
      <p className="teacher-sub">Ask for full student information, attendance, or grades</p>
      <div className="teacher-section-grid">
        <div className="teacher-panel">
          <h3 style={{ marginTop: 0 }}>Teacher Chatbot Assistant</h3>
          <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name} - {student.rollNo}
              </option>
            ))}
          </select>
          <textarea
            rows="4"
            placeholder="Ask: full student details / attendance / grades"
            value={teacherChatInput}
            onChange={(e) => setTeacherChatInput(e.target.value)}
          />
          <button type="button" className="teacher-btn" onClick={askTeacherAssistant}>
            Ask Assistant
          </button>
        </div>
        <div className="teacher-panel">
          <h3 style={{ marginTop: 0 }}>Recent Assistant Replies</h3>
          {teacherChatRows.length === 0 && <p className="teacher-meta">No teacher assistant chat yet.</p>}
          {teacherChatRows.map((row) => (
            <div className="teacher-note" key={row.id}>
              <strong>You:</strong> {row.userMessage}
              <p className="teacher-meta" style={{ marginTop: "6px" }}>
                <strong>Assistant:</strong> {row.botReply}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  const contentNotifications = () => (
    <>
      <h2>Notifications</h2>
      <p className="teacher-sub">Faculty notices only</p>
      <div className="teacher-note"><strong>New attendance report available</strong><p className="teacher-meta">Faculty attendance summary updated today.</p></div>
      <div className="teacher-note"><strong>Marks submission deadline</strong><p className="teacher-meta">Upload internal marks before Friday 5 PM.</p></div>
      <div className="teacher-note"><strong>Timetable update</strong><p className="teacher-meta">Operating Systems lab shifted to Lab 303.</p></div>
    </>
  );

  const content =
    active === "Marks"
      ? contentMarks()
      : active === "Grades"
        ? contentGrades()
      : active === "Student Profile"
        ? contentProfile()
        : active === "Attendance"
          ? contentAttendance()
          : active === "Time Table"
            ? contentTimeTable()
            : active === "Communication"
              ? contentCommunication()
              : active === "Notifications"
                ? contentNotifications()
                : contentDashboard();

  return (
    <div className="teacher-shell">
      <aside className="teacher-side">
        <div className="teacher-brand">
          <strong>🎓</strong>
          <span>EduERP</span>
        </div>
        <p className="teacher-nav-title">NAVIGATION</p>
        {menu.map((item) => (
          <button key={item} className={`teacher-side-btn ${active === item ? "active" : ""}`} onClick={() => setActive(item)}>
            {item}
          </button>
        ))}
      </aside>

      <main className="teacher-main">
        <div className="teacher-top">
          <input className="teacher-search" placeholder="Search..." />
          <div className="teacher-profile">
            <div className="teacher-avatar">P</div>
            <div>
              <strong>Prof. Iyer</strong>
              <div style={{ color: "#8ea3c0", fontSize: "12px" }}>Faculty</div>
            </div>
          </div>
        </div>
        <div className="teacher-content">{content}</div>
      </main>
    </div>
  );
}
