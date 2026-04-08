import { useCallback, useEffect, useState } from "react";
import {
  createTeacher,
  deleteTeacher,
  listTeachers,
  updateTeacher,
} from "../services/api";
import { Link } from "react-router-dom";
import "./management.css";

const emptyForm = {
  name: "",
  employeeId: "",
  department: "Computer Science",
  subject: "",
  email: "",
  phone: "",
};

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const loadTeachers = useCallback(async () => {
    const data = await listTeachers({
      search,
      department: departmentFilter,
    });
    setTeachers(data);
  }, [search, departmentFilter]);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.employeeId.trim()) return;

    if (editingId) {
      await updateTeacher(editingId, form);
    } else {
      await createTeacher(form);
    }

    resetForm();
    loadTeachers();
  };

  const handleEdit = (teacher) => {
    setEditingId(teacher.id);
    setForm({
      name: teacher.name,
      employeeId: teacher.employeeId,
      department: teacher.department,
      subject: teacher.subject,
      email: teacher.email,
      phone: teacher.phone,
    });
  };

  const handleDelete = async (id) => {
    await deleteTeacher(id);
    if (editingId === id) resetForm();
    loadTeachers();
  };

  return (
    <div className="management-page">
      <div className="hero-row">
        <h2>Teachers Management</h2>
        <p>{teachers.length} matching record(s)</p>
      </div>

      <div className="teacher-portal-link" style={{ marginBottom: "12px" }}>
        <Link to="/teacher-dashboard" style={{ color: "#7dd3fc", textDecoration: "none" }}>
          Open Faculty Dashboard
        </Link>
      </div>

      <form className="crud-form" onSubmit={handleSubmit}>
        <input
          placeholder="Teacher name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Employee ID"
          value={form.employeeId}
          onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
          required
        />
        <select
          value={form.department}
          onChange={(e) => setForm({ ...form, department: e.target.value })}
        >
          <option>Computer Science</option>
          <option>Electronics</option>
          <option>Mechanical</option>
          <option>Civil</option>
          <option>Management</option>
        </select>
        <input
          placeholder="Subject"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
        />
        <input
          placeholder="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <input
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <button type="submit">{editingId ? "Update" : "Create"}</button>
        {editingId && (
          <button type="button" className="ghost" onClick={resetForm}>
            Cancel Edit
          </button>
        )}
      </form>

      <div className="toolbar">
        <input
          placeholder="Search by name, department, employee ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
          <option value="">All Departments</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Electronics">Electronics</option>
          <option value="Mechanical">Mechanical</option>
          <option value="Civil">Civil</option>
          <option value="Management">Management</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Employee ID</th>
              <th>Department</th>
              <th>Subject</th>
              <th>Contact</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teachers.length === 0 && (
              <tr>
                <td colSpan="6" className="empty">
                  No teachers found for current filters.
                </td>
              </tr>
            )}
            {teachers.map((teacher) => (
              <tr key={teacher.id}>
                <td>{teacher.name}</td>
                <td>{teacher.employeeId}</td>
                <td>{teacher.department}</td>
                <td>{teacher.subject}</td>
                <td>
                  {teacher.email}
                  <br />
                  {teacher.phone}
                </td>
                <td className="actions">
                  <button type="button" className="small" onClick={() => handleEdit(teacher)}>
                    Edit
                  </button>
                  <button type="button" className="small danger" onClick={() => handleDelete(teacher.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}