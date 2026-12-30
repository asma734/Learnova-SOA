package tn.formation.progress.service;
import jakarta.persistence.*;
import jakarta.ws.rs.*;
import java.util.*;
import java.util.function.Function;
import tn.formation.progress.model.CourseProgress;

public class ProgressService {
    private final EntityManagerFactory emf = Persistence.createEntityManagerFactory("progressPU", Map.of(
            "jakarta.persistence.jdbc.user", System.getenv().getOrDefault("DB_USER", "root"),
            "jakarta.persistence.jdbc.password", System.getenv().getOrDefault("DB_PASSWORD", "")));

    public CourseProgress create(String s, String c, Integer total) {
        if (s == null || s.isBlank() || c == null || c.isBlank() || total == null || total < 1)
            throw new BadRequestException("studentId, courseId et totalLessons (>0) sont obligatoires");
        return tx(em -> {
            if (!find(em, s, c).isEmpty()) throw new BadRequestException("Progression déjà existante");
            var p = new CourseProgress();
            p.studentId = s; p.courseId = c; p.totalLessons = total;
            em.persist(p);
            return p;
        });
    }
    public CourseProgress get(String s, String c) { return tx(em -> one(em, s, c)); }

    public CourseProgress completeLesson(String s, String c, int lesson) {
        return tx(em -> {
            var p = one(em, s, c);
            if (lesson < 1 || lesson > p.totalLessons) throw new BadRequestException("Numéro de leçon invalide");
            p.completedLessons.add(lesson);
            return p;
        });
    }
    public CourseProgress quiz(String s, String c, Integer score) {
        if (score == null || score < 0 || score > 100) throw new BadRequestException("score entre 0 et 100");
        return tx(em -> {
            var p = one(em, s, c);
            if (p.quizScore == null || score > p.quizScore) p.quizScore = score;
            return p;
        });
    }
    public void delete(String s, String c) { tx(em -> { em.remove(one(em, s, c)); return null; }); }

    private List<CourseProgress> find(EntityManager em, String s, String c) {
        return em.createQuery("from CourseProgress p where p.studentId = :s and p.courseId = :c", CourseProgress.class)
                .setParameter("s", s).setParameter("c", c).getResultList();
    }
    private CourseProgress one(EntityManager em, String s, String c) {
        return find(em, s, c).stream().findFirst().orElseThrow(() -> new NotFoundException("Progression introuvable"));
    }
    private <T> T tx(Function<EntityManager, T> work) {
        try (var em = emf.createEntityManager()) {
            var t = em.getTransaction();
            try { t.begin(); T r = work.apply(em); t.commit(); return r; }
            finally { if (t.isActive()) t.rollback(); }
        }
    }
}
