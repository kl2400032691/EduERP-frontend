export default function Navbar() {
  return (
    <div style={{
      background: "#020617",
      padding: "15px 20px",
      display: "flex",
      justifyContent: "space-between",
      borderBottom: "1px solid #1e293b"
    }}>
      <h3 style={{ color: "#38bdf8" }}>Dashboard</h3>
      <div>👤 Admin</div>
    </div>
  );
}