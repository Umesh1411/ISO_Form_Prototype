package educampus

import org.springframework.web.bind.annotation.*
import org.springframework.http.ResponseEntity
import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.http.HttpStatus
import groovy.json.JsonSlurper
import groovy.json.JsonOutput
import java.time.LocalDateTime

@RestController
@RequestMapping("/api")
class ApiController {

    private final DepartmentRepository departmentRepo
    private final IsoDocumentRepository documentRepo
    private final AuditLogRepository auditRepo
    private final SeedDataService seedService
    private final ExportService exportService

    ApiController(
        DepartmentRepository departmentRepo,
        IsoDocumentRepository documentRepo,
        AuditLogRepository auditRepo,
        SeedDataService seedService,
        ExportService exportService
    ) {
        this.departmentRepo = departmentRepo
        this.documentRepo = documentRepo
        this.auditRepo = auditRepo
        this.seedService = seedService
        this.exportService = exportService
    }

    @GetMapping("/health")
    Map health() {
        return [
            status: "healthy",
            engine: "Grails / Spring Boot with Groovy",
            mode: "DEMO_STANDALONE",
            workflowModel: "OPTION_2_INTEGRATED_WORD_EDITOR",
            timestamp: java.time.OffsetDateTime.now().toString(),
            institution: "Vishwakarma Institute of Technology, Pune",
            activeDepartments: ["mechanical", "civil", "electrical"],
            totalForms: documentRepo.count()
        ]
    }

    @GetMapping("/departments")
    Map getDepartments() {
        def list = departmentRepo.findAll().collect { d ->
            [
                id: d.id,
                name: d.name,
                code: d.code,
                description: d.description,
                icon: d.icon,
                active: d.active
            ]
        }
        return [success: true, data: list]
    }

    @GetMapping(["/departments/{deptId}/documents", "/departments/{deptId}/forms"])
    ResponseEntity getDocumentsByDepartment(@PathVariable("deptId") String deptId) {
        if (!departmentRepo.existsById(deptId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body([
                success: false,
                error: "Department '${deptId}' was not found."
            ])
        }
        def docs = documentRepo.findByDepartmentId(deptId).collect { seedService.toDto(it) }
        return ResponseEntity.ok([success: true, data: docs])
    }

    @GetMapping("/documents")
    Map getAllDocuments() {
        def docs = documentRepo.findAll().collect { seedService.toDto(it) }
        return [success: true, data: docs]
    }

    @GetMapping("/documents/{docId}")
    ResponseEntity getDocumentById(@PathVariable("docId") String docId) {
        def docOpt = documentRepo.findById(docId)
        if (docOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body([success: false, error: "ISO document not found"])
        }
        return ResponseEntity.ok([success: true, data: seedService.toDto(docOpt.get())])
    }

    @PutMapping("/documents/{docId}")
    ResponseEntity updateDocument(@PathVariable("docId") String docId, @RequestBody Map body) {
        def docOpt = documentRepo.findById(docId)
        if (docOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body([success: false, error: "ISO document not found"])
        }

        IsoDocument doc = docOpt.get()
        if (body.title != null) doc.title = body.title.toString()
        if (body.content != null) {
            doc.contentJson = JsonOutput.toJson(body.content)
            if (body.content instanceof Map && body.content.workflow_stage) {
                doc.workflowStage = body.content.workflow_stage.toString()
            }
        }
        doc.updatedBy = "Prof. Vijay Marathe"
        doc.updatedAt = LocalDateTime.now()
        documentRepo.save(doc)

        auditRepo.save(new AuditLog(
            id: "aud-${System.currentTimeMillis().toString().takeRight(6)}",
            documentId: docId,
            departmentId: doc.departmentId,
            action: "UPDATE_DOCUMENT",
            performedBy: "Prof. Vijay Marathe",
            details: "Saved Word document edits for ${doc.formNumber} (${doc.title})",
            ipAddress: "127.0.0.1",
            createdAt: LocalDateTime.now()
        ))

        return ResponseEntity.ok([success: true, data: seedService.toDto(doc), message: "Document saved successfully"])
    }

    @GetMapping("/documents/{docId}/export/docx")
    ResponseEntity exportDocumentDocx(@PathVariable("docId") String docId) {
        def docOpt = documentRepo.findById(docId)
        if (docOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null)
        }

        IsoDocument doc = docOpt.get()
        Map content = doc.contentJson ? (new JsonSlurper().parseText(doc.contentJson) as Map) : [:]
        List records = (content.records instanceof List) ? (content.records as List) : [content]
        Map savedMeta = [
            file_name: doc.title,
            period_label: content.financial_year ?: content.month_year ?: "2026-2027"
        ] + content

        byte[] docxBytes = exportService.generateExactDocx(doc.id, savedMeta, records)
        String filename = "${doc.formNumber.replaceAll('\\s+', '_')}_${doc.departmentId.toUpperCase()}.docx"

        auditRepo.save(new AuditLog(
            id: "aud-${System.currentTimeMillis().toString().takeRight(6)}",
            documentId: docId,
            departmentId: doc.departmentId,
            action: "EXPORT_DOCX",
            performedBy: "Prof. Vijay Marathe",
            details: "Exported exact-template DOCX: ${filename}",
            ipAddress: "127.0.0.1",
            createdAt: LocalDateTime.now()
        ))

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"${filename}\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document"))
                .body(docxBytes)
    }

    @GetMapping("/documents/{docId}/audit")
    ResponseEntity getDocumentAudits(@PathVariable("docId") String docId) {
        def logs = auditRepo.findByDocumentIdOrderByCreatedAtDesc(docId).collect { l ->
            [
                id: l.id,
                document_id: l.documentId,
                department_id: l.departmentId,
                action: l.action,
                performed_by: l.performedBy,
                details: l.details,
                created_at: l.createdAt?.toString()
            ]
        }
        return ResponseEntity.ok([success: true, data: logs])
    }

    // Backward-compatible /civil/documents aliases
    @GetMapping("/civil/documents")
    ResponseEntity getCivilDocuments() {
        return getDocumentsByDepartment("civil")
    }

    @GetMapping("/civil/documents/{docId}")
    ResponseEntity getCivilDocumentById(@PathVariable("docId") String docId) {
        return getDocumentById(docId)
    }

    @PutMapping("/civil/documents/{docId}")
    ResponseEntity updateCivilDocument(@PathVariable("docId") String docId, @RequestBody Map body) {
        return updateDocument(docId, body)
    }

    @GetMapping("/civil/documents/{docId}/export/docx")
    ResponseEntity exportCivilDocx(@PathVariable("docId") String docId) {
        return exportDocumentDocx(docId)
    }
}
