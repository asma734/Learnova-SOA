package tn.formation.cert.service;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/** Demande au service de progression (REST) si le cours est validé. */
public class ProgressClient {
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final String base = System.getenv().getOrDefault("PROGRESS_URL", "http://localhost:8085/api/progress");

    public void checkCompleted(String studentId, String courseId) throws CertificateFault {
        try {
            var uri = URI.create(base + "/" + enc(studentId) + "/" + enc(courseId));
            var reqBuilder = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(5));
            String secret = System.getenv("LEARNOVA_AUTH_SECRET");
            if (secret != null && !secret.isBlank()) reqBuilder.header("X-Learnova-Internal", secret.trim());
            var res = http.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 404) throw new CertificateFault("NOT_FOUND", "Étudiant ou cours introuvable");
            if (res.statusCode() != 200) throw new CertificateFault("PROGRESS_UNAVAILABLE", "Erreur du service de progression");
            var json = new ObjectMapper().readTree(res.body());
            if (!json.path("completed").asBoolean() || !json.path("quizPassed").asBoolean())
                throw new CertificateFault("NOT_COMPLETED", "Cours non terminé ou quiz non réussi");
        } catch (CertificateFault e) {
            throw e;
        } catch (Exception e) {
            throw new CertificateFault("PROGRESS_UNAVAILABLE", "Service de progression injoignable");
        }
    }
    private static String enc(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }
}
