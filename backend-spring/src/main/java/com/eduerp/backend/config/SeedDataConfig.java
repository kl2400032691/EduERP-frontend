package com.eduerp.backend.config;

import com.eduerp.backend.model.Attendance;
import com.eduerp.backend.model.QrCode;
import com.eduerp.backend.model.Student;
import com.eduerp.backend.model.StudentMark;
import com.eduerp.backend.model.Teacher;
import com.eduerp.backend.repository.AttendanceRepository;
import com.eduerp.backend.repository.QrCodeRepository;
import com.eduerp.backend.repository.StudentMarkRepository;
import com.eduerp.backend.repository.StudentRepository;
import com.eduerp.backend.repository.TeacherRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDate;
import java.time.OffsetDateTime;

@Configuration
public class SeedDataConfig {

    @Bean
    CommandLineRunner seedData(
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            AttendanceRepository attendanceRepository,
            QrCodeRepository qrCodeRepository,
            StudentMarkRepository studentMarkRepository
    ) {
        return args -> {
            if (studentRepository.count() == 0) {
                String now = OffsetDateTime.now().toString();

                Student s1 = new Student();
                s1.setId("stu-1001");
                s1.setName("Aarav Sharma");
                s1.setRollNo("CSE-23-014");
                s1.setBranch("CSE");
                s1.setYear("2");
                s1.setEmail("aarav.sharma@college.edu");
                s1.setCreatedAt(now);

                Student s2 = new Student();
                s2.setId("stu-1002");
                s2.setName("Priya Nair");
                s2.setRollNo("CSE-23-022");
                s2.setBranch("CSE");
                s2.setYear("2");
                s2.setEmail("priya.nair@college.edu");
                s2.setCreatedAt(now);

                studentRepository.save(s1);
                studentRepository.save(s2);

                Teacher t1 = new Teacher();
                t1.setId("tch-2001");
                t1.setName("Meera Iyer");
                t1.setEmployeeId("EMP-402");
                t1.setDepartment("Computer Science");
                t1.setSubject("Data Structures");
                t1.setEmail("meera.iyer@college.edu");
                t1.setPhone("9876543210");
                t1.setCreatedAt(now);
                teacherRepository.save(t1);

                Attendance a1 = new Attendance();
                a1.setId("att-3001");
                a1.setStudentId("stu-1001");
                a1.setStudentName("Aarav Sharma");
                a1.setDate(LocalDate.now().toString());
                a1.setLocation("Main Campus - Block A");
                a1.setStatus("Present");
                a1.setRemarks("On time");
                a1.setCreatedAt(now);
                attendanceRepository.save(a1);

                QrCode qr1 = new QrCode();
                qr1.setId("qr-4001");
                qr1.setLabel("Morning Attendance");
                qr1.setCategory("attendance");
                qr1.setPayload("ATTENDANCE|BLOCK-A|09:00");
                qr1.setExpiresAt("");
                qr1.setCreatedAt(now);
                qrCodeRepository.save(qr1);

                StudentMark m1 = new StudentMark();
                m1.setId("mark-6001");
                m1.setStudentId("stu-1001");
                m1.setSubject("Data Structures");
                m1.setScore(86);
                m1.setTotal(100);
                m1.setGrade("A");
                m1.setUpdatedAt(now);
                studentMarkRepository.save(m1);
            }
        };
    }
}
