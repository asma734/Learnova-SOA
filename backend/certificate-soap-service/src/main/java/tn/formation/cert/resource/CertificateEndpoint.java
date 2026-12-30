package tn.formation.cert.resource;
import jakarta.jws.*;
import tn.formation.cert.model.Certificate;
import tn.formation.cert.service.*;

/** Couche d'exposition SOAP : aucune logique métier ici. */
@WebService(serviceName = "CertificateService", targetNamespace = "http://cert.formation.tn/")
public class CertificateEndpoint {
    private final CertificateService service = new CertificateService();

    @WebMethod public Certificate generateCertificate(@WebParam(name = "studentId") String studentId,
            @WebParam(name = "courseId") String courseId) throws CertificateFault {
        return service.generate(studentId, courseId);
    }
    @WebMethod public Certificate getCertificate(@WebParam(name = "certificateId") Long id) throws CertificateFault {
        return service.get(id);
    }
    @WebMethod public boolean verifyCertificate(@WebParam(name = "certificateCode") String code) {
        return service.verify(code);
    }

    @WebMethod public Certificate[] listCertificates(@WebParam(name = "studentId") String studentId) throws CertificateFault {
        return service.list(studentId);
    }


    /** Internal adapter entry point; deliberately excluded from the SOAP contract. */
    @WebMethod(exclude = true)
    public Certificate findByCodeInternal(String code) throws CertificateFault {
        return service.getByCode(code);
    }

    @WebMethod(exclude = true)
    public void close() {
        service.close();
    }
}
