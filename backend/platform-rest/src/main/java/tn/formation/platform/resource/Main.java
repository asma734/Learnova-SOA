package tn.formation.platform.resource;

import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.*;
import jakarta.ws.rs.ext.*;
import java.net.URI;
import java.util.Map;
import org.glassfish.jersey.jdkhttp.JdkHttpServerFactory;
import org.glassfish.jersey.jackson.JacksonFeature;
import org.glassfish.jersey.server.ResourceConfig;
import org.glassfish.hk2.utilities.binding.AbstractBinder;
import tn.formation.platform.service.PlatformService;

public class Main {
    @Provider public static class Errors implements ExceptionMapper<Throwable> {
        public Response toResponse(Throwable e) {
            int status=e instanceof PlatformService.Failure f ? f.status : e instanceof WebApplicationException w ? w.getResponse().getStatus() : 500;
            String message=e instanceof PlatformService.Failure ? e.getMessage() : status==500 ? "Erreur interne" : "Requête invalide";
            return Response.status(status).type(MediaType.APPLICATION_JSON).entity(Map.of("error",message)).build();
        }
    }
    public static void main(String[] args) {
        String domain=System.getenv().getOrDefault("LEARNOVA_DOMAIN","progress");
        int port=Integer.parseInt(System.getenv().getOrDefault("LEARNOVA_PORT","8085"));
        var service=new PlatformService(domain,System.getenv().getOrDefault("LEARNOVA_DATA","./data"));
        var config=new ResourceConfig().register(new RestRouter(service)).register(new AuthFilter(service)).register(Errors.class).register(JacksonFeature.class);
        if(domain.equals("users")) config.register(new AuthResource(service));
        if(domain.equals("progress")) config.register(CertificateResource.class);
        var server=JdkHttpServerFactory.createHttpServer(URI.create("http://127.0.0.1:"+port+"/"),config);
        Runtime.getRuntime().addShutdownHook(new Thread(() -> { server.stop(0); service.close(); }));
        System.out.println(domain+" REST listening on "+port);
    }
}
