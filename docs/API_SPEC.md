# EduCampus Form Automation — API Specification

**Base URL**: `/api`  
**Authentication**: `DEMO_STANDALONE` (`Prof. Vijay Marathe` via `X-EduCampus-Auth-Mode`)  
**Backend Engines**: Grails / Spring Boot with Groovy (`backend-grails/`) & Node.js / Express (`backend/`)

---

## 1. System Health

### `GET /api/health`
Returns server health, active workflow mode, active departments, and total form count.
- **Response**: `200 OK`
```json
{
  "status": "healthy",
  "engine": "Grails / Spring Boot with Groovy",
  "mode": "DEMO_STANDALONE",
  "workflowModel": "OPTION_2_INTEGRATED_WORD_EDITOR",
  "institution": "Vishwakarma Institute of Technology, Pune",
  "activeDepartments": ["mechanical", "civil", "electrical"],
  "totalForms": 18
}
```

---

## 2. Departments & Forms

### `GET /api/departments`
Lists all three maintenance departments (`mechanical`, `civil`, `electrical`).

### `GET /api/departments/:departmentId/documents` (alias: `/api/departments/:departmentId/forms`)
Lists all ISO forms belonging to the requested department (`4` Mechanical, `5` Civil, `9` Electrical).
- **404 Not Found**: Returned if `departmentId` is invalid.

---

## 3. Unified Integrated Word Documents

### `GET /api/documents`
Lists all 18 ISO forms across all departments.

### `GET /api/documents/:docId`
Retrieves metadata, layout orientation (`portrait` / `landscape`), hierarchy flag, workflow stage, and JSON content for a single form (`ff-401`..`ff-405`, `ff-551`..`ff-571`).

### `PUT /api/documents/:docId`
Persists inline document edits, table rows, signatures, and approval workflow stage transitions, and records an `UPDATE_DOCUMENT` entry in `audit_logs`.

### `GET /api/documents/:docId/export/docx`
Runs `backend/src/services/docx_generator.py` against the official template `.docx` file and streams back the populated Microsoft Word binary (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`). Also logs `EXPORT_DOCX` in `audit_logs`.

### `GET /api/documents/:docId/audit`
Returns reverse-chronological audit history entries for the specified form.

*(Note: `/api/civil/documents*` routes remain available as backward-compatible aliases.)*
