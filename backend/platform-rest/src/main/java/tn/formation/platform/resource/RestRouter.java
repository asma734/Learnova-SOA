package tn.formation.platform.resource;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.ws.rs.*;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.*;
import tn.formation.platform.service.PlatformService;

@Path("/api/{domain}") @Produces(MediaType.APPLICATION_JSON) @Consumes(MediaType.APPLICATION_JSON)
public class RestRouter {
    private final PlatformService service;
    public RestRouter(PlatformService service) { this.service=service; }
    private void check(String domain) {
        if(!service.domain().equals(domain)) throw new PlatformService.Failure(404,"Service introuvable");
    }
    private static String authStudent(ContainerRequestContext req) {
        if(Boolean.TRUE.equals(req.getProperty("learnova.internal"))) return null;
        return (String) req.getProperty("learnova.studentId");
    }
    private static void requireSameStudent(ContainerRequestContext req, String targetStudent) {
        String auth = authStudent(req);
        if(auth != null && !auth.equals(targetStudent)) {
            throw new PlatformService.Failure(403,"Access denied to another student's records.");
        }
    }
    private static JsonNode filterByStudent(JsonNode list, String authStudent) {
        if(authStudent == null || !list.isArray()) return list;
        var out = PlatformService.JSON.createArrayNode();
        for(JsonNode item : list) {
            if(authStudent.equals(item.path("studentId").asText(""))) out.add(item);
        }
        return out;
    }

    @GET public JsonNode list(@PathParam("domain") String domain, @Context ContainerRequestContext req) {
        check(domain);
        String auth = authStudent(req);
        if(auth != null && "users".equals(domain)) {
            throw new PlatformService.Failure(403,"Access denied.");
        }
        JsonNode all = service.list();
        if(auth != null && ("enrollments".equals(domain) || "progress".equals(domain))) {
            return filterByStudent(all, auth);
        }
        return all;
    }
    @GET @Path("{id}") public JsonNode get(@PathParam("domain") String domain,@PathParam("id") String id,@Context ContainerRequestContext req) {
        check(domain);
        if("users".equals(domain)) requireSameStudent(req, id);
        JsonNode item = service.get(id);
        if("enrollments".equals(domain) || "progress".equals(domain)) {
            requireSameStudent(req, item.path("studentId").asText(""));
        }
        return item;
    }
    @POST public Response create(@PathParam("domain") String domain,JsonNode body,@Context ContainerRequestContext req) {
        check(domain); if(body==null) throw new PlatformService.Failure(400,"Corps obligatoire");
        if("enrollments".equals(domain) || "progress".equals(domain)) {
            requireSameStudent(req, body.path("studentId").asText(""));
        } else if("users".equals(domain) && authStudent(req) != null) {
            throw new PlatformService.Failure(403,"Use /api/auth/register to create an account.");
        }
        return Response.status(201).entity(service.create(body)).build();
    }
    @PUT @Path("{id}") public JsonNode update(@PathParam("domain") String domain,@PathParam("id") String id,JsonNode body,@Context ContainerRequestContext req) {
        check(domain); if(body==null) throw new PlatformService.Failure(400,"Corps obligatoire");
        if("users".equals(domain)) requireSameStudent(req, id);
        return service.update(id,body);
    }
    @DELETE @Path("{id}") public Response delete(@PathParam("domain") String domain,@PathParam("id") String id,@Context ContainerRequestContext req) {
        check(domain);
        if("users".equals(domain)) requireSameStudent(req, id);
        service.delete(id); return Response.ok(java.util.Map.of("deleted",true)).build();
    }
    @GET @Path("{student}/{course}") public JsonNode progress(@PathParam("domain") String domain,
            @PathParam("student") String student,@PathParam("course") String course,@Context ContainerRequestContext req) {
        checkProgress(domain); requireSameStudent(req, student); return service.progress(student,course);
    }
    @PUT @Path("{student}/{course}/lessons/{number}") public JsonNode lesson(@PathParam("domain") String domain,
            @PathParam("student") String student,@PathParam("course") String course,@PathParam("number") int number,@Context ContainerRequestContext req) {
        checkProgress(domain); requireSameStudent(req, student); return service.lesson(student,course,number);
    }
    @PUT @Path("{student}/{course}/quiz") public JsonNode score(@PathParam("domain") String domain,
            @PathParam("student") String student,@PathParam("course") String course,JsonNode body,@Context ContainerRequestContext req) {
        checkProgress(domain); if(body==null) throw new PlatformService.Failure(400,"Corps obligatoire");
        requireSameStudent(req, student); return service.score(student,course,body);
    }
    @DELETE @Path("{student}/{course}") public Response deleteProgress(@PathParam("domain") String domain,
            @PathParam("student") String student,@PathParam("course") String course,@Context ContainerRequestContext req) {
        checkProgress(domain); requireSameStudent(req, student); service.deleteProgress(student,course); return Response.ok(java.util.Map.of("deleted",true)).build();
    }
    @POST @Path("{course}/attempts") public Response attempt(@PathParam("domain") String domain,
            @PathParam("course") String course,JsonNode body,@Context ContainerRequestContext req) {
        check(domain); if(!domain.equals("quizzes")) throw new PlatformService.Failure(404,"Service introuvable");
        if(body==null) throw new PlatformService.Failure(400,"Corps obligatoire");
        requireSameStudent(req, body.path("studentId").asText(""));
        return Response.status(201).entity(service.attempt(course,body)).build();
    }
    @GET @Path("{course}/attempts/{student}") public JsonNode attemptScores(@PathParam("domain") String domain,
            @PathParam("course") String course,@PathParam("student") String student,@Context ContainerRequestContext req) {
        check(domain); if(!domain.equals("quizzes")) throw new PlatformService.Failure(404,"Service introuvable");
        requireSameStudent(req, student);
        return service.attemptScores(course,student);
    }
    private void checkProgress(String domain) {
        check(domain); if(!domain.equals("progress")) throw new PlatformService.Failure(404,"Service introuvable");
    }
}
