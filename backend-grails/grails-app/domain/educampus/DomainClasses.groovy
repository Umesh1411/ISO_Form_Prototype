package educampus

import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository
import java.time.LocalDateTime

@Entity
@Table(name = "departments")
class Department {
    @Id
    String id
    String name
    String code
    @Column(columnDefinition = "TEXT")
    String description
    String icon
    Boolean active = true
    LocalDateTime createdAt = LocalDateTime.now()
}

@Entity
@Table(name = "form_definitions")
class FormDefinition {
    @Id
    String id
    String departmentId
    String formNumber
    String title
    String revisionInfo
    String category
    @Column(columnDefinition = "TEXT")
    String description
    String templateFilename
    String orientation = "portrait"
    Boolean hasHierarchy = false
    LocalDateTime createdAt = LocalDateTime.now()
}

@Entity
@Table(name = "iso_documents")
class IsoDocument {
    @Id
    String id
    String departmentId
    String department
    String formNumber
    String title
    String revisionInfo
    String category
    @Column(columnDefinition = "TEXT")
    String description
    String templateFilename
    String orientation = "portrait"
    Boolean hasHierarchy = false
    String workflowStage = "DRAFT"
    @Column(columnDefinition = "LONGTEXT")
    String contentJson
    String updatedBy = "Prof. Vijay Marathe"
    LocalDateTime updatedAt = LocalDateTime.now()
}

@Entity
@Table(name = "audit_logs")
class AuditLog {
    @Id
    String id
    String documentId
    String departmentId
    String action
    String performedBy
    @Column(columnDefinition = "TEXT")
    String details
    String ipAddress
    LocalDateTime createdAt = LocalDateTime.now()
}

interface DepartmentRepository extends JpaRepository<Department, String> {}

interface FormDefinitionRepository extends JpaRepository<FormDefinition, String> {
    List<FormDefinition> findByDepartmentId(String departmentId)
}

interface IsoDocumentRepository extends JpaRepository<IsoDocument, String> {
    List<IsoDocument> findByDepartmentId(String departmentId)
}

interface AuditLogRepository extends JpaRepository<AuditLog, String> {
    List<AuditLog> findByDocumentIdOrderByCreatedAtDesc(String documentId)
}
