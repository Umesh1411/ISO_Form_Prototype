# Security & Architectural Boundaries — EduCampus ISO Prototype

## 1. Identity & Credentials Policy
- **No Credential Harvesting**: The prototype does not request, store, or proxy production faculty or student passwords.
- **Demo Identity Provider**: For standalone development, a mock faculty context (`Prof. Vijay Marathe`) is supplied and tagged with `X-EduCampus-Auth-Mode: DEMO_STANDALONE`.
- **No Session Hijacking**: The application never extracts browser cookies or automates authenticated production EduCampus endpoints.
- **Future Production Integration**: Production deployment integrates strictly via institutional SSO (SAML 2.0 / OAuth 2.0 / OpenID Connect) or an institution-approved API gateway.

## 2. Role-Based Hierarchical Section Locking
- Hierarchical ISO forms (`FF 401`, `FF 402`, `FF 403`, `FF 560`, `FF 565`, `FF 571`) enforce strict stage-scoped desk access (`DRAFT` → `HOD_REVIEW` → `DIRECTOR_SANCTION` → `APPROVED`).
- Each desk can edit only its designated document section while prior and subsequent sections remain read-only.

## 3. Department & Document Validation
- Unknown department IDs or document IDs return `404 Not Found`.
- Export requests load templates strictly from a whitelisted `docId` → template path lookup table inside `docx_generator.py` (preventing path traversal).

## 4. Audit Logging
- Document updates (`UPDATE_DOCUMENT`) and Word document exports (`EXPORT_DOCX`) are recorded with timestamps, actor name, and summary details in `audit_logs`.
