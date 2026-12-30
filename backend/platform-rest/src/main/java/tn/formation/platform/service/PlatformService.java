package tn.formation.platform.service;

import com.fasterxml.jackson.databind.*;
import jakarta.persistence.*;
import tn.formation.platform.model.Models.*;
import java.net.URI;
import java.net.http.*;
import java.nio.file.*;
import java.util.*;
import java.util.function.Function;

public final class PlatformService implements AutoCloseable {
    public static final ObjectMapper JSON = new ObjectMapper();
    private final String domain;
    private final EntityManagerFactory factory;
    private static final Map<String,Class<?>> TYPES = Map.of("users",User.class,"courses",Course.class,
            "enrollments",Enrollment.class,"quizzes",Quiz.class,"progress",Progress.class);

    public PlatformService(String domain, String dataDirectory) {
        if (!TYPES.containsKey(domain)) throw new IllegalArgumentException("Unknown service");
        this.domain = domain;
        String url = System.getenv("LEARNOVA_JDBC_URL");
        if (url == null) {
            Path dir = Path.of(dataDirectory).toAbsolutePath();
            try { Files.createDirectories(dir); } catch (Exception e) { throw new IllegalStateException(e); }
            url = "jdbc:h2:file:" + dir.resolve(domain).toString().replace('\\','/');
        }
        factory = Persistence.createEntityManagerFactory(domain, Map.of(
                "jakarta.persistence.jdbc.url",url,"jakarta.persistence.jdbc.driver",System.getenv().getOrDefault("LEARNOVA_JDBC_DRIVER","org.h2.Driver"),
                "hibernate.hbm2ddl.auto","update"));
    }
    public String domain() { return domain; }
    public static class Failure extends RuntimeException {
        public final int status;
        public Failure(int status, String message) { super(message); this.status=status; }
    }
    private static Failure bad(String message) { return new Failure(400,message); }
    private static Failure missing() { return new Failure(404,"Ressource introuvable"); }
    private <T> T tx(Function<EntityManager,T> work) {
        try (var em=factory.createEntityManager()) {
            var t=em.getTransaction();
            try { t.begin(); T result=work.apply(em); t.commit(); return result; }
            finally { if(t.isActive()) t.rollback(); }
        }
    }
    private static JsonNode json(Object value) { return JSON.valueToTree(value); }
    private static String text(JsonNode n,String key) {
        String v=n.path(key).asText("").trim(); if(v.isEmpty()) throw bad(key+" obligatoire"); return v;
    }
    private static <T> T find(EntityManager em,Class<T> type,String id) {
        T value=em.find(type,id); if(value==null) throw missing(); return value;
    }
    public JsonNode list() {
        return tx(em -> json(em.createQuery("from "+switch(domain) {
            case "users" -> "UserProfile"; case "courses" -> "Course"; case "enrollments" -> "Enrollment";
            case "quizzes" -> "Quiz"; default -> "Progress";
        }).getResultList().stream().map(this::view).toList()));
    }
    private Object view(Object o) {
        if(o instanceof Quiz q) {
            try { return Map.of("id",q.id,"questions",JSON.readTree(q.questionsJson)); }
            catch(Exception e) { throw new IllegalStateException(e); }
        }
        if(o instanceof Progress p) {
            var done=new ArrayList<>(p.completedLessons); Collections.sort(done);
            return new LinkedHashMap<String,Object>() {{ put("studentId",p.studentId); put("courseId",p.courseId);
                put("percentage",p.totalLessons==0?0:done.size()*100/p.totalLessons); put("quizScore",p.quizScore);
                put("completed",done.size()==p.totalLessons); put("quizPassed",p.quizScore!=null&&p.quizScore>=70);
                put("completedLessons",done); }};
        }
        return o;
    }
    public JsonNode get(String id) { return tx(em -> json(view(find(em,TYPES.get(domain),id)))); }
    public JsonNode create(JsonNode n) {
        if(domain.equals("enrollments") || domain.equals("progress")) {
            String student=text(n,"studentId"), course=text(n,"courseId");
            reference("USERS",8091,student); reference("COURSES",8092,course);
            if(domain.equals("progress")) {
                JsonNode enrollments=remote("ENROLLMENTS",8093,""); boolean found=false;
                for(JsonNode e:enrollments) if(student.equals(e.path("studentId").asText()) && course.equals(e.path("courseId").asText())) found=true;
                if(!found) throw bad("Inscription obligatoire");
            }
        }
        return tx(em -> {
            Object value;
            String id=n.path("id").asText(""); if(id.isBlank()) id=UUID.randomUUID().toString();
            if(em.find(TYPES.get(domain),id)!=null) throw bad("Identifiant existant");
            switch(domain) {
                case "users" -> { var u=new User(); u.id=id; u.name=text(n,"name"); u.email=text(n,"email");
                    if(!em.createQuery("from UserProfile u where u.email=:email",User.class).setParameter("email",u.email).getResultList().isEmpty()) throw bad("Email déjà utilisé");
                    u.role=n.path("role").asText("student"); value=u; }
                case "courses" -> { Course c=course(n); c.id=id; value=c; }
                case "enrollments" -> { var e=new Enrollment(); e.id=id; e.studentId=text(n,"studentId"); e.courseId=text(n,"courseId");
                    if(!em.createQuery("from Enrollment e where e.studentId=:s and e.courseId=:c",Enrollment.class)
                            .setParameter("s",e.studentId).setParameter("c",e.courseId).getResultList().isEmpty()) throw bad("Inscription existante"); value=e; }
                case "quizzes" -> { reference("COURSES",8092,id); var q=new Quiz(); q.id=id; validateQuestions(n.path("questions"));
                    q.questionsJson=n.path("questions").toString(); value=q; }
                default -> { var p=new Progress(); p.id=id; p.studentId=text(n,"studentId"); p.courseId=text(n,"courseId");
                    p.totalLessons=validatedTotal(p.courseId,n);
                    if(!em.createQuery("from Progress p where p.studentId=:s and p.courseId=:c",Progress.class)
                            .setParameter("s",p.studentId).setParameter("c",p.courseId).getResultList().isEmpty()) throw bad("Progression existante"); value=p; }
            }
            em.persist(value); em.flush(); return json(view(value));
        });
    }
    private JsonNode remote(String name,int port,String suffix) {
        String base=System.getenv().getOrDefault("LEARNOVA_"+name+"_URL","http://127.0.0.1:"+port+"/api/"+name.toLowerCase(Locale.ROOT));
        try {
            var request=HttpRequest.newBuilder(URI.create(base+suffix)).timeout(java.time.Duration.ofSeconds(5))
                    .header("X-Learnova-Internal", AuthSecurity.internalSecret()).GET().build();
            var response=HttpClient.newHttpClient().send(request,HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()==404) throw missing();
            if(response.statusCode()!=200) throw new IllegalStateException();
            return JSON.readTree(response.body());
        } catch(Failure e) { throw e; } catch(Exception e) { throw new Failure(500,"Service associé indisponible"); }
    }
    private void reference(String name,int port,String id) {
        remote(name,port,"/"+java.net.URLEncoder.encode(id,java.nio.charset.StandardCharsets.UTF_8).replace("+","%20"));
    }
    private static String segment(String value) {
        return java.net.URLEncoder.encode(value,java.nio.charset.StandardCharsets.UTF_8).replace("+","%20");
    }
    private int courseLessonCount(String course) {
        JsonNode lessons=remote("COURSES",8092,"/"+segment(course)).path("lessons");
        if(!lessons.isArray()||lessons.isEmpty()) throw bad("Cours sans leçons");
        return lessons.size();
    }
    private int validatedTotal(String course,JsonNode n) {
        return ProgressRules.total(courseLessonCount(course),n.path("totalLessons"));
    }
    private static void validateQuestions(JsonNode questions) {
        if(!questions.isArray()||questions.isEmpty()) throw bad("questions obligatoire");
        Set<String> ids=new HashSet<>();
        for(JsonNode q:questions) {
            String id=text(q,"id"); text(q,"prompt");
            JsonNode options=q.path("options"), correct=q.path("correct");
            if(!ids.add(id)||!options.isArray()||options.size()<2||!correct.isIntegralNumber()
                    ||!correct.canConvertToInt()||correct.intValue()<0||correct.intValue()>=options.size())
                throw bad("Question invalide");
            for(JsonNode option:options) if(!option.isTextual()||option.asText().isBlank()) throw bad("Option invalide");
        }
    }
    private static Course course(JsonNode n) {
        try {
            Course c=JSON.treeToValue(n,Course.class); c.title=text(n,"title");
            if(c.lessons==null||c.lessons.isEmpty()) throw bad("Leçons obligatoires");
            Set<String> ids=new HashSet<>();
            for(Lesson lesson:c.lessons) {
                if(lesson==null||lesson.id==null||lesson.id.isBlank()||!ids.add(lesson.id)
                        ||lesson.title==null||lesson.title.isBlank()) throw bad("Leçon invalide");
            }
            return c;
        } catch(Failure e) { throw e; } catch(Exception e) { throw bad("Cours invalide"); }
    }
    public JsonNode update(String id,JsonNode n) {
        return tx(em -> {
            Object o=find(em,TYPES.get(domain),id);
            if(o instanceof User u) { u.name=text(n,"name"); u.email=text(n,"email"); u.role=n.path("role").asText("student"); }
            else if(o instanceof Course c) { Course v=course(n); c.title=v.title; c.instructor=v.instructor; c.category=v.category;
                if(!c.lessons.stream().map(l->l.id).toList().equals(v.lessons.stream().map(l->l.id).toList())) {
                    JsonNode rows=remote("PROGRESS",8085,"");
                    for(JsonNode row:rows) if(id.equals(row.path("courseId").asText()))
                        throw bad("Ordre des leçons lié à une progression");
                }
                c.level=v.level; c.image=v.image; c.color=v.color; c.hours=v.hours; c.rating=v.rating; c.description=v.description;
                c.lessons.clear(); c.lessons.addAll(v.lessons); }
            else if(o instanceof Enrollment e) {
                String student=text(n,"studentId"), course=text(n,"courseId");
                reference("USERS",8091,student); reference("COURSES",8092,course);
                if(!student.equals(e.studentId)||!course.equals(e.courseId)) {
                    boolean linked=true;
                    try { remote("PROGRESS",8085,"/"+segment(e.studentId)+"/"+segment(e.courseId)); }
                    catch(Failure failure) { if(failure.status!=404) throw failure; linked=false; }
                    if(linked) throw bad("Inscription liée à une progression");
                    for(Enrollment other:em.createQuery("from Enrollment e where e.studentId=:s and e.courseId=:c",Enrollment.class)
                            .setParameter("s",student).setParameter("c",course).getResultList())
                        if(!other.id.equals(id)) throw bad("Inscription existante");
                }
                e.studentId=student; e.courseId=course;
            }
            else if(o instanceof Quiz q) { validateQuestions(n.path("questions")); q.questionsJson=n.path("questions").toString(); }
            else if(o instanceof Progress p) { int total=validatedTotal(p.courseId,n);
                if(p.completedLessons.stream().anyMatch(i->i<1||i>total)) throw bad("totalLessons invalide"); p.totalLessons=total; }
            em.flush(); return json(view(o));
        });
    }
    public void delete(String id) { tx(em -> { em.remove(find(em,TYPES.get(domain),id)); return null; }); }
    private Progress progress(EntityManager em,String student,String course) {
        var rows=em.createQuery("from Progress p where p.studentId=:s and p.courseId=:c",Progress.class)
                .setParameter("s",student).setParameter("c",course).getResultList();
        if(rows.isEmpty()) throw missing(); return rows.get(0);
    }
    public JsonNode progress(String student,String course) {
        int actual=courseLessonCount(course);
        return tx(em -> {
            Progress p=progress(em,student,course);
            if(p.totalLessons!=actual || p.completedLessons.stream().anyMatch(i->i<1||i>actual)
                    || new HashSet<>(p.completedLessons).size()!=p.completedLessons.size())
                throw bad("Progression incompatible avec le cours");
            if(p.quizScore!=null && !recordedScore(student,course,p.quizScore))
                throw bad("Score sans tentative correspondante");
            return json(view(p));
        });
    }
    public JsonNode lesson(String student,String course,int number) {
        int actual=courseLessonCount(course);
        return tx(em -> { Progress p=progress(em,student,course); ProgressRules.lesson(number,p.totalLessons,actual);
            if(!p.completedLessons.contains(number)) p.completedLessons.add(number); return json(view(p)); });
    }
    public JsonNode score(String student,String course,JsonNode n) {
        int score=ProgressRules.score(n.path("score"));
        if(!recordedScore(student,course,score)) throw bad("Score sans tentative correspondante");
        int actual=courseLessonCount(course);
        return tx(em -> { Progress p=progress(em,student,course);
            if(p.totalLessons!=actual) throw bad("Progression incompatible avec le cours");
            p.quizScore=p.quizScore==null?score:Math.max(p.quizScore,score); return json(view(p)); });
    }
    private boolean recordedScore(String student,String course,int score) {
        JsonNode scores=remote("QUIZZES",8094,"/"+segment(course)+"/attempts/"+segment(student));
        for(JsonNode value:scores) if(value.isInt()&&value.intValue()==score) return true;
        return false;
    }
    public JsonNode attemptScores(String course,String student) {
        return tx(em -> json(em.createQuery("select a.score from Attempt a where a.courseId=:c and a.studentId=:s",Integer.class)
                .setParameter("c",course).setParameter("s",student).getResultList()));
    }
    public void deleteProgress(String student,String course) { tx(em -> { em.remove(progress(em,student,course)); return null; }); }
    public JsonNode attempt(String course,JsonNode n) {
        String student=text(n,"studentId"); JsonNode answers=n.path("answers");
        remote("PROGRESS",8085,"/"+segment(student)+"/"+segment(course));
        JsonNode result=tx(em -> {
            Quiz q=find(em,Quiz.class,course); JsonNode questions;
            try { questions=JSON.readTree(q.questionsJson); } catch(Exception e) { throw new IllegalStateException(e); }
            if(!questions.isArray()||questions.isEmpty()||!answers.isObject()) throw bad("Réponses invalides");
            int correct=0;
            for(JsonNode question:questions) {
                JsonNode answer=answers.get(question.path("id").asText());
                if(answer==null||!answer.isInt()||answer.asInt()<0||answer.asInt()>=question.path("options").size()) throw bad("Réponse manquante ou invalide");
                if(answer.asInt()==question.path("correct").asInt()) correct++;
            }
            var a=new Attempt(); a.id=UUID.randomUUID().toString(); a.studentId=student; a.courseId=course;
            a.score=(int)Math.round(correct*100.0/questions.size()); em.persist(a);
            return json(Map.of("id",a.id,"score",a.score,"correct",correct,"total",questions.size(),"passed",a.score>=70));
        });
        // The attempt remains recorded if the progress service is unavailable.
        try {
            String base=System.getenv().getOrDefault("LEARNOVA_PROGRESS_URL","http://127.0.0.1:8085/api/progress");
            var request=HttpRequest.newBuilder(URI.create(base+"/"+segment(student)+"/"+segment(course)+"/quiz"))
                    .timeout(java.time.Duration.ofSeconds(5)).header("Content-Type","application/json")
                    .header("X-Learnova-Internal", AuthSecurity.internalSecret())
                    .PUT(HttpRequest.BodyPublishers.ofString("{\"score\":"+result.path("score").asInt()+"}")).build();
            var response=HttpClient.newHttpClient().send(request,HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()!=200) throw new IllegalStateException("Progression indisponible");
            var out=JSON.createObjectNode(); out.setAll((com.fasterxml.jackson.databind.node.ObjectNode)result);
            out.set("progress",JSON.readTree(response.body())); return out;
        } catch(Exception e) { throw new Failure(500,"Tentative enregistrée, synchronisation de progression échouée"); }
    }
    public User registerUser(String name, String email, String passwordHash) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        return tx(em -> {
            if (!em.createQuery("from UserProfile u where lower(u.email)=:email", User.class)
                    .setParameter("email", normalizedEmail).getResultList().isEmpty()) {
                throw new Failure(409, "An account with this email already exists.");
            }
            var u = new User();
            u.id = UUID.randomUUID().toString();
            u.name = name.trim();
            u.email = normalizedEmail;
            u.role = "student";
            u.passwordHash = passwordHash;
            em.persist(u);
            em.flush();
            return u;
        });
    }

    public User authenticateUser(String email, String password) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        return tx(em -> {
            var list = em.createQuery("from UserProfile u where lower(u.email)=:email", User.class)
                    .setParameter("email", normalizedEmail).getResultList();
            if (list.isEmpty()) throw new Failure(401, "Invalid email or password.");
            User u = list.get(0);
            if (!AuthSecurity.verifyPassword(password, u.passwordHash)) {
                throw new Failure(401, "Invalid email or password.");
            }
            return u;
        });
    }

    public void saveSession(String jti, String studentId, long expiresAt) {
        tx(em -> {
            var s = new SessionToken();
            s.id = jti;
            s.studentId = studentId;
            s.expiresAt = expiresAt;
            s.revoked = false;
            em.persist(s);
            em.flush();
            return null;
        });
    }

    public void revokeSession(String jti) {
        tx(em -> {
            var s = em.find(SessionToken.class, jti);
            if (s != null) s.revoked = true;
            return null;
        });
    }

    public boolean isSessionActive(String jti) {
        return tx(em -> {
            var s = em.find(SessionToken.class, jti);
            return s != null && !s.revoked && s.expiresAt > java.time.Instant.now().getEpochSecond();
        });
    }

    @Override public void close() { factory.close(); }
}
