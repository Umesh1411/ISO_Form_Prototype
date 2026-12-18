# EduCampus — ISO Forms Automation System

![Vue](https://img.shields.io/badge/Vue-Frontend-059669?style=for-the-badge) ![Grails](https://img.shields.io/badge/Grails-Groovy-2563EB?style=for-the-badge) ![Python](https://img.shields.io/badge/Python-DOCX%20engine-7C3AED?style=for-the-badge)

[Architecture](#system-architecture--data-flow) · [Forms](#complete-iso-forms-inventory-18-forms-active) · [Quick start](#quick-start) · [Validation](#review-and-validation-checklist)

An institutional web application prototype for **Vishwakarma Institute of Technology, Pune**, providing an **integrated, in-browser Word Document Editor** across all **18 official ISO 9001 maintenance & compliance forms** in three engineering maintenance departments: **Mechanical Maintenance**, **Civil Maintenance Housekeeping**, and **Electrical Maintenance**.

Designed around the EduCampus institutional portal aesthetic, the application aims to reduce manual paperwork and formatting errors by letting faculty, department heads (HODs), and institutional leadership edit directly inside the exact layout of each official `.docx` form, persist changes to a relational database, print cleanly on single pages with watermarks intact, and download populated `.docx` files while aiming to preserve template layout.

---

## System Architecture & Data Flow

```mermaid
flowchart LR
    User["Faculty / HOD / Director Browser"] -->|HTTP / Vite Proxy /api| API["REST API Layer<br/>(Grails / Groovy OR Node.js / Express)<br/>Port 5000"]
    API -->|JPA / JDBC / MySQL2| DB[("Relational Database<br/>H2 In-Memory / Embedded JSON (Dev)<br/>MySQL 8.x (Production)")]
    API -->|Spawns with JSON Payload| PY["Exact Template Engine<br/>(Python + python-docx + lxml)"]
    TPL[("Official Institutional<br/>.docx Templates (18 Files)")] -->|Read-only Base Template| PY
    PY -->|In-Place Run & Table Population| DOCX["Populated .docx Binary"]
    DOCX -->|Blob Download| User
    User -->|window.print + @media print| PRINT["Watermark & Border-Preserved Print / PDF"]
```

---

## User Navigation & Hierarchical Approval Flowchart

```mermaid
flowchart TD
    Home["Home Dashboard<br/>Select Department"] --> Mech["Mechanical Maintenance<br/>(4 Forms: FF 553–556)"]
    Home --> Civil["Civil Maintenance Housekeeping<br/>(5 Forms: FF 401–405)"]
    Home --> Elec["Electrical Maintenance<br/>(9 Forms: FF 551–571)"]

    Mech --> Editor["Unified Integrated Word Document Editor<br/>(/editor/:docId)"]
    Civil --> Editor
    Elec --> Editor

    Editor --> Check{"Does Form Have<br/>Approval Hierarchy?"}

    Check -->|No: Registers & Call Logs<br/>FF 551–558, 568–570, 404, 405| Direct["Direct Inline Editing<br/>+ Add / Remove Table Rows"]
    Check -->|Yes: Requisitions & Certificates<br/>FF 401–403, 560, 565, 571| Stage1["Stage 1: Faculty / Applicant Desk<br/>(Auto-filled Dept & Name;<br/>HOD & Director sections locked)"]

    Stage1 -->|Forward to HOD / Incharge| Stage2["Stage 2: HOD / Electrical Section Desk<br/>(Faculty section locked;<br/>HOD Remarks & Inward No. unlocked)"]
    Stage2 -->|Approve & Forward| Stage3["Stage 3: Director / Registrar Desk<br/>(Faculty & HOD locked;<br/>Final Sanction unlocked)"]
    Stage3 -->|Grant Final Sanction| Approved["Stage 4: APPROVED & LOCKED"]

    Direct --> Actions["Save to DB | Download Exact .docx | Print"]
    Approved --> Actions
```

---

## Complete ISO Forms Inventory (18 Forms Active)

| Department | Form No. | Official Title | Orientation | Workflow Mode | Official Template |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Mechanical** | **FF 553** | Register A Mechanical Maintenance Call | Portrait | Direct Word Form | `Mechanical Maintenance/FF_553_0.docx` |
| **Mechanical** | **FF 554** | List of Incomplete & Pending Mechanical Calls | Portrait | Editable 11-Col Register | `Mechanical Maintenance/FF_554_0.docx` |
| **Mechanical** | **FF 555** | List of Complete Mechanical Maintenance Calls | Portrait | Editable 10-Col Register | `Mechanical Maintenance/FF_555_0.docx` |
| **Mechanical** | **FF 556** | AMC Records | Landscape | Editable 7-Col AMC Register | `Mechanical Maintenance/FF_556_0.docx` |
| **Civil** | **FF 401** | Requisition for Civil - Repair/Maintenance & New Work | Portrait | 3-Tier Hierarchy (Faculty → HOD → Director) | `Incharge, Civil Maintenance Housekeeping/FF_401_0.docx` |
| **Civil** | **FF 402** | Completion Certificate for Civil Work | Portrait | 3-Tier Hierarchy (Coordinator → HOD → BRACT) | `Incharge, Civil Maintenance Housekeeping/FF_402_0.docx` |
| **Civil** | **FF 403** | Requisition for Housekeeping | Portrait | 3-Tier Hierarchy (Faculty → HOD → Director) | `Incharge, Civil Maintenance Housekeeping/FF_403_0.docx` |
| **Civil** | **FF 404** | Incomplete & Pending Civil Work Requests | Portrait | Editable 7-Col Register | `Incharge, Civil Maintenance Housekeeping/FF_404_0.docx` |
| **Civil** | **FF 405** | Cleaning Record of College Campus | Portrait | Editable 5-Col Daily Register | `Incharge, Civil Maintenance Housekeeping/FF_405_0.docx` |
| **Electrical** | **FF 551** | Register An Electrical Maintenance Call | Portrait | Direct Word Form | `Incharge, Electrical Maintenance/FF_551__0.docx` |
| **Electrical** | **FF 552** | List of Incomplete & Pending Electrical Calls | Portrait | Editable 10-Col Register | `Incharge, Electrical Maintenance/FF_552__0.docx` |
| **Electrical** | **FF 558** | Information for Load on UPS | Portrait | Form + Room Load Table | `Incharge, Electrical Maintenance/FF_558__0.docx` |
| **Electrical** | **FF 560** | Requirement of New UPS Connection | Portrait | 2-Tier Hierarchy (Faculty → Electrical Section) | `Incharge, Electrical Maintenance/FF_560__0.docx` |
| **Electrical** | **FF 565** | Diesel Requisition Form for DG Sets | Portrait | 3-Tier Hierarchy (Gen In-charge → HOD → Registrar) | `Incharge, Electrical Maintenance/FF_565__0.docx` |
| **Electrical** | **FF 568** | Complete Record of DG Usage DG Wise | Landscape | Editable 12×7 Matrix Log | `Incharge, Electrical Maintenance/FF_568__0.docx` |
| **Electrical** | **FF 569** | Electrical AMC Records | Landscape | Editable 7-Col AMC Register | `Incharge, Electrical Maintenance/FF_569__0.docx` |
| **Electrical** | **FF 570** | Record of Filling of Diesel in DG Sets | Landscape | Editable 6-Col Diesel Log | `Incharge, Electrical Maintenance/FF_570__0.docx` |
| **Electrical** | **FF 571** | Requisition for New Electrical Wiring (N.E.W.) | Portrait | 3-Tier Hierarchy (Faculty → HOD/Elec → Director) | `Incharge, Electrical Maintenance/FF_571__0.docx` |

---

## Database Design & Persistence Explanation

### Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    DEPARTMENTS ||--o{ FORM_DEFINITIONS : "owns"
    FORM_DEFINITIONS ||--|| ISO_DOCUMENTS : "instantiates"
    ISO_DOCUMENTS ||--o{ AUDIT_LOGS : "records"

    DEPARTMENTS {
        varchar(50) id PK "mechanical | civil | electrical"
        varchar(120) name
        varchar(20) code "MECH | CIVIL | ELEC"
        text description
        varchar(50) icon
        tinyint active
        timestamp created_at
    }

    FORM_DEFINITIONS {
        varchar(50) id PK "e.g. ff-401, ff-553, ff-571"
        varchar(50) department_id FK
        varchar(50) form_number "e.g. FF 401"
        varchar(255) title
        varchar(120) revision_info
        varchar(100) category
        text description
        varchar(120) template_filename
        varchar(20) orientation "portrait | landscape"
        tinyint has_hierarchy
        timestamp created_at
    }

    ISO_DOCUMENTS {
        varchar(50) id PK, FK
        varchar(50) department_id FK
        varchar(50) form_number
        varchar(255) title
        varchar(120) revision_info
        varchar(100) category
        varchar(120) template_filename
        varchar(20) orientation
        tinyint has_hierarchy
        varchar(50) workflow_stage "DRAFT | HOD_REVIEW | DIRECTOR_SANCTION | APPROVED"
        longtext content_json "Full form fields, signatures & table rows JSON"
        varchar(120) updated_by
        timestamp updated_at
    }

    AUDIT_LOGS {
        varchar(64) id PK
        varchar(50) document_id FK
        varchar(50) department_id
        varchar(60) action "SYSTEM_INIT | UPDATE_DOCUMENT | EXPORT_DOCX"
        varchar(120) performed_by
        text details
        varchar(45) ip_address
        timestamp created_at
    }
```

### How Data Storage Works
1. **Canonical Seed Source (`database/seeds/documents_seed.json`)**:
   - Single source of truth for all 3 departments and 18 ISO forms, shared across SQL seeds (`database/seeds/001_initial_seeds.sql`), Grails/Groovy (`SeedDataService.groovy`), and Node.js (`src/config/db.js`).
2. **Schema & Foreign-Key Integrity (`database/migrations/001_initial_schema.sql`)**:
   - `departments` → `form_definitions` → `iso_documents` → `audit_logs` with `ON DELETE CASCADE` integrity.
   - `iso_documents.content_json` (`LONGTEXT`) stores both single-form attributes (department, contact person, dates, HOD remarks, Director sanction) and nested table arrays (`records` / `entries`) cleanly, allowing heterogeneous ISO form structures without schema sprawl across 18 separate form tables.
   - `iso_documents.workflow_stage` tracks the active approval desk stage (`DRAFT` → `HOD_REVIEW` → `DIRECTOR_SANCTION` → `APPROVED`).
3. **Zero-Config Development Fallback + Production MySQL**:
   - **Grails Backend (`backend-grails/`)**: Uses Spring Data JPA repositories backed by embedded **H2** (`jdbc:h2:mem:educampus_db`) by default and switches cleanly to **MySQL 8.x** (`mysql-connector-j`) via Spring profile in `grails-app/conf/application.yml`.
   - **Node.js Backend (`backend/`)**: Connects to **MySQL 8.x** (`mysql2/promise`) and seamlessly falls back to an embedded persistent JSON store (`backend/data/embedded_db.json`) if no local MySQL instance is running.

---

## Technology Stack

### 1. Frontend (`frontend/`)
- **Vue 3 (`^3.5.12`)**: Composition API (`<script setup>`) powering modular canvas components (`CivilFormsCanvas`, `CallRegistrationCanvas`, `RegisterTableCanvas`, `ElectricalSpecialCanvas`) inside `DocEditorView.vue`.
- **Vite (`^5.4.9`)**: Fast development server (port `5173`) with `/api` proxy forwarding to port `5000`, plus optimized production bundling (`npm run build`).
- **Vue Router 4 (`^4.4.5`)**: Client-side routes (`/`, `/department/:deptId`, `/editor/:docId`).
- **Axios (`^1.7.7`)**: Handles REST JSON calls and binary `responseType: 'blob'` `.docx` downloads (validating `Content-Type` so server JSON errors are never saved as corrupt `.docx` files).
- **EduCampus UI & Print Engine (`src/assets/styles.css`)**: Institutional blue header, user identity banner, breadcrumb search bar, curved department/form cards, and strict `@media print` CSS (`@page` portrait + named `@page landscapePage`) that strips portal UI chrome and preserves watermarks, sharp borders, and single-page layout.

### 2. Primary Backend — Grails / Spring Boot with Groovy (`backend-grails/`)
- **Spring Boot `3.3.4` + Apache Groovy `4.0.22`**: Follows Grails conventions (`grails-app/controllers`, `grails-app/domain`, `grails-app/services`, `grails-app/conf`, `grails-app/init`) built with **Gradle 8.12**.
- **Spring Web & Spring Data JPA**: Exposes `/api/health`, `/api/departments`, `/api/departments/{deptId}/documents`, `/api/documents/{docId}`, `/api/documents/{docId}/export/docx`, and `/api/documents/{docId}/audit` on port `5000`.
- **`ExportService.groovy`**: Bridges saved document payloads to `backend/src/services/docx_generator.py` via temporary UTF-8 JSON payloads and streams back binary OOXML `.docx` bytes.

### 3. Alternative Backend — Node.js & Express (`backend/`)
- **Node.js + Express (`^4.21.0`)**: Lightweight REST API mirroring all endpoints of the Grails backend on port `5000`, with `cors` and `dotenv`.
- **Automated Test Suite (`backend/tests/documents_and_exports.test.js`)**: Uses Node's native test runner (`node --test`) and `supertest` to verify all 3 departments, document persistence, audit logging, and valid `.docx` generation for all 18 forms.

### 4. Exact OOXML Word Document Engine (`backend/src/services/docx_generator.py`)
- **Python 3 + `python-docx` + `lxml`**: Loads each original institutional `.docx` template directly and edits only target runs and table cells in-place:
  - Preserves `<w:rPr>` font family (`Times New Roman`), font sizes, bolding, underlines, `<w:tab/>` alignment stops, headers, footers, margins, and VML watermarks.
  - Prevents textbox bottom clipping in `FF 401`, `FF 402`, and `FF 403` by preserving tab alignment and collapsing excess blank spacer lines when long inputs wrap.
  - Supports both `snake_case` and `camelCase` field payloads across all 18 templates.

---

## Prerequisites

- **Node.js** (v18+ / LTS) and **npm**
- **Java JDK** (17 or 21/23) for the Grails / Spring Boot backend
- **Python 3.x** with `python-docx` (`pip install python-docx`)
- **MySQL 8.x** *(optional — H2 in-memory / embedded JSON work out of the box)*

---

## Quick Start

### 1. Start the Backend (Port `5000`)

**Option A — Grails / Groovy Backend (Recommended):**
```powershell
cd backend-grails
.\gradlew.bat bootRun
```

**Option B — Node.js / Express Backend:**
```powershell
cd backend
npm install
npm start
```

### 2. Start the Frontend (Port `5173`)
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 3. Build & Run Automated Verification
```powershell
# Production frontend bundle
cd frontend
npm run build

# Automated API & 18-form DOCX export tests
cd ../backend
npm test

# Grails executable JAR build
cd ../backend-grails
.\gradlew.bat bootJar
```

---

## Repository Structure

```text
ISO forms/
├── frontend/                                   # Vue 3 + Vite integrated Word document editor UI
│   ├── public/                                 # VIT watermark asset
│   └── src/
│       ├── assets/styles.css                   # EduCampus theme + Portrait/Landscape @media print rules
│       ├── components/                         # Portal shell (Header, UserBanner, Breadcrumb, Footer)
│       │   └── editor/                         # Form-family Word canvases (Civil, Call, Register, Electrical)
│       ├── router/index.js                     # Unified routes (/, /department/:deptId, /editor/:docId)
│       ├── services/api.js                     # Axios REST & binary blob .docx downloader
│       └── views/                              # HomeView, DepartmentDocsView, DocEditorView
├── backend-grails/                             # Grails / Spring Boot (Groovy) REST backend
│   ├── grails-app/
│   │   ├── conf/application.yml                # Server, H2 & MySQL profile config
│   │   ├── controllers/ApiController.groovy    # Unified REST + DOCX export endpoints
│   │   ├── domain/DomainClasses.groovy         # JPA entities & Spring Data repositories
│   │   ├── init/Application.groovy             # Boot entrypoint & CORS config
│   │   └── services/                           # SeedDataService.groovy, ExportService.groovy
│   ├── build.gradle
│   └── gradlew.bat
├── backend/                                    # Node.js + Express REST backend & Python DOCX engine
│   ├── src/
│   │   ├── config/db.js                        # Dual MySQL 8.x + Embedded JSON DB adapter
│   │   ├── controllers/documentsController.js  # Unified 18-form controller
│   │   ├── middleware/authMiddleware.js        # Demo identity provider context
│   │   ├── routes/api.js
│   │   └── services/                           # docx_generator.py, docxService.js, auditService.js
│   └── tests/documents_and_exports.test.js     # Integration & all-18 DOCX export test suite
├── database/
│   ├── migrations/001_initial_schema.sql       # Relational SQL schema
│   └── seeds/
│       ├── documents_seed.json                 # Canonical 3-department / 18-form seed definition
│       └── 001_initial_seeds.sql               # MySQL 8.x SQL seed statements
├── Mechanical Maintenance/                     # Official Mechanical DOCX templates (FF 553–556)
├── Incharge, Civil Maintenance Housekeeping/   # Official Civil DOCX templates (FF 401–405)
├── Incharge, Electrical Maintenance/           # Official Electrical DOCX templates (FF 551–571)
├── docs/                                       # API_SPEC.md, SECURITY.md, TEMPLATE_TEST_CHECKLIST.md
└── project_creation_files/                     # Archived build specs, agent hooks & test exports
```

---

## Documentation References

- [API Specification](docs/API_SPEC.md)
- [Security & Architectural Boundaries](docs/SECURITY.md)
- [Template & Export Fidelity Checklist](docs/TEMPLATE_TEST_CHECKLIST.md)


## Review and validation checklist

| Demonstration step | What to prove |
| --- | --- |
| Open department and select a form | Correct inventory and form routing |
| Enter synthetic records and save | Persistence and correct document identity |
| Export a populated DOCX | Table layout, headers, fonts and field placement preserved |
| Print from editor | Page count, watermark and boundaries |
| Exercise approval and role changes | Authorized transitions enforced by server |
| Run API and export tests | Record actual test results and environment |

### Reporting and export flow

```mermaid
flowchart LR
 A[Select authorized form] --> B[Edit synthetic record]
 B --> C[Validate and persist]
 C --> D{Output}
 D -->|DOCX| E[Python template engine]
 D -->|Print| F[Browser print layout]
 E --> G[Compare populated output to original template]
 F --> G
 G --> H[Review and sign-off]
```

This is a prototype, not evidence of institutional production deployment or compliance certification. Use fictional records for demos. Confirm permission before redistributing institutional forms, logos or screenshots, and review [security documentation](docs/SECURITY.md) before exposing any service. The existing test and setup guide is preserved; no new runtime validation is claimed.
