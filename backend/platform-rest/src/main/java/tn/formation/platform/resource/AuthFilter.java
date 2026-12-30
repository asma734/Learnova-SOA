package tn.formation.platform.resource;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import tn.formation.platform.service.AuthSecurity;
import tn.formation.platform.service.PlatformService;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

@Provider
@Priority(Priorities.AUTHENTICATION)
public class AuthFilter implements ContainerRequestFilter {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final PlatformService service;

    public AuthFilter(PlatformService service) {
        this.service = service;
    }

    private static Response unauthorized(String message) {
        return Response.status(Response.Status.UNAUTHORIZED)
                .type(MediaType.APPLICATION_JSON)
                .entity(Map.of("error", message))
                .build();
    }

    private boolean isSessionActive(String jti) {
        if ("users".equals(service.domain())) {
            return service.isSessionActive(jti);
        }
        String usersApi = System.getenv().getOrDefault("LEARNOVA_USERS_URL", "http://127.0.0.1:8091/api/users");
        String authBase = usersApi.replaceAll("/api/users/?$", "/api/auth");
        try {
            String url = authBase + "/session/" + URLEncoder.encode(jti, StandardCharsets.UTF_8);
            var req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(3))
                    .header("X-Learnova-Internal", AuthSecurity.internalSecret())
                    .GET()
                    .build();
            var res = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) return false;
            return JSON.readTree(res.body()).path("active").asBoolean(false);
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public void filter(ContainerRequestContext ctx) {
        if ("OPTIONS".equalsIgnoreCase(ctx.getMethod())) return;

        String path = ctx.getUriInfo().getPath();
        while (path.startsWith("/")) path = path.substring(1);

        // Public endpoints: auth endpoints & public certificate verification
        if (path.startsWith("api/auth/") || path.startsWith("api/certificates/verify/")) {
            return;
        }

        // Internal service-to-service SOA calls
        String internal = ctx.getHeaderString("X-Learnova-Internal");
        if (AuthSecurity.isInternalRequest(internal)) {
            ctx.setProperty("learnova.internal", Boolean.TRUE);
            return;
        }

        // Student Bearer token authentication
        String auth = ctx.getHeaderString("Authorization");
        if (auth == null || !auth.startsWith("Bearer ")) {
            ctx.abortWith(unauthorized("Authentication required."));
            return;
        }
        String token = auth.substring(7).trim();
        var claims = AuthSecurity.verifyTokenSignature(token);
        if (claims == null || !isSessionActive(claims.jti())) {
            ctx.abortWith(unauthorized("Session expired or invalid. Please sign in again."));
            return;
        }

        ctx.setProperty("learnova.studentId", claims.studentId());
        ctx.setProperty("learnova.role", claims.role());
    }
}
