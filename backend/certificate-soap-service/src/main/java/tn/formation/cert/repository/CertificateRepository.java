package tn.formation.cert.repository;

import jakarta.persistence.*;
import tn.formation.cert.model.Certificate;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;

public final class CertificateRepository implements AutoCloseable {
    private final EntityManagerFactory factory;
    public CertificateRepository() {
        var settings=new HashMap<String,Object>();
        String url=System.getenv("CERT_JDBC_URL");
        if(url!=null) settings.put("jakarta.persistence.jdbc.url",url);
        String driver=System.getenv("CERT_JDBC_DRIVER");
        if(driver!=null) settings.put("jakarta.persistence.jdbc.driver",driver);
        settings.put("hibernate.hbm2ddl.auto","update");
        factory=Persistence.createEntityManagerFactory("certPU",settings);
    }
    private <T> T tx(Function<EntityManager,T> work) {
        try(var em=factory.createEntityManager()) {
            var t=em.getTransaction();
            try { t.begin(); T result=work.apply(em); t.commit(); return result; }
            finally { if(t.isActive()) t.rollback(); }
        }
    }
    public Optional<Certificate> findByStudentAndCourse(String student,String course) {
        return tx(em -> em.createQuery("from Certificate c where c.studentId=:s and c.courseId=:c",Certificate.class)
                .setParameter("s",student).setParameter("c",course).getResultStream().findFirst());
    }
    public Optional<Certificate> findById(Long id) { return tx(em -> Optional.ofNullable(em.find(Certificate.class,id))); }
    public Optional<Certificate> findByCode(String code) {
        return tx(em -> em.createQuery("from Certificate c where c.code=:code",Certificate.class)
                .setParameter("code",code).getResultStream().findFirst());
    }
    public List<Certificate> findByStudent(String student) {
        return tx(em -> em.createQuery("from Certificate c where c.studentId=:s order by c.id desc",Certificate.class)
                .setParameter("s",student).getResultList());
    }
    public boolean existsByCode(String code) {
        return tx(em -> !em.createQuery("from Certificate c where c.code=:code and (c.status is null or c.status='VALID')",Certificate.class)
                .setParameter("code",code).getResultList().isEmpty());
    }
    public Certificate insert(String student,String course) {
        var c=new Certificate(); c.studentId=student; c.courseId=course;
        c.code=UUID.randomUUID().toString(); c.issuedAt=Instant.now().toString(); c.status="VALID";
        try { return tx(em -> { em.persist(c); em.flush(); return c; }); }
        catch(PersistenceException e) {
            if(findByStudentAndCourse(student,course).isPresent()) throw new IllegalStateException("Certificate already exists",e);
            throw e;
        }
    }
    public Optional<Certificate> revoke(Long id) {
        return tx(em -> {
            var c = em.find(Certificate.class, id);
            if (c == null) return Optional.empty();
            c.status = "REVOKED";
            em.flush();
            return Optional.of(c);
        });
    }
    public void close() { factory.close(); }
}
