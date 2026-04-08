const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:8081/api";

async function request(path, options = {}) {
	const response = await fetch(`${API_BASE}${path}`, {
		headers: {
			"Content-Type": "application/json",
			...(options.headers || {}),
		},
		...options,
	});

	if (response.status === 204) return true;

	const text = await response.text();
	const data = text ? JSON.parse(text) : null;

	if (!response.ok) {
		throw new Error(data?.message || "Request failed");
	}

	return data;
}

function query(params = {}) {
	const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "");
	if (!entries.length) return "";
	const searchParams = new URLSearchParams(entries);
	return `?${searchParams.toString()}`;
}

export async function login(payload) {
	return request("/auth/login", {
		method: "POST",
		body: JSON.stringify(payload),
	});
}

export async function listStudents(filters = {}) {
	return request(`/students${query(filters)}`);
}

export async function createStudent(payload) {
	return request("/students", {
		method: "POST",
		body: JSON.stringify(payload),
	});
}

export async function updateStudent(id, payload) {
	return request(`/students/${id}`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
}

export async function deleteStudent(id) {
	return request(`/students/${id}`, { method: "DELETE" });
}

export async function listTeachers(filters = {}) {
	return request(`/teachers${query(filters)}`);
}

export async function createTeacher(payload) {
	return request("/teachers", {
		method: "POST",
		body: JSON.stringify(payload),
	});
}

export async function updateTeacher(id, payload) {
	return request(`/teachers/${id}`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
}

export async function deleteTeacher(id) {
	return request(`/teachers/${id}`, { method: "DELETE" });
}

export async function listAttendance(filters = {}) {
	return request(`/attendance${query(filters)}`);
}

export async function createAttendance(payload) {
	return request("/attendance", {
		method: "POST",
		body: JSON.stringify(payload),
	});
}

export async function updateAttendance(id, payload) {
	return request(`/attendance/${id}`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
}

export async function deleteAttendance(id) {
	return request(`/attendance/${id}`, { method: "DELETE" });
}

export async function listQrCodes(filters = {}) {
	return request(`/qr-codes${query(filters)}`);
}

export async function createQrCode(payload) {
	return request("/qr-codes", {
		method: "POST",
		body: JSON.stringify(payload),
	});
}

export async function updateQrCode(id, payload) {
	return request(`/qr-codes/${id}`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
}

export async function deleteQrCode(id) {
	return request(`/qr-codes/${id}`, { method: "DELETE" });
}

export async function listStudentMarks(studentId = "") {
	return request(`/student-marks${query({ studentId })}`);
}

export async function upsertStudentMark(payload) {
	return request("/student-marks/upsert", {
		method: "POST",
		body: JSON.stringify(payload),
	});
}

export async function getStudentAssistantReply({ message, studentId }) {
	const data = await request("/assistant/student-reply", {
		method: "POST",
		body: JSON.stringify({ message, studentId }),
	});
	return data.reply;
}

export async function getTeacherAssistantReply({ message, studentId }) {
	const data = await request("/assistant/teacher-reply", {
		method: "POST",
		body: JSON.stringify({ message, studentId }),
	});
	return data.reply;
}

export async function listChatHistory() {
	return request("/chat-history");
}

export async function sendChatMessage(message, options = {}) {
	return request("/chat-history/send", {
		method: "POST",
		body: JSON.stringify({
			message,
			botReply: options.botReply,
			tag: options.tag,
		}),
	});
}

export async function updateChatMessage(id, payload) {
	return request(`/chat-history/${id}`, {
		method: "PUT",
		body: JSON.stringify(payload),
	});
}

export async function deleteChatMessage(id) {
	return request(`/chat-history/${id}`, { method: "DELETE" });
}

export async function clearChatHistory() {
	return request("/chat-history", { method: "DELETE" });
}

export async function getMeta() {
	return request("/meta");
}

export async function markAttendanceFromQrScan({ studentId, payload, geo = {} }) {
	return request("/attendance/scan-from-qr", {
		method: "POST",
		body: JSON.stringify({ studentId, payload, geo }),
	});
}
