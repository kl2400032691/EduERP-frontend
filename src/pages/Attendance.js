import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createAttendance,
  deleteAttendance,
  getMeta,
  listAttendance,
  listStudents,
  updateAttendance,
} from "../services/api";
import "./management.css";

const today = new Date().toISOString().slice(0, 10);

const emptyForm = {
  studentId: "",
  studentName: "",
  date: today,
  location: "Main Campus - Block A",
  status: "Present",
  remarks: "",
  latitude: "",
  longitude: "",
  accuracy: "",
  geoCapturedAt: "",
};

export default function Attendance() {
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [locations, setLocations] = useState([
    "Main Campus - Block A",
    "Main Campus - Block B",
    "Lab Center",
    "Sports Complex",
  ]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [geoStatus, setGeoStatus] = useState("Location not captured");
  const [tracking, setTracking] = useState(false);
  const watchIdRef = useRef(null);

  const load = useCallback(async () => {
    const [attendanceData, studentData, meta] = await Promise.all([
      listAttendance({
        search,
        status: statusFilter,
        location: locationFilter,
        date: dateFilter,
      }),
      listStudents(),
      getMeta(),
    ]);

    setRows(attendanceData);
    setStudents(studentData);
    setLocations((prev) => [...new Set([...prev, ...meta.locations])]);
  }, [search, statusFilter, locationFilter, dateFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId("");
    setGeoStatus("Location not captured");
  };

  const applyGeo = useCallback((position) => {
    const lat = Number(position.coords.latitude).toFixed(6);
    const lng = Number(position.coords.longitude).toFixed(6);
    const accuracy = Math.round(position.coords.accuracy);
    const capturedAt = new Date(position.timestamp).toISOString();

    setForm((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
      accuracy: String(accuracy),
      geoCapturedAt: capturedAt,
    }));
    setGeoStatus(`Live location captured (${accuracy}m accuracy)`);
  }, []);

  const handleGeoError = useCallback((error) => {
    if (error.code === 1) {
      setGeoStatus("Location permission denied. Enable location access in browser settings.");
      return;
    }
    if (error.code === 2) {
      setGeoStatus("Location unavailable. Try again in an open-sky area.");
      return;
    }
    setGeoStatus("Location request timed out. Please retry.");
  }, []);

  const captureCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation is not supported in this browser.");
      return;
    }

    setGeoStatus("Capturing exact current location...");
    navigator.geolocation.getCurrentPosition(applyGeo, handleGeoError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  };

  const startLiveTracking = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation is not supported in this browser.");
      return;
    }
    if (watchIdRef.current !== null) return;

    setGeoStatus("Live tracking started. Position updates will be captured automatically.");
    const watchId = navigator.geolocation.watchPosition(applyGeo, handleGeoError, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    });

    watchIdRef.current = watchId;
    setTracking(true);
  };

  const stopLiveTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTracking(false);
    setGeoStatus((prev) =>
      prev.includes("captured") ? prev : "Live tracking stopped. Last captured location is retained."
    );
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleStudentPick = (studentId) => {
    const student = students.find((item) => item.id === studentId);
    if (!student) return;
    setForm({
      ...form,
      studentId,
      studentName: student.name,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.studentName.trim()) return;

    if (editingId) {
      await updateAttendance(editingId, form);
    } else {
      await createAttendance(form);
    }

    resetForm();
    load();
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setForm({
      studentId: row.studentId,
      studentName: row.studentName,
      date: row.date,
      location: row.location,
      status: row.status,
      remarks: row.remarks,
      latitude: row.latitude || "",
      longitude: row.longitude || "",
      accuracy: row.accuracy || "",
      geoCapturedAt: row.geoCapturedAt || "",
    });
    setGeoStatus(
      row.latitude && row.longitude
        ? `Loaded saved location (${row.latitude}, ${row.longitude})`
        : "No saved coordinates on this record"
    );
  };

  const handleDelete = async (id) => {
    await deleteAttendance(id);
    if (editingId === id) resetForm();
    load();
  };

  const stats = useMemo(() => {
    const present = rows.filter((r) => r.status === "Present").length;
    const absent = rows.filter((r) => r.status === "Absent").length;
    const total = rows.length;
    const rate = total ? `${Math.round((present / total) * 100)}%` : "0%";
    return { present, absent, total, rate };
  }, [rows]);

  return (
    <div className="management-page">
      <div className="hero-row">
        <h2>Attendance & Location Tracking</h2>
        <p>Mark by student, date, and location</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <p>Total Records</p>
          <h3>{stats.total}</h3>
        </div>
        <div className="stat-card">
          <p>Present</p>
          <h3>{stats.present}</h3>
        </div>
        <div className="stat-card">
          <p>Absent</p>
          <h3>{stats.absent}</h3>
        </div>
        <div className="stat-card">
          <p>Attendance Rate</p>
          <h3>{stats.rate}</h3>
        </div>
      </div>

      <div className="geo-panel">
        <div>
          <h3>Live Location Tracking</h3>
          <p>{geoStatus}</p>
        </div>
        <div className="actions">
          <button type="button" className="small" onClick={captureCurrentLocation}>
            Capture Current Location
          </button>
          {!tracking && (
            <button type="button" className="small" onClick={startLiveTracking}>
              Start Live Tracking
            </button>
          )}
          {tracking && (
            <button type="button" className="small ghost" onClick={stopLiveTracking}>
              Stop Tracking
            </button>
          )}
        </div>
      </div>

      <form className="crud-form" onSubmit={handleSubmit}>
        <select value={form.studentId} onChange={(e) => handleStudentPick(e.target.value)}>
          <option value="">Select Student (optional)</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.name} - {student.rollNo}
            </option>
          ))}
        </select>

        <input
          placeholder="Student name"
          value={form.studentName}
          onChange={(e) => setForm({ ...form, studentName: e.target.value })}
          required
        />

        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          required
        />

        <select
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        >
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
        >
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
        </select>

        <input
          placeholder="Remarks"
          value={form.remarks}
          onChange={(e) => setForm({ ...form, remarks: e.target.value })}
        />

        <input
          placeholder="Latitude"
          value={form.latitude}
          onChange={(e) => setForm({ ...form, latitude: e.target.value })}
        />
        <input
          placeholder="Longitude"
          value={form.longitude}
          onChange={(e) => setForm({ ...form, longitude: e.target.value })}
        />
        <input
          placeholder="Accuracy (m)"
          value={form.accuracy}
          onChange={(e) => setForm({ ...form, accuracy: e.target.value })}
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
          placeholder="Search by student, location, remarks"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
        </select>
        <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
          <option value="">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Date</th>
              <th>Location</th>
              <th>Coordinates</th>
              <th>Status</th>
              <th>Remarks</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan="7" className="empty">
                  No attendance rows for selected filters.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.studentName}</td>
                <td>{row.date}</td>
                <td>{row.location}</td>
                <td>
                  {row.latitude && row.longitude ? (
                    <>
                      <div className="mono">
                        {row.latitude}, {row.longitude}
                      </div>
                      <div className="meta-text">
                        Accuracy: {row.accuracy || "N/A"}m
                      </div>
                      <a
                        href={`https://maps.google.com/?q=${row.latitude},${row.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="map-link"
                      >
                        Open in Maps
                      </a>
                    </>
                  ) : (
                    <span className="meta-text">No coordinates</span>
                  )}
                </td>
                <td>{row.status}</td>
                <td>{row.remarks}</td>
                <td className="actions">
                  <button type="button" className="small" onClick={() => handleEdit(row)}>
                    Edit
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