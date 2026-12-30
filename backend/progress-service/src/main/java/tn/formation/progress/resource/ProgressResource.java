package tn.formation.progress.resource;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import java.util.Set;
import tn.formation.progress.model.CourseProgress;
import tn.formation.progress.service.*;

@Path("progress")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ProgressResource {
    private static final ProgressService SERVICE = new ProgressService();

    public record Create(String studentId, String courseId, Integer totalLessons) {}
    public record Quiz(Integer score) {}
    public record View(String studentId, String courseId, int percentage, Integer quizScore,
                       boolean completed, boolean quizPassed, Set<Integer> completedLessons) {}

    private static View view(CourseProgress p) {
        int done = p.completedLessons.size();
        return new View(p.studentId, p.courseId, Rules.percent(done, p.totalLessons), p.quizScore,
                Rules.completed(done, p.totalLessons), Rules.passed(p.quizScore),
                Set.copyOf(p.completedLessons));
    }
    @OPTIONS @Path("{path:.*}") public Response options() { return Response.ok().build(); }
    @POST public Response create(Create b) {
        if (b == null) throw new BadRequestException("Corps JSON obligatoire");
        return Response.status(201).entity(view(SERVICE.create(b.studentId(), b.courseId(), b.totalLessons()))).build();
    }
    @GET @Path("{s}/{c}") public View get(@PathParam("s") String s, @PathParam("c") String c) {
        return view(SERVICE.get(s, c));
    }
    @PUT @Path("{s}/{c}/lessons/{n}") public View lesson(@PathParam("s") String s, @PathParam("c") String c, @PathParam("n") int n) {
        return view(SERVICE.completeLesson(s, c, n));
    }
    @PUT @Path("{s}/{c}/quiz") public View quiz(@PathParam("s") String s, @PathParam("c") String c, Quiz b) {
        return view(SERVICE.quiz(s, c, b == null ? null : b.score()));
    }
    @DELETE @Path("{s}/{c}") public Response delete(@PathParam("s") String s, @PathParam("c") String c) {
        SERVICE.delete(s, c);
        return Response.ok(java.util.Map.of("deleted", true)).build();
    }
}
