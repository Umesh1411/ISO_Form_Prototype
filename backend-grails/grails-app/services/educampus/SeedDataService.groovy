package educampus

import org.springframework.stereotype.Service
import jakarta.annotation.PostConstruct
import groovy.json.JsonSlurper
import groovy.json.JsonOutput
import java.time.LocalDateTime

@Service
class SeedDataService {

    private final DepartmentRepository departmentRepo
    private final FormDefinitionRepository formDefRepo
    private final IsoDocumentRepository documentRepo
    private final AuditLogRepository auditRepo

    SeedDataService(
        DepartmentRepository departmentRepo,
        FormDefinitionRepository formDefRepo,
        IsoDocumentRepository documentRepo,
        AuditLogRepository auditRepo
    ) {
        this.departmentRepo = departmentRepo
        this.formDefRepo = formDefRepo
        this.documentRepo = documentRepo
        this.auditRepo = auditRepo
    }

    File resolveSeedFile() {
        List<File> candidates = [
            new File(new File(".").canonicalFile, "database/seeds/documents_seed.json"),
            new File(new File(".").canonicalFile.parentFile, "database/seeds/documents_seed.json"),
            new File(System.getProperty("user.dir"), "database/seeds/documents_seed.json"),
            new File(new File(System.getProperty("user.dir")).parentFile, "database/seeds/documents_seed.json")
        ]
        File found = candidates.find { it != null && it.exists() }
        if (!found) {
            throw new FileNotFoundException("Canonical seed file not found: database/seeds/documents_seed.json")
        }
        return found.canonicalFile
    }

    @PostConstruct
    void init() {
        if (documentRepo.count() >= 18) {
            return
        }

        File seedFile = resolveSeedFile()
        def seed = new JsonSlurper().parse(seedFile, "UTF-8")

        seed.departments.each { d ->
            if (!departmentRepo.existsById(d.id.toString())) {
                departmentRepo.save(new Department(
                    id: d.id.toString(),
                    name: d.name.toString(),
                    code: d.code.toString(),
                    description: d.description?.toString() ?: "",
                    icon: d.icon?.toString() ?: "FileText",
                    active: d.active != null ? Boolean.valueOf(d.active.toString()) : true,
                    createdAt: LocalDateTime.now()
                ))
            }
        }

        seed.documents.each { doc ->
            String docId = doc.id.toString()
            if (!formDefRepo.existsById(docId)) {
                formDefRepo.save(new FormDefinition(
                    id: docId,
                    departmentId: doc.department_id.toString(),
                    formNumber: doc.form_number.toString(),
                    title: doc.title.toString(),
                    revisionInfo: doc.revision_info?.toString() ?: "",
                    category: doc.category?.toString() ?: "",
                    description: doc.description?.toString() ?: "",
                    templateFilename: doc.template_filename.toString(),
                    orientation: doc.orientation?.toString() ?: "portrait",
                    hasHierarchy: Boolean.valueOf(doc.has_hierarchy.toString()),
                    createdAt: LocalDateTime.now()
                ))
            }
            if (!documentRepo.existsById(docId)) {
                String wf = doc.content?.workflow_stage?.toString() ?: "DRAFT"
                documentRepo.save(new IsoDocument(
                    id: docId,
                    departmentId: doc.department_id.toString(),
                    department: doc.department.toString(),
                    formNumber: doc.form_number.toString(),
                    title: doc.title.toString(),
                    revisionInfo: doc.revision_info?.toString() ?: "",
                    category: doc.category?.toString() ?: "",
                    description: doc.description?.toString() ?: "",
                    templateFilename: doc.template_filename.toString(),
                    orientation: doc.orientation?.toString() ?: "portrait",
                    hasHierarchy: Boolean.valueOf(doc.has_hierarchy.toString()),
                    workflowStage: wf,
                    contentJson: JsonOutput.toJson(doc.content ?: [:]),
                    updatedBy: "Prof. Vijay Marathe",
                    updatedAt: LocalDateTime.now()
                ))
            }
        }

        if (auditRepo.count() == 0) {
            auditRepo.save(new AuditLog(
                id: "aud-init-001",
                documentId: "ff-401",
                departmentId: "civil",
                action: "SYSTEM_INIT",
                performedBy: "System Seed",
                details: "Initialized 3 departments and 18 ISO forms for integrated Word document editing.",
                ipAddress: "127.0.0.1",
                createdAt: LocalDateTime.now()
            ))
        }
    }

    Map toDto(IsoDocument doc) {
        def parsed = doc.contentJson ? new JsonSlurper().parseText(doc.contentJson) : [:]
        return [
            id: doc.id,
            department_id: doc.departmentId,
            department: doc.department,
            form_number: doc.formNumber,
            title: doc.title,
            revision_info: doc.revisionInfo,
            category: doc.category,
            description: doc.description,
            template_filename: doc.templateFilename,
            orientation: doc.orientation,
            has_hierarchy: doc.hasHierarchy,
            workflow_stage: doc.workflowStage,
            content: parsed,
            updated_by: doc.updatedBy,
            updated_at: doc.updatedAt?.toString()
        ]
    }
}
