package tn.formation.progress.model;
import jakarta.persistence.*;
import java.util.*;

@Entity
@Table(name = "course_progress", uniqueConstraints = @UniqueConstraint(columnNames = {"studentId", "courseId"}))
public class CourseProgress {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false) public String studentId;
    @Column(nullable = false) public String courseId;
    public int totalLessons;
    public Integer quizScore;
    @ElementCollection(fetch = FetchType.EAGER) public Set<Integer> completedLessons = new HashSet<>();
}
