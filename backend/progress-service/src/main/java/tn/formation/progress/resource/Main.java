package tn.formation.progress.resource;
import com.fasterxml.jackson.core.JsonProcessingException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.*;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.container.ContainerRequestContext;
import java.net.URI;
import java.util.Map;
import org.glassfish.jersey.jackson.JacksonFeature;
import org.glassfish.jersey.jdkhttp.JdkHttpServerFactory;
import org.glassfish.jersey.server.ResourceConfig;

public class Main {
    public static class CorsFilter implements ContainerResponseFilter {
        @Override public void filter(ContainerRequestContext request, ContainerResponseContext response) {
            response.getHeaders().putSingle("Access-Control-Allow-Origin", "http://localhost:8081");
            response.getHeaders().putSingle("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
            response.getHeaders().putSingle("Access-Control-Allow-Headers", "Content-Type");
        }
    }
    public static class Errors implements ExceptionMapper<Throwable> {
        public Response toResponse(Throwable e) {
            int status = e instanceof WebApplicationException w ? w.getResponse().getStatus()
                    : e instanceof JsonProcessingException ? 400 : 500;
            String message = status == 500 ? "Erreur interne" : status == 400 && e instanceof JsonProcessingException
                    ? "JSON invalide" : e.getMessage();
            return Response.status(status).type(MediaType.APPLICATION_JSON).entity(Map.of("error", message)).build();
        }
    }
    public static void main(String[] args) {
        var config = new ResourceConfig(ProgressResource.class, Errors.class, CorsFilter.class)
                .register(JacksonFeature.withoutExceptionMappers());
        JdkHttpServerFactory.createHttpServer(URI.create("http://localhost:8085/api/"), config);
        System.out.println("http://localhost:8085/api/progress");
    }
}
