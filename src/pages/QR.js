import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  createQrCode,
  deleteQrCode,
  listQrCodes,
  updateQrCode,
} from "../services/api";
import "./management.css";

const emptyForm = {
  label: "",
  category: "attendance",
  payload: "",
  expiresAt: "",
};

export default function QR() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const load = useCallback(async () => {
    const data = await listQrCodes({ search, category: categoryFilter });
    setRows(data);
  }, [search, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId("");
  };

  const effectivePayload = useMemo(() => {
    if (form.payload.trim()) return form.payload;
    return "EDUERP|QR|DEMO";
  }, [form.payload]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.label.trim() || !form.payload.trim()) return;

    if (editingId) {
      await updateQrCode(editingId, form);
    } else {
      await createQrCode(form);
    }

    resetForm();
    load();
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setForm({
      label: row.label,
      category: row.category,
      payload: row.payload,
      expiresAt: row.expiresAt,
    });
  };

  const handleDelete = async (id) => {
    await deleteQrCode(id);
    if (editingId === id) resetForm();
    load();
  };

  const copyPayload = async (payload) => {
    await navigator.clipboard.writeText(payload);
  };

  return (
    <div className="management-page">
      <div className="hero-row">
        <h2>QR Generator & Registry</h2>
        <p>Create and manage QR payloads</p>
      </div>

      <div className="qr-preview">
        <h3 style={{ marginTop: 0 }}>Live QR Preview</h3>
        <QRCodeCanvas value={effectivePayload} size={180} />
        <p style={{ color: "#94a3b8" }}>{effectivePayload}</p>
      </div>

      <form className="crud-form" onSubmit={handleSubmit}>
        <input
          placeholder="Label"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          required
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
        >
          <option value="attendance">Attendance</option>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="custom">Custom</option>
        </select>
        <input
          placeholder="Payload text"
          value={form.payload}
          onChange={(e) => setForm({ ...form, payload: e.target.value })}
          required
        />
        <input
          type="datetime-local"
          value={form.expiresAt}
          onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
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
          placeholder="Search label or payload"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          <option value="attendance">Attendance</option>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
          <option value="custom">Custom</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Label</th>
              <th>Category</th>
              <th>Payload</th>
              <th>Expiry</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan="5" className="empty">
                  No QR entries found.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{row.category}</td>
                <td>{row.payload}</td>
                <td>{row.expiresAt || "No expiry"}</td>
                <td className="actions">
                  <button type="button" className="small" onClick={() => handleEdit(row)}>
                    Edit
                  </button>
                  <button type="button" className="small" onClick={() => copyPayload(row.payload)}>
                    Copy
                  </button>
                  <button type="button" className="small danger" onClick={() => handleDelete(row.id)}>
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