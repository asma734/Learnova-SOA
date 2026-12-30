package tn.formation.platform.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

public final class AuthSecurity {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final SecureRandom RNG = new SecureRandom();
    private static final int ITERATIONS = 120_000;
    private static final int KEY_BITS = 256;
    private static volatile String cachedSecret;

    private AuthSecurity() {}

    public record TokenClaims(String jti, String studentId, String name, String email, String role, long exp) {}

    public static String hashPassword(String password) {
        byte[] salt = new byte[16];
        RNG.nextBytes(salt);
        byte[] hash = pbkdf2(password.toCharArray(), salt, ITERATIONS, KEY_BITS);
        return "pbkdf2_sha256$" + ITERATIONS + "$"
                + Base64.getEncoder().encodeToString(salt) + "$"
                + Base64.getEncoder().encodeToString(hash);
    }

    public static boolean verifyPassword(String password, String stored) {
        if (password == null || stored == null || stored.isBlank()) return false;
        String[] parts = stored.split("\\$");
        if (parts.length != 4 || !"pbkdf2_sha256".equals(parts[0])) return false;
        try {
            int iter = Integer.parseInt(parts[1]);
            byte[] salt = Base64.getDecoder().decode(parts[2]);
            byte[] expected = Base64.getDecoder().decode(parts[3]);
            byte[] actual = pbkdf2(password.toCharArray(), salt, iter, expected.length * 8);
            return MessageDigest.isEqual(expected, actual);
        } catch (Exception e) {
            return false;
        }
    }

    private static byte[] pbkdf2(char[] chars, byte[] salt, int iterations, int bits) {
        try {
            var spec = new PBEKeySpec(chars, salt, iterations, bits);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (Exception e) {
            throw new IllegalStateException("Password hashing failed", e);
        }
    }

    public static String internalSecret() {
        if (cachedSecret != null) return cachedSecret;
        synchronized (AuthSecurity.class) {
            if (cachedSecret != null) return cachedSecret;
            String env = System.getenv("LEARNOVA_AUTH_SECRET");
            if (env != null && !env.isBlank()) {
                cachedSecret = env.trim();
                return cachedSecret;
            }
            try {
                Path dir = Path.of(System.getenv().getOrDefault("LEARNOVA_DATA", "./data")).toAbsolutePath();
                Files.createDirectories(dir);
                Path file = dir.resolve(".auth-secret");
                if (Files.exists(file)) {
                    String existing = Files.readString(file, StandardCharsets.UTF_8).trim();
                    if (!existing.isEmpty()) {
                        cachedSecret = existing;
                        return cachedSecret;
                    }
                }
                byte[] random = new byte[32];
                RNG.nextBytes(random);
                String generated = Base64.getUrlEncoder().withoutPadding().encodeToString(random);
                Files.writeString(file, generated, StandardCharsets.UTF_8);
                cachedSecret = generated;
                return cachedSecret;
            } catch (Exception e) {
                throw new IllegalStateException("Unable to initialize auth secret", e);
            }
        }
    }

    public static boolean isInternalRequest(String headerValue) {
        if (headerValue == null || headerValue.isBlank()) return false;
        return MessageDigest.isEqual(
                headerValue.getBytes(StandardCharsets.UTF_8),
                internalSecret().getBytes(StandardCharsets.UTF_8));
    }

    public static String issueToken(String jti, String studentId, String name, String email, String role, long exp) {
        try {
            var b64 = Base64.getUrlEncoder().withoutPadding();
            String header = b64.encodeToString(JSON.writeValueAsBytes(Map.of("alg", "HS256", "typ", "JWT")));
            var payloadMap = new LinkedHashMap<String, Object>();
            payloadMap.put("jti", jti);
            payloadMap.put("sub", studentId);
            payloadMap.put("name", name);
            payloadMap.put("email", email);
            payloadMap.put("role", role);
            payloadMap.put("exp", exp);
            String payload = b64.encodeToString(JSON.writeValueAsBytes(payloadMap));
            String signingInput = header + "." + payload;
            String sig = sign(signingInput);
            return signingInput + "." + sig;
        } catch (Exception e) {
            throw new IllegalStateException("Token signing failed", e);
        }
    }

    public static TokenClaims verifyTokenSignature(String token) {
        if (token == null || token.isBlank()) return null;
        String[] parts = token.split("\\.");
        if (parts.length != 3) return null;
        try {
            String signingInput = parts[0] + "." + parts[1];
            String expectedSig = sign(signingInput);
            if (!MessageDigest.isEqual(expectedSig.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
                return null;
            }
            byte[] decoded = Base64.getUrlDecoder().decode(parts[1]);
            JsonNode payload = JSON.readTree(decoded);
            long exp = payload.path("exp").asLong(0);
            if (exp <= Instant.now().getEpochSecond()) return null;
            String jti = payload.path("jti").asText("");
            String sub = payload.path("sub").asText("");
            if (jti.isEmpty() || sub.isEmpty()) return null;
            return new TokenClaims(
                    jti,
                    sub,
                    payload.path("name").asText(""),
                    payload.path("email").asText(""),
                    payload.path("role").asText("student"),
                    exp);
        } catch (Exception e) {
            return null;
        }
    }

    private static String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(internalSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
}
