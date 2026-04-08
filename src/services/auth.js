import { login as loginApi } from "./api";

const AUTH_KEY = "eduERP_auth_session";

const USERS = [
  {
    id: "admin-1",
    role: "admin",
    email: "admin@eduerp.com",
    password: "Admin@123",
    name: "Admin User",
    route: "/dashboard",
  },
  {
    id: "teacher-1",
    role: "teacher",
    email: "teacher@eduerp.com",
    password: "Teacher@123",
    name: "Prof. Iyer",
    route: "/teacher-dashboard",
  },
  {
    id: "student-1",
    role: "student",
    email: "student@eduerp.com",
    password: "Student@123",
    name: "Arjun Reddy",
    route: "/student-dashboard",
  },
  {
    id: "administrator-1",
    role: "administrator",
    email: "administrator@eduerp.com",
    password: "AdminOps@123",
    name: "Operations Admin",
    route: "/dashboard",
  },
];

export async function loginWithCredentials({ email, password, role }) {
  const data = await loginApi({ email, password, role });
  const session = data?.session;

  if (!session) {
    throw new Error("Login failed");
  }

  localStorage.setItem(AUTH_KEY, JSON.stringify(session));
  return session;
}

export function getSession() {
  const raw = localStorage.getItem(AUTH_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem(AUTH_KEY);
    return null;
  }
}

export function logoutSession() {
  localStorage.removeItem(AUTH_KEY);
}

export function getDemoCredentials() {
  return USERS.map((u) => ({ role: u.role, email: u.email, password: u.password }));
}
