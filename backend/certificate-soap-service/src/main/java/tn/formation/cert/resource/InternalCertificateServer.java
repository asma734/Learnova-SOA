package tn.formation.cert.resource;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import tn.formation.cert.model.Certificate;
import tn.formation.cert.service.CertificateFault;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.concurrent.Executors;

/** Loopback-only REST adapter for trusted platform services. */
final class InternalCertificateServer implements AutoCloseable {
    private static final ObjectMapper JSON = new ObjectMapper();
    private final CertificateEndpoint endpoint;
    private final String secret;
    private final HttpServer server;

    InternalCertificateServer(CertificateEndpoint endpoint, int port) throws IOException {
        this.endpoint = endpoint;
        this.secret = configuredSecret();
        this.server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), port), 0);
        this.server.createContext("/internal/certificates/", this::lookup);
        this.server.setExecutor(Executors.newFixedThreadPool(2, task -> {
            Thread thread = new Thread(task, "certificate-internal-rest");
            thread.setDaemon(true);
            return thread;
        }));
        this.server.start();
    }

    private static String configuredSecret() {
        String secret = System.getenv("CERT_INTERNAL_SECRET");
        if (secret == null || secret.isBlank()) secret = System.getenv("LEARNOVA_AUTH_SECRET");
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("CERT_INTERNAL_SECRET (ou LEARNOVA_AUTH_SECRET) doit être configuré");
        }
        return secret.trim();
    }

    int port() { return server.getAddress().getPort(); }

    private void lookup(HttpExchange exchange) throws IOException {
        if (!"GET".equals(exchange.getRequestMethod())) {
            send(exchange, 405, Map.of("error", "method_not_allowed"));
            return;
        }
        String supplied = exchange.getRequestHeaders().getFirst("X-Learnova-Internal");
        if (!constantTimeEquals(secret, supplied)) {
            send(exchange, 401, Map.of("error", "unauthorized"));
            return;
        }
        String prefix = "/internal/certificates/";
        String path = exchange.getRequestURI().getRawPath();
        if (path == null || !path.startsWith(prefix) || path.length() == prefix.length()) {
            send(exchange, 404, Map.of("error", "not_found"));
            return;
        }
        String code = URLDecoder.decode(path.substring(prefix.length()), StandardCharsets.UTF_8);
        try {
            Certificate certificate = endpoint.findByCodeInternal(code);
            send(exchange, 200, certificate);
        } catch (CertificateFault fault) {
            int status = "NOT_FOUND".equals(fault.getFaultInfo()) ? 404 : 400;
            send(exchange, status, Map.of("error", fault.getFaultInfo()));
        } catch (RuntimeException error) {
            send(exchange, 500, Map.of("error", "internal_error"));
        }
    }

    private static boolean constantTimeEquals(String expected, String actual) {
        if (actual == null) return false;
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), actual.getBytes(StandardCharsets.UTF_8));
    }

    private static void send(HttpExchange exchange, int status, Object body) throws IOException {
        byte[] bytes = JSON.writeValueAsBytes(body);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, bytes.length);
        try (var output = exchange.getResponseBody()) {
            output.write(bytes);
        }
    }

    @Override public void close() { server.stop(0); }
}
