import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createStudent,
  deleteStudent,
  listStudents,
  updateStudent,
} from "../services/api";
import "./management.css";

const emptyForm = {
  name: "",
  rollNo: "",
  branch: "CSE",
  year: "1",
  email: "",
};

export default function Students() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");

  const loadStudents = useCallback(async () => {
    const data = await listStudents({
      search,
      branch: branchFilter,
      year: yearFilter,
    });
    setStudents(data);
  }, [search, branchFilter, yearFilter]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const branchOptions = useMemo(
    () => ["CSE", "ECE", "ME", "CE", "EEE", "BBA", "BCA"],
    []
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.rollNo.trim()) return;

    if (editingId) {
      await updateStudent(editingId, form);
    } else {
      await createStudent(form);
    }

    resetForm();
    loadStudents();
  };

  const handleEdit = (student) => {
    setEditingId(student.id);
    setForm({
      name: student.name,
      rollNo: student.rollNo,
      branch: student.branch,
      year: student.year,
      email: student.email,
    });
  };

  const handleDelete = async (id) => {
    await deleteStudent(id);
    if (editingId === id) resetForm();
    loadStudents();
  };

  return (
    <div className="management-page">
      <div className="hero-row">
        <h2>Students Management</h2>
        <p>{students.length} matching record(s)</p>
      </div>

      <form className="crud-form" onSubmit={handleSubmit}>
        <input
          placeholder="Student name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Roll No"
          value={form.rollNo}
          onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
          required
        />
        <select
          value={form.branch}
          onChange={(e) => setForm({ ...form, branch: e.target.value })}
        >
          {branchOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <select
          value={form.year}
          onChange={(e) => setForm({ ...form, year: e.target.value })}
        >
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
        </select>
        <input
          placeholder="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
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
          placeholder="Search by name, roll no, email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {branchOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
          <option value="">All Years</option>
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Roll No</th>
              <th>Branch</th>
              <th>Year</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr>
                <td colSpan="6" className="empty">
                  No students found for the selected filters.
                </td>
              </tr>
            )}
            {students.map((student) => (
              <tr key={student.id}>
                <td>{student.name}</td>
                <td>{student.rollNo}</td>
                <td>{student.branch}</td>
                <td>{student.year}</td>
                <td>{student.email}</td>
                <td className="actions">
                  <button type="button" className="small" onClick={() => handleEdit(student)}>
                    Edit
                  </button>
                  <button type="button" className="small danger" onClick={() => handleDelete(student.id)}>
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