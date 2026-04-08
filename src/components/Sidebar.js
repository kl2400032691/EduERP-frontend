import { Link } from "react-router-dom";

export default function Sidebar() {
  return (
    <div style={sidebar}>
      <h2 style={{ color: "#38bdf8" }}>EduERP</h2>

      <nav style={{ marginTop: "30px" }}>
        <Link to="/dashboard" style={link}>🏠 Dashboard</Link>
        <Link to="/students" style={link}>🎓 Students</Link>
        <Link to="/teachers" style={link}>👩‍🏫 Teachers</Link>
        <Link to="/attendance" style={link}>📍 Attendance</Link>
        <Link to="/qr" style={link}>📱 QR Code</Link>
        <Link to="/chatbot" style={link}>🤖 ChatGPT</Link>
      </nav>
    </div>
  );
}

const sidebar = {
  width: "220px",
  height: "100vh",
  background: "#020617",
  color: "white",
  padding: "20px"
};

const link = {
  display: "block",
  margin: "15px 0",
  color: "#cbd5f5",
  textDecoration: "none",
  fontSize: "16px"
};