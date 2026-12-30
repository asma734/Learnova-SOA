package tn.formation.cert.resource;
import jakarta.xml.ws.Endpoint;
import java.io.IOException;

public class Publisher {
    public static void main(String[] args) {
        var endpoint = new CertificateEndpoint();
        var address = System.getenv().getOrDefault("CERT_ENDPOINT_URL", "http://localhost:8086/certificates");
        var published = Endpoint.publish(address, endpoint);
        InternalCertificateServer internal;
        try {
            internal = new InternalCertificateServer(endpoint,
                    Integer.parseInt(System.getenv().getOrDefault("CERT_INTERNAL_PORT", "8087")));
        } catch (IOException | RuntimeException error) {
            published.stop();
            endpoint.close();
            throw new IllegalStateException("Impossible de démarrer l'API interne des certificats", error);
        }
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            internal.close();
            published.stop();
            endpoint.close();
        }));
        System.out.println("WSDL : " + address + "?wsdl ; API interne : http://127.0.0.1:"
                + internal.port() + "/internal/certificates/{code}");
    }
}
