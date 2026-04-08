import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getStudentAssistantReply,
  listAttendance,
  listChatHistory,
  listStudents,
  sendChatMessage,
  listStudentMarks,
} from "../services/api";
import "./student-dashboard.css";

const menu = [
  "Dashboard",
  "My Courses",
  "Attendance",
  "Grades",
  "Schedule",
  "Communication",
  "Notifications",
];

const sampleCourses = [
  { code: "CS301", name: "Data Structures", credits: 4, attendance: "92%", instructor: "Prof. Sharma", grade: "A" },
  { code: "CS302", name: "Database Systems", credits: 4, attendance: "88%", instructor: "Prof. Iyer", grade: "A+" },
  { code: "CS303", name: "Computer Networks", credits: 3, attendance: "95%", instructor: "Prof. Nair", grade: "B+" },
  { code: "CS304", name: "Software Engineering", credits: 3, attendance: "90%", instructor: "Prof. Kumar", grade: "A" },
  { code: "MA301", name: "Mathematics III", credits: 3, attendance: "85%", instructor: "Prof. Desai", grade: "B" },
  { code: "CS305", name: "Operating Systems", credits: 4, attendance: "91%", instructor: "Prof. Reddy", grade: "A" },
];

function StudentDashboard() {
  const [active, setActive] = useState("My Courses");
  const [students, setStudents] = useState([]);
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatRows, setChatRows] = useState([]);
  const [myMarks, setMyMarks] = useState([]);

  const load = useCallback(async () => {
    const [studentData, attendanceData, chats, marks] = await Promise.all([
      listStudents(),
      listAttendance(),
      listChatHistory(),
      listStudentMarks(studentId),
    ]);

    setStudents(studentData);
    setAttendanceRows(attendanceData);
    setMyMarks(marks);
    setChatRows(chats.filter((row) => row.tag === "student-assistant" || row.tag === "general").slice(0, 8));

    if (!studentId && studentData.length > 0) {
      setStudentId(studentData[0].id);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedStudent = useMemo(
    () => students.find((item) => item.id === studentId),
    [students, studentId]
  );

  const today = new Date().toISOString().slice(0, 10);
  const todayRows = useMemo(
    () => attendanceRows.filter((row) => row.studentId === studentId && row.date === today),
    [attendanceRows, studentId, today]
  );

  const presentCount = todayRows.filter((row) => row.status === "Present").length;
  const absentCount = todayRows.filter((row) => row.status === "Absent").length;

  const sendStudentChat = async () => {
    if (!chatInput.trim()) return;
    const botReply = await getStudentAssistantReply({
      message: chatInput.trim(),
      studentId,
    });
    await sendChatMessage(chatInput.trim(), {
      botReply,
      tag: "student-assistant",
    });
    setChatInput("");
    load();
  };

  const renderCourses = () => (
    <>
      <h2>My Courses</h2>
      <p className="portal-sub">Enrolled courses for the current semester</p>
      <div className="card-grid">
        {sampleCourses.map((course) => (
          <div className="dark-card" key={course.code}>
            <span className="course-chip">{course.code}</span>
            <div className="data-row">
              <strong>{course.name}</strong>
              <strong style={{ color: "#16a34a" }}>{course.grade}</strong>
            </div>
            <div className="data-row"><span>Credits</span><strong>{course.credits}</strong></div>
            <div className="data-row"><span>Attendance</span><strong>{course.attendance}</strong></div>
            <div className="data-row"><span>Instructor</span><strong>{course.instructor}</strong></div>
          </div>
        ))}
      </div>
    </>
  );

  const renderAttendance = () => (
    <>
      <h2>Attendance Status</h2>
      <p className="portal-sub">View-only access: check whether you are present or absent for classes</p>

      <div className="card-grid">
        <div className="dark-card"><div className="data-row"><span>Date</span><strong>{today}</strong></div></div>
        <div className="dark-card"><div className="data-row"><span>Present</span><strong>{presentCount}</strong></div></div>
        <div className="dark-card"><div className="data-row"><span>Absent</span><strong>{absentCount}</strong></div></div>
      </div>

      <div className="panel">
        <h3 style={{ marginTop: 0 }}>My Attendance Records</h3>
        <div className="table-frame">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Status</th>
                <th>Location</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {todayRows.length === 0 && (
                <tr>
                  <td colSpan="4">No attendance records found for today.</td>
                </tr>
              )}
              {todayRows.map((row) => (
                <tr key={row.id}>
                  <td>{row.date}</td>
                  <td>{row.status}</td>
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

  const renderGrades = () => (
    <>
      <h2>My Grades</h2>
      <p className="portal-sub">Academic performance and grade details</p>
      <div className="card-grid">
        <div className="dark-card" style={{ textAlign: "center" }}><div>Current CGPA</div><h3 style={{ color: "#0ea5e9", margin: "8px 0 0" }}>8.7</h3></div>
        <div className="dark-card" style={{ textAlign: "center" }}><div>Semester GPA</div><h3 style={{ color: "#16a34a", margin: "8px 0 0" }}>9.1</h3></div>
        <div className="dark-card" style={{ textAlign: "center" }}><div>Subjects Evaluated</div><h3 style={{ margin: "8px 0 0" }}>{myMarks.length}</h3></div>
      </div>
      <div className="panel">
        <div className="table-frame">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course</th>
                <th>Assignment 1</th>
                <th>Assignment 2</th>
                <th>Midterm</th>
                <th>Final</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {sampleCourses.map((course, i) => (
                <tr key={course.code}>
                  <td>{course.code}</td>
                  <td>{course.name}</td>
                  <td>{80 + i * 2}</td>
                  <td>{85 + i}</td>
                  <td>{78 + i * 2}</td>
                  <td>{82 + i}</td>
                  <td>{course.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const renderSchedule = () => (
    <>
      <h2>Class Schedule</h2>
      <p className="portal-sub">Weekly timetable and class information</p>
      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Monday</h3>
        <div className="card-grid">
          {sampleCourses.slice(0, 3).map((course, i) => (
            <div key={course.code} className="dark-card" style={{ background: i === 0 ? "#08202d" : i === 1 ? "#082321" : "#2a210a" }}>
              <strong>{course.name}</strong>
              <p className="portal-sub">{9 + i}:00 - {10 + i}:00</p>
              <p className="portal-sub">{course.instructor}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  const renderCommunication = () => (
    <>
      <h2>Communication</h2>
      <p className="portal-sub">ChatGPT assistant and quick messages</p>
      <div className="panel-grid">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Ask ChatGPT Bot</h3>
          <textarea
            rows="4"
            placeholder="Ask about attendance, QR, courses, or schedule"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
          />
          <button type="button" className="cta-btn" onClick={sendStudentChat}>Send</button>
        </div>
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Recent Bot Messages</h3>
          {chatRows.map((row) => (
            <div key={row.id} className="note-item">
              <strong>You:</strong> {row.userMessage}
              <p className="portal-sub" style={{ marginTop: "6px" }}>
                <strong>Bot:</strong> {row.botReply}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  const renderNotifications = () => (
    <>
      <h2>Notifications</h2>
      <p className="portal-sub">Stay updated with latest announcements</p>
      <div className="note-item"><strong>Mid-term exam schedule published</strong><span className="badge">New</span><p className="portal-sub">1 hour ago</p></div>
      <div className="note-item"><strong>Assignment submitted successfully</strong><span className="badge">New</span><p className="portal-sub">3 hours ago</p></div>
      <div className="note-item"><strong>Low attendance warning</strong><span className="badge">New</span><p className="portal-sub">1 day ago</p></div>
    </>
  );

  const renderSection = () => {
    if (active === "Attendance") return renderAttendance();
    if (active === "Grades") return renderGrades();
    if (active === "Schedule") return renderSchedule();
    if (active === "Communication") return renderCommunication();
    if (active === "Notifications") return renderNotifications();
    return renderCourses();
  };

  return (
    <div className="student-shell">
      <aside className="student-side">
        <div className="student-brand">
          <strong>🎓</strong>
          <span>EduERP</span>
        </div>
        <p className="nav-title">NAVIGATION</p>
        {menu.map((item) => (
          <button
            key={item}
            className={`side-btn ${active === item ? "active" : ""}`}
            onClick={() => setActive(item)}
          >
            {item}
          </button>
        ))}
      </aside>

      <main className="student-main">
        <div className="top-strip">
          <input className="search-box" placeholder="Search..." />
          <div className="profile-box">
            <div className="avatar">A</div>
            <div>
              <strong>{selectedStudent?.name || "Arjun Reddy"}</strong>
              <div style={{ color: "#8ea3c0", fontSize: "12px" }}>Student</div>
            </div>
          </div>
        </div>
        <div className="portal-content">{renderSection()}</div>
      </main>
    </div>
  );
}

export default StudentDashboard;