package tn.formation.platform.resource;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import tn.formation.platform.model.Models.User;
import tn.formation.platform.service.AuthSecurity;
import tn.formation.platform.service.PlatformService;
import tn.formation.platform.service.PlatformService.Failure;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

@Path("/api/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthResource {
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private final PlatformService service;

    public AuthResource(PlatformService service) {
        this.service = service;
    }

    private static Map<String, Object> publicUser(User u) {
        var map = new LinkedHashMap<String, Object>();
        map.put("id", u.id);
        map.put("name", u.name);
        map.put("email", u.email);
        map.put("role", u.role == null || u.role.isBlank() ? "student" : u.role);
        return map;
    }

    private static String extractBearer(String header) {
        if (header == null || !header.startsWith("Bearer ")) return null;
        String token = header.substring(7).trim();
        return token.isEmpty() ? null : token;
    }

    @POST
    @Path("register")
    public Response register(JsonNode body) {
        if (body == null) throw new Failure(400, "Request body is required.");
        String name = body.path("name").asText("").trim();
        String email = body.path("email").asText("").trim();
        String password = body.path("password").asText("");

        if (name.length() < 2) throw new Failure(400, "Full name must be at least 2 characters.");
        if (!EMAIL_PATTERN.matcher(email).matches()) throw new Failure(400, "Please enter a valid email address.");
        if (password.length() < 8 || !password.matches(".*[A-Za-z].*") || !password.matches(".*\\d.*")) {
            throw new Failure(400, "Password must be at least 8 characters and include a letter and a number.");
        }

        String hash = AuthSecurity.hashPassword(password);
        User created = service.registerUser(name, email, hash);
        return Response.status(201).entity(publicUser(created)).build();
    }

    @POST
    @Path("login")
    public Response login(JsonNode body) {
        if (body == null) throw new Failure(400, "Request body is required.");
        String email = body.path("email").asText("").trim();
        String password = body.path("password").asText("");
        if (email.isEmpty() || password.isEmpty()) {
            throw new Failure(400, "Email and password are required.");
        }

        User user = service.authenticateUser(email, password);
        String jti = UUID.randomUUID().toString();
        long expiresAt = Instant.now().getEpochSecond() + 86_400; // 24 hours
        service.saveSession(jti, user.id, expiresAt);

        String role = user.role == null || user.role.isBlank() ? "student" : user.role;
        String token = AuthSecurity.issueToken(jti, user.id, user.name, user.email, role, expiresAt);
        return Response.ok(Map.of("token", token, "user", publicUser(user))).build();
    }

    @POST
    @Path("logout")
    public Response logout(@HeaderParam("Authorization") String authHeader) {
        String token = extractBearer(authHeader);
        if (token != null) {
            var claims = AuthSecurity.verifyTokenSignature(token);
            if (claims != null) {
                service.revokeSession(claims.jti());
            }
        }
        return Response.ok(Map.of("loggedOut", true)).build();
    }

    @GET
    @Path("me")
    public Response me(@HeaderParam("Authorization") String authHeader) {
        String token = extractBearer(authHeader);
        var claims = AuthSecurity.verifyTokenSignature(token);
        if (claims == null || !service.isSessionActive(claims.jti())) {
            throw new Failure(401, "Authentication required.");
        }
        JsonNode user = service.get(claims.studentId());
        return Response.ok(user).build();
    }

    @GET
    @Path("session/{jti}")
    public Response checkSession(@PathParam("jti") String jti, @HeaderParam("X-Learnova-Internal") String internal) {
        if (!AuthSecurity.isInternalRequest(internal)) {
            throw new Failure(403, "Forbidden");
        }
        return Response.ok(Map.of("active", service.isSessionActive(jti))).build();
    }
}
