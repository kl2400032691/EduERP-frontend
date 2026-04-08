package com.eduerp.backend.repository;

import com.eduerp.backend.model.StudentMark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentMarkRepository extends JpaRepository<StudentMark, String> {
    List<StudentMark> findByStudentId(String studentId);
    Optional<StudentMark> findByStudentIdAndSubject(String studentId, String subject);
}
