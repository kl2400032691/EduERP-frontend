package com.eduerp.backend.controller;

import com.eduerp.backend.model.Attendance;
import com.eduerp.backend.model.ChatMessage;
import com.eduerp.backend.model.QrCode;
import com.eduerp.backend.model.Student;
import com.eduerp.backend.model.StudentMark;
import com.eduerp.backend.model.Teacher;
import com.eduerp.backend.repository.AttendanceRepository;
import com.eduerp.backend.repository.ChatMessageRepository;
import com.eduerp.backend.repository.QrCodeRepository;
import com.eduerp.backend.repository.StudentMarkRepository;
import com.eduerp.backend.repository.StudentRepository;
import com.eduerp.backend.repository.TeacherRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class ApiController {

    private static final List<DemoUser> DEMO_USERS = List.of(
            new DemoUser("admin-1", "admin", "admin@eduerp.com", "Admin@123", "Admin User", "/dashboard"),
            new DemoUser("teacher-1", "teacher", "teacher@eduerp.com", "Teacher@123", "Prof. Iyer", "/teacher-dashboard"),
            new DemoUser("student-1", "student", "student@eduerp.com", "Student@123", "Arjun Reddy", "/student-dashboard"),
            new DemoUser("administrator-1", "administrator", "administrator@eduerp.com", "AdminOps@123", "Operations Admin", "/dashboard")
    );

    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final AttendanceRepository attendanceRepository;
    private final QrCodeRepository qrCodeRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final StudentMarkRepository studentMarkRepository;

    public ApiController(
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            AttendanceRepository attendanceRepository,
            QrCodeRepository qrCodeRepository,
            ChatMessageRepository chatMessageRepository,
            StudentMarkRepository studentMarkRepository
    ) {
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.attendanceRepository = attendanceRepository;
        this.qrCodeRepository = qrCodeRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.studentMarkRepository = studentMarkRepository;
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase();
        String password = payload.getOrDefault("password", "");
        String role = normalizeRole(payload.getOrDefault("role", "student"));

        DemoUser user = DEMO_USERS.stream()
                .filter(item -> item.email().equalsIgnoreCase(email))
                .filter(item -> item.password().equals(password))
                .filter(item -> normalizeRole(item.role()).equals(role))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

        Map<String, String> session = new LinkedHashMap<>();
        session.put("id", user.id());
        session.put("role", normalizeRole(user.role()));
        session.put("name", user.name());
        session.put("email", user.email());
        session.put("route", user.route());
        session.put("loginAt", nowIso());
        return Map.of("success", true, "session", session);
    }

    @GetMapping("/students")
    public List<Student> listStudents(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String year
    ) {
        return studentRepository.findAll().stream()
                .filter(s -> isBlank(search)
                        || containsAnyIgnoreCase(search, s.getName(), s.getRollNo(), s.getEmail(), s.getBranch()))
                .filter(s -> isBlank(branch) || branch.equals(s.getBranch()))
                .filter(s -> isBlank(year) || year.equals(s.getYear()))
                .sorted(byCreatedAtDesc(Student::getCreatedAt))
                .collect(Collectors.toList());
    }

    @PostMapping("/students")
    public Student createStudent(@RequestBody Student payload) {
        Student student = new Student();
        student.setId(newId("stu"));
        student.setName(payload.getName());
        student.setRollNo(payload.getRollNo());
        student.setBranch(payload.getBranch());
        student.setYear(payload.getYear());
        student.setEmail(payload.getEmail());
        student.setCreatedAt(nowIso());
        return studentRepository.save(student);
    }

    @PutMapping("/students/{id}")
    public Student updateStudent(@PathVariable String id, @RequestBody Student payload) {
        Student existing = studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));

        existing.setName(orElse(payload.getName(), existing.getName()));
        existing.setRollNo(orElse(payload.getRollNo(), existing.getRollNo()));
        existing.setBranch(orElse(payload.getBranch(), existing.getBranch()));
        existing.setYear(orElse(payload.getYear(), existing.getYear()));
        existing.setEmail(orElse(payload.getEmail(), existing.getEmail()));
        return studentRepository.save(existing);
    }

    @DeleteMapping("/students/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStudent(@PathVariable String id) {
        studentRepository.deleteById(id);
        attendanceRepository.deleteByStudentId(id);
    }

    @GetMapping("/teachers")
    public List<Teacher> listTeachers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department
    ) {
        return teacherRepository.findAll().stream()
                .filter(t -> isBlank(search)
                        || containsAnyIgnoreCase(search, t.getName(), t.getEmployeeId(), t.getDepartment(), t.getSubject(), t.getEmail()))
                .filter(t -> isBlank(department) || department.equals(t.getDepartment()))
                .sorted(byCreatedAtDesc(Teacher::getCreatedAt))
                .collect(Collectors.toList());
    }

    @PostMapping("/teachers")
    public Teacher createTeacher(@RequestBody Teacher payload) {
        Teacher teacher = new Teacher();
        teacher.setId(newId("tch"));
        teacher.setName(payload.getName());
        teacher.setEmployeeId(payload.getEmployeeId());
        teacher.setDepartment(payload.getDepartment());
        teacher.setSubject(payload.getSubject());
        teacher.setEmail(payload.getEmail());
        teacher.setPhone(payload.getPhone());
        teacher.setCreatedAt(nowIso());
        return teacherRepository.save(teacher);
    }

    @PutMapping("/teachers/{id}")
    public Teacher updateTeacher(@PathVariable String id, @RequestBody Teacher payload) {
        Teacher existing = teacherRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found"));

        existing.setName(orElse(payload.getName(), existing.getName()));
        existing.setEmployeeId(orElse(payload.getEmployeeId(), existing.getEmployeeId()));
        existing.setDepartment(orElse(payload.getDepartment(), existing.getDepartment()));
        existing.setSubject(orElse(payload.getSubject(), existing.getSubject()));
        existing.setEmail(orElse(payload.getEmail(), existing.getEmail()));
        existing.setPhone(orElse(payload.getPhone(), existing.getPhone()));
        return teacherRepository.save(existing);
    }

    @DeleteMapping("/teachers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTeacher(@PathVariable String id) {
        teacherRepository.deleteById(id);
    }

    @GetMapping("/attendance")
    public List<Attendance> listAttendance(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String date
    ) {
        return attendanceRepository.findAll().stream()
                .filter(a -> isBlank(search)
                        || containsAnyIgnoreCase(search, a.getStudentName(), a.getLocation(), a.getRemarks()))
                .filter(a -> isBlank(status) || status.equals(a.getStatus()))
                .filter(a -> isBlank(location) || location.equals(a.getLocation()))
                .filter(a -> isBlank(date) || date.equals(a.getDate()))
                .sorted(byCreatedAtDesc(Attendance::getCreatedAt))
                .collect(Collectors.toList());
    }

    @PostMapping("/attendance")
    public Attendance createAttendance(@RequestBody Attendance payload) {
        Attendance row = new Attendance();
        row.setId(newId("att"));
        row.setStudentId(orElse(payload.getStudentId(), ""));
        row.setStudentName(payload.getStudentName());
        row.setDate(payload.getDate());
        row.setLocation(payload.getLocation());
        row.setStatus(payload.getStatus());
        row.setRemarks(orElse(payload.getRemarks(), ""));
        row.setLatitude(orElse(payload.getLatitude(), ""));
        row.setLongitude(orElse(payload.getLongitude(), ""));
        row.setAccuracy(orElse(payload.getAccuracy(), ""));
        row.setGeoCapturedAt(orElse(payload.getGeoCapturedAt(), ""));
        row.setCreatedAt(nowIso());
        return attendanceRepository.save(row);
    }

    @PutMapping("/attendance/{id}")
    public Attendance updateAttendance(@PathVariable String id, @RequestBody Attendance payload) {
        Attendance existing = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attendance row not found"));

        existing.setStudentId(orElse(payload.getStudentId(), existing.getStudentId()));
        existing.setStudentName(orElse(payload.getStudentName(), existing.getStudentName()));
        existing.setDate(orElse(payload.getDate(), existing.getDate()));
        existing.setLocation(orElse(payload.getLocation(), existing.getLocation()));
        existing.setStatus(orElse(payload.getStatus(), existing.getStatus()));
        existing.setRemarks(orElse(payload.getRemarks(), existing.getRemarks()));
        existing.setLatitude(orElse(payload.getLatitude(), existing.getLatitude()));
        existing.setLongitude(orElse(payload.getLongitude(), existing.getLongitude()));
        existing.setAccuracy(orElse(payload.getAccuracy(), existing.getAccuracy()));
        existing.setGeoCapturedAt(orElse(payload.getGeoCapturedAt(), existing.getGeoCapturedAt()));
        return attendanceRepository.save(existing);
    }

    @DeleteMapping("/attendance/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAttendance(@PathVariable String id) {
        attendanceRepository.deleteById(id);
    }

    @GetMapping("/qr-codes")
    public List<QrCode> listQrCodes(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category
    ) {
        return qrCodeRepository.findAll().stream()
                .filter(q -> isBlank(search)
                        || containsAnyIgnoreCase(search, q.getLabel(), q.getPayload(), q.getCategory()))
                .filter(q -> isBlank(category) || category.equalsIgnoreCase(q.getCategory()))
                .sorted(byCreatedAtDesc(QrCode::getCreatedAt))
                .collect(Collectors.toList());
    }

    @PostMapping("/qr-codes")
    public QrCode createQrCode(@RequestBody QrCode payload) {
        QrCode row = new QrCode();
        row.setId(newId("qr"));
        row.setLabel(payload.getLabel());
        row.setCategory(payload.getCategory());
        row.setPayload(payload.getPayload());
        row.setExpiresAt(orElse(payload.getExpiresAt(), ""));
        row.setCreatedAt(nowIso());
        return qrCodeRepository.save(row);
    }

    @PutMapping("/qr-codes/{id}")
    public QrCode updateQrCode(@PathVariable String id, @RequestBody QrCode payload) {
        QrCode existing = qrCodeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "QR row not found"));

        existing.setLabel(orElse(payload.getLabel(), existing.getLabel()));
        existing.setCategory(orElse(payload.getCategory(), existing.getCategory()));
        existing.setPayload(orElse(payload.getPayload(), existing.getPayload()));
        existing.setExpiresAt(orElse(payload.getExpiresAt(), existing.getExpiresAt()));
        return qrCodeRepository.save(existing);
    }

    @DeleteMapping("/qr-codes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQrCode(@PathVariable String id) {
        qrCodeRepository.deleteById(id);
    }

    @GetMapping("/student-marks")
    public List<StudentMark> listStudentMarks(@RequestParam(required = false) String studentId) {
        if (isBlank(studentId)) {
            return studentMarkRepository.findAll().stream()
                    .sorted(byCreatedAtDesc(StudentMark::getUpdatedAt))
                    .collect(Collectors.toList());
        }
        return studentMarkRepository.findByStudentId(studentId).stream()
                .sorted(byCreatedAtDesc(StudentMark::getUpdatedAt))
                .collect(Collectors.toList());
    }

    @PostMapping("/student-marks/upsert")
    public StudentMark upsertStudentMark(@RequestBody StudentMark payload) {
        Optional<StudentMark> existing = studentMarkRepository.findByStudentIdAndSubject(payload.getStudentId(), payload.getSubject());

        StudentMark row = existing.orElseGet(StudentMark::new);
        row.setId(existing.map(StudentMark::getId).orElse(newId("mark")));
        row.setStudentId(payload.getStudentId());
        row.setSubject(payload.getSubject());
        row.setScore(payload.getScore() == null ? 0 : payload.getScore());
        row.setTotal(payload.getTotal() == null ? 100 : payload.getTotal());
        row.setGrade(orElse(payload.getGrade(), ""));
        row.setUpdatedAt(nowIso());

        return studentMarkRepository.save(row);
    }

    @GetMapping("/chat-history")
    public List<ChatMessage> listChatHistory() {
        return chatMessageRepository.findAll().stream()
                .sorted(byCreatedAtDesc(ChatMessage::getCreatedAt))
                .collect(Collectors.toList());
    }

    @PostMapping("/chat-history/send")
    public ChatMessage sendChatMessage(@RequestBody Map<String, String> payload) {
        String message = payload.getOrDefault("message", "").trim();
        if (message.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message is required");
        }

        ChatMessage row = new ChatMessage();
        row.setId(newId("msg"));
        row.setUserMessage(message);
        row.setBotReply(orElse(payload.get("botReply"), generateBotReply(message)));
        row.setTag(orElse(payload.get("tag"), "general"));
        row.setStarred(false);
        row.setCreatedAt(nowIso());
        return chatMessageRepository.save(row);
    }

    @PutMapping("/chat-history/{id}")
    public ChatMessage updateChatMessage(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        ChatMessage existing = chatMessageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Message not found"));

        if (payload.containsKey("userMessage") && payload.get("userMessage") != null) {
            existing.setUserMessage(String.valueOf(payload.get("userMessage")));
        }
        if (payload.containsKey("botReply") && payload.get("botReply") != null) {
            existing.setBotReply(String.valueOf(payload.get("botReply")));
        }
        if (payload.containsKey("tag") && payload.get("tag") != null) {
            existing.setTag(String.valueOf(payload.get("tag")));
        }
        if (payload.containsKey("starred") && payload.get("starred") != null) {
            existing.setStarred(Boolean.parseBoolean(String.valueOf(payload.get("starred"))));
        }

        return chatMessageRepository.save(existing);
    }

    @DeleteMapping("/chat-history/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteChatMessage(@PathVariable String id) {
        chatMessageRepository.deleteById(id);
    }

    @DeleteMapping("/chat-history")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clearChatHistory() {
        chatMessageRepository.deleteAll();
    }

    @GetMapping("/meta")
    public Map<String, Object> getMeta() {
        List<String> locations = attendanceRepository.findAll().stream()
                .map(Attendance::getLocation)
                .filter(s -> !isBlank(s))
                .distinct()
                .collect(Collectors.toList());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("studentCount", studentRepository.count());
        response.put("teacherCount", teacherRepository.count());
        response.put("attendanceCount", attendanceRepository.count());
        response.put("qrCount", qrCodeRepository.count());
        response.put("locations", locations);
        return response;
    }

    @PostMapping("/assistant/student-reply")
    public Map<String, String> getStudentAssistantReply(@RequestBody Map<String, String> payload) {
        String studentId = payload.get("studentId");
        String message = payload.getOrDefault("message", "");

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student not found"));

        String text = message.toLowerCase();
        AttendanceSummary attendance = summarizeAttendance(studentId);
        MarksSummary marks = summarizeMarks(studentId);

        String reply;
        if (text.contains("attendance") || text.contains("present") || text.contains("absent")) {
            reply = student.getName() + ", your attendance summary is: Present " + attendance.present
                    + ", Absent " + attendance.absent
                    + ", Total " + attendance.total
                    + ", Rate " + attendance.rate + ".";
        } else if (text.contains("grade") || text.contains("marks") || text.contains("score")) {
            if (marks.rows.isEmpty()) {
                reply = student.getName() + ", your grades are not uploaded yet.";
            } else {
                String detail = marks.rows.stream()
                        .map(row -> row.getSubject() + ": " + row.getScore() + "/" + row.getTotal() + " (" + row.getGrade() + ")")
                        .collect(Collectors.joining("; "));
                reply = student.getName() + ", your average is " + marks.avg
                        + ". Top subject: " + marks.top + ". Grade details: " + detail + ".";
            }
        } else {
            reply = student.getName() + ", I can share your attendance and grade details. Ask things like \"my attendance\" or \"my grades\".";
        }

        return Map.of("reply", reply);
    }

    @PostMapping("/assistant/teacher-reply")
    public Map<String, String> getTeacherAssistantReply(@RequestBody Map<String, String> payload) {
        String studentId = payload.get("studentId");
        String message = payload.getOrDefault("message", "").toLowerCase();

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student not found"));

        AttendanceSummary attendance = summarizeAttendance(studentId);
        MarksSummary marks = summarizeMarks(studentId);

        String reply;
        if (message.contains("full") || message.contains("profile") || message.contains("details") || message.contains("student")) {
            String markDetails = marks.rows.isEmpty()
                    ? "No marks uploaded"
                    : marks.rows.stream()
                    .map(row -> row.getSubject() + ": " + row.getScore() + "/" + row.getTotal() + " (" + row.getGrade() + ")")
                    .collect(Collectors.joining("; "));
            reply = "Student Profile -> Name: " + student.getName()
                    + ", Roll: " + student.getRollNo()
                    + ", Branch: " + student.getBranch()
                    + ", Year: " + student.getYear()
                    + ", Email: " + student.getEmail()
                    + ". Attendance -> Present " + attendance.present
                    + ", Absent " + attendance.absent
                    + ", Rate " + attendance.rate
                    + ". Grades -> Avg " + marks.avg
                    + ", Top " + marks.top
                    + ", Details: " + markDetails + ".";
        } else if (message.contains("attendance")) {
            reply = student.getName() + " attendance: Present " + attendance.present
                    + ", Absent " + attendance.absent
                    + ", Total " + attendance.total
                    + ", Rate " + attendance.rate + ".";
        } else if (message.contains("grade") || message.contains("marks")) {
            if (marks.rows.isEmpty()) {
                reply = student.getName() + " has no grades uploaded yet.";
            } else {
                String grades = marks.rows.stream()
                        .map(row -> row.getSubject() + " " + row.getGrade())
                        .collect(Collectors.joining(", "));
                reply = student.getName() + " grades: " + grades + ". Average " + marks.avg + ".";
            }
        } else {
            reply = "Ask for \"full student details\", \"attendance\", or \"grades\" to get complete information for " + student.getName() + ".";
        }

        return Map.of("reply", reply);
    }

    @PostMapping("/attendance/scan-from-qr")
    public Attendance markAttendanceFromQrScan(@RequestBody Map<String, Object> payload) {
        String studentId = String.valueOf(payload.getOrDefault("studentId", ""));
        String qrPayload = String.valueOf(payload.getOrDefault("payload", "")).trim();

        if (isBlank(studentId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student ID is required");
        }
        if (isBlank(qrPayload)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid QR payload");
        }

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Student not found"));

        QrCode qrRow = qrCodeRepository.findAll().stream()
                .filter(item -> "attendance".equalsIgnoreCase(item.getCategory()))
                .filter(item -> qrPayload.equals(item.getPayload()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "QR not recognized for attendance"));

        if (!isBlank(qrRow.getExpiresAt())) {
            try {
                if (OffsetDateTime.now().isAfter(OffsetDateTime.parse(qrRow.getExpiresAt()))) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This attendance QR has expired");
                }
            } catch (Exception ignored) {
                // Ignore parsing issues for non-ISO date strings.
            }
        }

        Map<String, Object> geo = new HashMap<>();
        if (payload.get("geo") instanceof Map<?, ?> geoMap) {
            geoMap.forEach((key, value) -> geo.put(String.valueOf(key), value));
        }

        String today = LocalDate.now().toString();
        String[] parts = qrPayload.split("\\|");
        String derivedLocation = parts.length > 1 ? parts[1].replace("-", " ") : qrRow.getLabel();

        Optional<Attendance> existing = attendanceRepository.findAll().stream()
                .filter(item -> studentId.equals(item.getStudentId()))
                .filter(item -> today.equals(item.getDate()))
                .filter(item -> qrRow.getId().equals(item.getQrId()))
                .findFirst();

        Attendance row = existing.orElseGet(Attendance::new);
        row.setId(existing.map(Attendance::getId).orElse(newId("att")));
        row.setStudentId(studentId);
        row.setStudentName(student.getName());
        row.setDate(today);
        row.setLocation(orElse(row.getLocation(), derivedLocation));
        row.setStatus("Present");
        row.setRemarks(existing.isPresent() ? "Re-scanned via Student Portal" : "Marked via QR scan in Student Dashboard");
        row.setQrId(qrRow.getId());
        row.setQrPayload(qrRow.getPayload());
        row.setScannedAt(nowIso());
        row.setLatitude(orElse(stringFrom(geo.get("latitude")), orElse(row.getLatitude(), "")));
        row.setLongitude(orElse(stringFrom(geo.get("longitude")), orElse(row.getLongitude(), "")));
        row.setAccuracy(orElse(stringFrom(geo.get("accuracy")), orElse(row.getAccuracy(), "")));
        row.setGeoCapturedAt(orElse(stringFrom(geo.get("geoCapturedAt")), orElse(row.getGeoCapturedAt(), "")));
        row.setCreatedAt(existing.map(Attendance::getCreatedAt).orElse(nowIso()));

        return attendanceRepository.save(row);
    }

    private AttendanceSummary summarizeAttendance(String studentId) {
        List<Attendance> rows = attendanceRepository.findByStudentId(studentId);
        long present = rows.stream().filter(r -> "Present".equalsIgnoreCase(r.getStatus())).count();
        long absent = rows.stream().filter(r -> "Absent".equalsIgnoreCase(r.getStatus())).count();
        long total = rows.size();
        String rate = total > 0 ? Math.round((present * 100.0) / total) + "%" : "0%";
        return new AttendanceSummary(rows, present, absent, total, rate);
    }

    private MarksSummary summarizeMarks(String studentId) {
        List<StudentMark> rows = studentMarkRepository.findByStudentId(studentId);
        if (rows.isEmpty()) {
            return new MarksSummary(rows, 0, "N/A");
        }

        int sum = rows.stream().mapToInt(row -> row.getScore() == null ? 0 : row.getScore()).sum();
        int avg = Math.round((float) sum / rows.size());
        StudentMark top = rows.stream()
                .max(Comparator.comparingInt(row -> row.getScore() == null ? 0 : row.getScore()))
                .orElse(rows.get(0));

        return new MarksSummary(rows, avg, top.getSubject() + " (" + top.getScore() + ")");
    }

    private String generateBotReply(String message) {
        String text = message.toLowerCase();

        if (text.contains("student")) {
            return "You can add, edit, search, and delete students from the Students page with full CRUD operations.";
        }
        if (text.contains("teacher")) {
            return "Teachers module supports CRUD, department filtering, and quick lookup by employee ID.";
        }
        if (text.contains("attendance") || text.contains("location")) {
            return "Use Attendance to mark status by date and location, then filter records for reporting.";
        }
        if (text.contains("qr")) {
            return "QR page can generate, save, edit, and delete QR payloads for attendance or student references.";
        }
        return "I can help with students, teachers, attendance locations, QR operations, and reporting workflows.";
    }

    private static String newId(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8);
    }

    private static String nowIso() {
        return OffsetDateTime.now().toString();
    }

    private static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private static String orElse(String value, String fallback) {
        return value == null ? fallback : value;
    }

    private static String stringFrom(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static String normalizeRole(String role) {
        if ("teacher".equalsIgnoreCase(role)) {
            return "teacher";
        }
        if ("admin".equalsIgnoreCase(role) || "administrator".equalsIgnoreCase(role)) {
            return "admin";
        }
        return "student";
    }

    private static boolean containsAnyIgnoreCase(String search, String... values) {
        String q = search.toLowerCase();
        for (String value : values) {
            if (value != null && value.toLowerCase().contains(q)) {
                return true;
            }
        }
        return false;
    }

    private static <T> Comparator<T> byCreatedAtDesc(Function<T, String> extractor) {
        return (left, right) -> {
            String l = Optional.ofNullable(extractor.apply(left)).orElse("");
            String r = Optional.ofNullable(extractor.apply(right)).orElse("");
            return r.compareTo(l);
        };
    }

    private record AttendanceSummary(List<Attendance> rows, long present, long absent, long total, String rate) {
    }

    private record MarksSummary(List<StudentMark> rows, int avg, String top) {
    }

    private record DemoUser(String id, String role, String email, String password, String name, String route) {
    }
}
