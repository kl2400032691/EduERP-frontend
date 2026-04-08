package com.eduerp.backend.repository;

import com.eduerp.backend.model.QrCode;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QrCodeRepository extends JpaRepository<QrCode, String> {
}
