package com.eduerp.backend.repository;

import com.eduerp.backend.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AttendanceRepository extends JpaRepository<Attendance, String> {
    List<Attendance> findByStudentId(String studentId);
    void deleteByStudentId(String studentId);
}
