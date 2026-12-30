CREATE DATABASE IF NOT EXISTS certificate_db CHARACTER SET utf8mb4;
CREATE DATABASE IF NOT EXISTS progress_db CHARACTER SET utf8mb4;

USE certificate_db;

CREATE TABLE IF NOT EXISTS certificates (
    id BIGINT NOT NULL AUTO_INCREMENT,
    studentId VARCHAR(255) NOT NULL,
    courseId VARCHAR(255) NOT NULL,
    code VARCHAR(255) NOT NULL,
    issuedAt VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_certificates_student_course (studentId, courseId),
    UNIQUE KEY uk_certificates_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
