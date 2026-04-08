import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginWithCredentials } from "../services/auth";
import "./login.css";

const DEMO_CREDENTIALS = [
  { role: "admin", email: "admin@eduerp.com", password: "Admin@123", label: "Admin" },
  { role: "teacher", email: "teacher@eduerp.com", password: "Teacher@123", label: "Teacher" },
  { role: "student", email: "student@eduerp.com", password: "Student@123", label: "Student" },
  { role: "administrator", email: "administrator@eduerp.com", password: "AdminOps@123", label: "Administrator" },
];

function Login() {
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const applyDemoCredentials = (demo) => {
    setRole(demo.role);
    setEmail(demo.email);
    setPassword(demo.password);
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setIsSubmitting(true);
      const session = await loginWithCredentials({ email, password, role });
      navigate(session.route || "/dashboard");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      <section className="login-brand">
        <div className="brand-mark">A</div>
        <h1>EduERP</h1>
        <p>
          Customizable enterprise resource planning platform for educational institutions.
        </p>
        <div className="brand-stats">
          <div className="brand-card">
            <h3>5000+</h3>
            <span>Students</span>
          </div>
          <div className="brand-card">
            <h3>200+</h3>
            <span>Faculty</span>
          </div>
          <div className="brand-card">
            <h3>50+</h3>
            <span>Departments</span>
          </div>
          <div className="brand-card">
            <h3>100%</h3>
            <span>Digital</span>
          </div>
        </div>
      </section>

      <section className="login-form-wrap">
        <form className="login-form" onSubmit={handleLogin}>
          <h2>Welcome Back</h2>
          <p className="sub">Sign in to access your dashboard</p>

          <div className="role-grid">
            <button type="button" className={`role-btn ${role === "admin" ? "active" : ""}`} onClick={() => setRole("admin")}>Admin</button>
            <button type="button" className={`role-btn ${role === "teacher" ? "active" : ""}`} onClick={() => setRole("teacher")}>Teacher</button>
            <button type="button" className={`role-btn ${role === "student" ? "active" : ""}`} onClick={() => setRole("student")}>Student</button>
            <button type="button" className={`role-btn ${role === "administrator" ? "active" : ""}`} onClick={() => setRole("administrator")}>Administrator</button>
          </div>

          <div className="demo-login-wrap">
            <p>Quick demo login:</p>
            <div className="demo-login-grid">
              {DEMO_CREDENTIALS.map((demo) => (
                <button
                  key={demo.role}
                  type="button"
                  className="demo-login-btn"
                  onClick={() => applyDemoCredentials(demo)}
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>

          <label>Email / Username</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="login-action" disabled={isSubmitting}>
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>

          <div className="login-extra-row">
            <label className="remember-row">
              <input type="checkbox" />
              <span>Remember me</span>
            </label>
            <button type="button" className="link-btn">Forgot password?</button>
          </div>

          {error && <p className="error-text">{error}</p>}

          <p className="footer-note">© 2026 EduERP. All rights reserved.</p>
        </form>
      </section>
    </div>
  );
}

export default Login;