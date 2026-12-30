package tn.formation.cert.model;
import jakarta.xml.bind.annotation.*;
import jakarta.persistence.*;

@XmlAccessorType(XmlAccessType.FIELD)
@Entity @Table(name="certificates",uniqueConstraints=@UniqueConstraint(columnNames={"studentId","courseId"}))
public class Certificate {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    public String studentId;
    public String courseId;
    @Column(unique=true,nullable=false) public String code;
    public String issuedAt;
    /** Persistence and internal REST state, excluded from the historical JAXB type. */
    @XmlTransient public String status;
}
