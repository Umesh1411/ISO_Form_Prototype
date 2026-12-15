# Antigravity Build Prompt --- EduCampus Form Automation (Mechanical Department)

You are the lead full-stack engineer. Build a working, maintainable MVP
for automating existing faculty forms used in the EduCampus workflow at
Vishwakarma Institute of Technology, Pune.

## Product constraints

-   Existing faculty users already have EduCampus credentials. Do not
    build a second production login unless the institution requires it.
-   The developer currently has only student portal access. For
    development, use a clearly labelled mock/demo identity and synthetic
    records.
-   Never bypass authentication, extract/reuse session cookies, automate
    protected faculty actions with student credentials, or pretend
    student and faculty portal access are equivalent.
-   Build the core application independently first. Add EduCampus
    integration only through an institution-approved API, SSO, link,
    browser extension, or embedding point.
-   Use Vue.js for the frontend and MySQL for persistent storage.
-   Do not create Word output by printing or screenshotting the
    dashboard. Use DOCX templates based on the four supplied official
    form files.
-   First release is only Mechanical Department FF 553, FF 554, FF 555,
    and FF 556. Structure the design so more departments can be
    configured later.

## Core domain model

The navigation and data model must be: **Department → Form → Saved
File/Register → Records**

A single form can have multiple named saved files. Each saved file
contains multiple editable records and has its own title, description,
creator/owner, created date, last updated date, status, and record
count. Selecting a saved file must show only records belonging to that
file. Editing one saved file must never change another file's records.

Example: under Mechanical → FF 553, a user creates `First Batch` and
adds four example people/requests. The user creates `Second Batch` and
adds a different group. Both files persist independently in MySQL and
can be reopened and edited later.

Treat a saved file as a database entity, not merely a physical DOCX.
DOCX/PDF files are generated outputs from the saved records.

## Source form fields

Use the exact labels from the supplied templates.

### FF 553 --- Register a Mechanical Maintenance Call

Department, Name, Room No., Mobile/Extension No., Email Id, Description.

Clarify the output model in the UI/config: default to one FF 553
document per maintenance-call record; optionally provide a batch
download that contains one complete copy of the form per selected
record. Never force multiple calls into one single-call form.

### FF 554 --- Pending/incomplete call register

S. No., Call No., Name, Dept, Room No., Ext, Problem, Call Date, Call
Time, Action / Status, Feedback.

### FF 555 --- Completed call register

S. No., Call No., Name, Dept, Room No., Ext, Problem, Call Date, Call
Time, Action Detail and Feedback.

### FF 556 --- AMC records

Financial year heading; Sr. No.; Name of the Equipment; AMC Party,
address, phone, fax nos. and contact person; AMC Amount; Duration
From--to; Payment mode/cheque no./dated; Remarks.

## Main screens

1.  Department/form selection page with cards for FF 553--556.
2.  Saved-files page for selected form: search, create file,
    cards/table, record count, owner, created/updated dates, status,
    open/edit/archive actions.
3.  Create/edit saved-file modal: file name, description, period label,
    status.
4.  File workspace with breadcrumbs `Mechanical > FF 553 > First Batch`.
5.  Records table scoped to the selected file, with add/edit/view and
    permission-controlled delete.
6.  Record form appropriate to the selected form.
7.  Search and filters (status/date/name/room/call number where
    applicable).
8.  Export actions: Word and PDF for only the selected file.
9.  Email dialog with recipient, subject, message, attachment choice,
    confirmation, and delivery outcome.
10. Record/file history panel and audit events.
11. Clean loading, empty, validation, success, and error states.

## Visual design

Use the supplied EduCampus screenshot as a visual reference, not as an
exact source of the whole faculty site: - institutional, professional
interface; - light background, muted blue/lavender header accents,
navy/blue actions; - clear top header, breadcrumbs, search, cards,
compact data tables; - responsive desktop-first layout; - accessible
labels, keyboard focus, readable contrast; - use reusable Vue components
and consistent spacing. Do not copy private student details from the
screenshot into seed data. Use synthetic/demo identity and sample
records only.

## Technical implementation

Use: - Vue 3 + Vite - Vue Router - Pinia only where shared state
benefits from it - Axios or a consistent API client - Node.js LTS +
Express backend - MySQL 8.x - Prisma ORM (or a single, consistent
parameterized-SQL approach) - Zod or equivalent server-side validation -
Docxtemplater + PizZip or a tested DOCX template library - Approved
server-side PDF conversion if available - An email provider adapter with
a mock/test implementation for local development - Vitest and Supertest;
Playwright if feasible

Create a clean monorepo: - `frontend/` - `backend/` -
`database/migrations/` - `database/seeds/` - `templates/` - `docs/`

Provide `.env.example`, `.gitignore`, seed script, database migrations,
README, technology-stack file, API specification, and export-template
test checklist. Never commit secrets.

## Database design

Create normalized tables: - `departments` - `form_definitions` -
`saved_files` - `maintenance_calls` - `amc_records` - `audit_logs` -
`email_logs` - optional `users`/identity mapping if needed for approved
integration.

`saved_files` must have `id`, `department_id`, `form_definition_id`,
`file_name`, `description`, `period_label`, `status`, `created_by`,
`updated_by`, `created_at`, `updated_at`. All call/AMC records must
reference `saved_file_id` with a foreign key. Use indexes, foreign keys,
unique constraints where appropriate, and migrations.

Enforce file isolation server-side. Never rely only on frontend
filtering. Every record query/update/export must verify the selected
saved file and authorized user. Use transactions for related operations.

## API requirements

Implement REST endpoints for: - list departments and forms; -
list/create/update/archive saved files; - list/create/read/update/delete
records under a saved file; - FF 553--556 export to DOCX/PDF; - email
selected record or saved-file export; - view restricted audit history.

Use pagination, filtering, consistent JSON responses, centralized
errors, server-side validation, and tests. Do not return database
credentials or stack traces to the client.

## Export requirements

Use copies of the provided DOCX files as controlled templates: -
`FF553_Maintenance_Call.docx` - `FF554_Pending_Calls.docx` -
`FF555_Completed_Calls.docx` - `FF556_AMC_Records.docx`

Preserve header, revision/date, title, FF number, labels, table borders,
column order, margins, orientation, and page breaks as closely as
possible. For table forms, handle multiple pages and long values without
clipping. Only export the records belonging to the selected saved file.
Add export history. Compare generated files with the supplied originals
in Word or LibreOffice before claiming fidelity.

If the actual DOCX templates are not present in the repository, do not
fabricate official logos or claim exact reproduction. Create clearly
marked placeholder templates and document where the supplied originals
should be copied.

## Email requirements

Create an email service abstraction. In development, use a mock provider
or test mailbox. In production, require institution-approved sender
credentials in backend environment/secret management. Validate
recipients, log success/failure, provide controlled retry, and never put
mail credentials in the Vue app.

## Identity/integration requirements

Build a `DemoIdentityProvider` for local development, clearly labelled
as demo-only. Do not present it as secure production authentication. Add
an interface for an approved institutional identity provider, but leave
real EduCampus SSO integration unimplemented until official
documentation and permission are available. Do not store EduCampus
passwords or use browser cookies to impersonate users.

## Build order

1.  Inspect the repository and identify existing Vue/backend conventions
    before changing files.
2.  Scaffold frontend/backend and verify both start locally.
3.  Build UI with mock data to validate department → form → saved-file
    workflow.
4.  Implement MySQL schema and seed data.
5.  Connect API and remove mock data from normal application flow.
6.  Add form-specific create/edit pages and record filtering.
7.  Add audit logging and file-isolation tests.
8.  Add DOCX exports and compare against templates.
9.  Add PDF if supported.
10. Add email mock provider, then configurable approved provider.
11. Add comprehensive README, setup commands, `.env.example`, tests and
    troubleshooting.
12. Run the tests and fix errors before declaring completion.

## Required acceptance tests

-   Create two saved files for FF 553.
-   Add four records to the first and four different records to the
    second.
-   Open the first file and verify exactly its four records appear.
-   Edit a record in the second file and verify the first file is
    unchanged.
-   Refresh/restart and verify records persist in MySQL.
-   Export each file and verify its document contains only that file's
    records.
-   Verify FF 554/555/556 columns and template labels.
-   Verify unauthorized file/department access is rejected by the
    backend.
-   Verify invalid email and mail-provider failure are handled and
    logged.
-   Verify empty state, long text, pagination, and multi-page exports.

## Required final deliverables

At completion, provide: 1. Working frontend and backend source code. 2.
Database schema/migrations and safe synthetic seed data. 3. `README.md`
with exact setup/run/test commands. 4. `TECHNOLOGY_STACK.md`. 5.
`docs/API_SPEC.md`. 6. `docs/SECURITY.md`. 7.
`docs/TEMPLATE_TEST_CHECKLIST.md`. 8. DOCX templates or a clear list of
which approved source templates must be copied into `templates/`. 9. A
summary of completed features, tests actually run, and remaining
blockers (especially official EduCampus integration). Do not say a
feature is complete unless it is implemented and tested.
