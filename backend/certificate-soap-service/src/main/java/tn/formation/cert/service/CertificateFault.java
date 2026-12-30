package tn.formation.cert.service;
import jakarta.xml.ws.WebFault;

@WebFault(name = "CertificateFault")
public class CertificateFault extends Exception {
    private final String faultInfo;
    public CertificateFault(String code, String message) { super(message); this.faultInfo = code; }
    public String getFaultInfo() { return faultInfo; }
}
