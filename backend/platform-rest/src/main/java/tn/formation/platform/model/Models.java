package tn.formation.platform.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

public final class Models {
    private Models() {}

    @MappedSuperclass public static abstract class Identified {
        @Id public String id;
    }
    @Entity(name="UserProfile") @Table(name="user_profiles")
    public static class User extends Identified {
        public String name;
        @Column(unique=true) public String email;
        public String role;
        @JsonIgnore public String passwordHash;
    }
    @Entity(name="SessionToken") @Table(name="session_tokens")
    public static class SessionToken extends Identified {
        public String studentId;
        public long expiresAt;
        public boolean revoked;
    }
    @Embeddable public static class Lesson {
        public String id;
        public String title;
        public int minutes;
        @Lob public String content;
    }
    @Entity(name="Course") @Table(name="courses")
    public static class Course extends Identified {
        public String title, instructor, category, level, image, color;
        public int hours;
        public double rating;
        @Lob public String description;
        @ElementCollection @CollectionTable(name="lessons", joinColumns=@JoinColumn(name="course_id"))
        @OrderColumn(name="position_index") public List<Lesson> lessons = new ArrayList<>();
    }
    @Entity(name="Enrollment") @Table(name="enrollments", uniqueConstraints=@UniqueConstraint(columnNames={"studentId","courseId"}))
    public static class Enrollment extends Identified { public String studentId, courseId; }
    @Entity(name="Quiz") @Table(name="quizzes")
    public static class Quiz extends Identified { @Lob public String questionsJson; }
    @Entity(name="Attempt") @Table(name="quiz_attempts")
    public static class Attempt extends Identified { public String studentId, courseId; public int score; }
    @Entity(name="Progress") @Table(name="course_progress", uniqueConstraints=@UniqueConstraint(columnNames={"studentId","courseId"}))
    public static class Progress extends Identified {
        public String studentId, courseId;
        public int totalLessons;
        public Integer quizScore;
        @ElementCollection @CollectionTable(name="completed_lessons", joinColumns=@JoinColumn(name="progress_id"))
        public List<Integer> completedLessons = new ArrayList<>();
    }
}
