package tn.formation.cert.service;
import tn.formation.cert.model.Certificate;
import tn.formation.cert.repository.CertificateRepository;

public class CertificateService {
    private final CertificateRepository certificates = new CertificateRepository();
    private final ProgressClient progress = new ProgressClient();

    public Certificate generate(String studentId, String courseId) throws CertificateFault {
        if (studentId == null || studentId.isBlank() || courseId == null || courseId.isBlank())
            throw new CertificateFault("INVALID_INPUT", "studentId et courseId sont obligatoires");
        progress.checkCompleted(studentId, courseId);
        if (certificates.findByStudentAndCourse(studentId, courseId).isPresent())
            throw new CertificateFault("ALREADY_EXISTS", "Certificat déjà généré");
        try {
            return normalize(certificates.insert(studentId, courseId));
        } catch (IllegalStateException error) {
            throw new CertificateFault("ALREADY_EXISTS", "Certificat déjà généré");
        }
    }

    public Certificate get(Long id) throws CertificateFault {
        return id == null ? throwNotFound() : normalize(certificates.findById(id)
                .orElseThrow(() -> new CertificateFault("INVALID_ID", "Certificat introuvable")));
    }

    public Certificate getByCode(String code) throws CertificateFault {
        if (code == null || code.isBlank())
            throw new CertificateFault("INVALID_INPUT", "certificateCode est obligatoire");
        return normalize(certificates.findByCode(code.trim())
                .orElseThrow(() -> new CertificateFault("NOT_FOUND", "Certificat introuvable")));
    }

    public boolean verify(String code) {
        return code != null && !code.isBlank() && certificates.existsByCode(code.trim());
    }

    public Certificate[] list(String studentId) throws CertificateFault {
        if (studentId == null || studentId.isBlank())
            throw new CertificateFault("INVALID_INPUT", "studentId est obligatoire");
        return certificates.findByStudent(studentId).stream().map(CertificateService::normalize).toArray(Certificate[]::new);
    }

    public Certificate revoke(Long id) throws CertificateFault {
        if (id == null) return throwNotFound();
        return normalize(certificates.revoke(id)
                .orElseThrow(() -> new CertificateFault("INVALID_ID", "Certificat introuvable")));
    }

    private static Certificate normalize(Certificate c) {
        if (c.status == null || c.status.isBlank()) c.status = "VALID";
        return c;
    }

    private Certificate throwNotFound() throws CertificateFault {
        throw new CertificateFault("INVALID_ID", "Certificat introuvable");
    }

    public void close() {
        certificates.close();
    }
}
