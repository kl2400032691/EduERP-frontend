import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import Charts from "../components/Charts";
import { getMeta, listAttendance } from "../services/api";

export default function Dashboard() {
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    attendanceRate: "0%",
  });

  useEffect(() => {
    const load = async () => {
      const [meta, attendance] = await Promise.all([getMeta(), listAttendance()]);
      const present = attendance.filter((row) => row.status === "Present").length;
      const attendanceRate = attendance.length
        ? `${Math.round((present / attendance.length) * 100)}%`
        : "0%";

      setStats({
        students: meta.studentCount,
        teachers: meta.teacherCount,
        attendanceRate,
      });
    };

    load();
  }, []);

  return (
    <div style={{ display: "flex" }}>
      
      {/* ✅ Sidebar (LEFT SIDE MENU) */}
      <Sidebar />

      {/* ✅ MAIN CONTENT */}
      <div style={{ flex: 1, background: "#0f172a", minHeight: "100vh", color: "white" }}>
        
        {/* Top Navbar */}
        <Navbar />

        {/* Page Content */}
        <div style={{ padding: "20px" }}>
          <h2>Welcome Back 👋</h2>

          {/* Cards Section */}
          <div style={{ display: "flex", gap: "20px", marginTop: "20px" }}>
            
            <div style={card}>
              🎓 Students
              <h2>{stats.students}</h2>
            </div>

            <div style={card}>
              👩‍🏫 Teachers
              <h2>{stats.teachers}</h2>
            </div>

            <div style={card}>
              📍 Attendance
              <h2>{stats.attendanceRate}</h2>
            </div>

          </div>

          {/* Charts Section */}
          <Charts />
        </div>
      </div>
    </div>
  );
}

const card = {
  flex: 1,
  background: "#020617",
  border: "1px solid #1e293b",
  padding: "20px",
  borderRadius: "12px",
  textAlign: "center",
  color: "white",
  boxShadow: "0 4px 10px rgba(0,0,0,0.3)"
};