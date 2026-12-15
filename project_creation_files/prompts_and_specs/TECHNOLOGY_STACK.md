# Technology Stack File — EduCampus Form Automation

## 1. Frontend Architecture
- **Framework**: [Vue 3](https://vuejs.org/) (Composition API, `<script setup>`)
- **Build Tool**: [Vite 5](https://vitejs.dev/)
- **Routing**: [Vue Router 4](https://router.vuejs.org/) (HTML5 History Mode)
- **HTTP Client**: [Axios](https://axios-http.com/)
- **Styling**: Custom EduCampus Design System (Inter typography, CSS variables, responsive desktop-first layout matching institutional student portal screenshot)
- **Iconography**: Clean SVG icons inspired by EduCampus portal (4G speed indicator, user avatar monogram, notification badges, feedback actions)

## 2. Backend Architecture
- **Runtime**: Node.js LTS (v22.x)
- **Framework**: [Express.js](https://expressjs.com/) (Modular REST API)
- **Database Engine Support**:
  - Primary: **MySQL 8.x** via `mysql2/promise` with migration & seed automation
  - Development Sandbox: **Embedded JSON/SQL Adapter** (guarantees zero-friction local development even before institutional DB credentials are configured)
- **Document Generation**:
  - Word (.docx): `docx` & `docxtemplater` for pixel-accurate original institutional templates
  - PDF (.pdf): `pdfkit` & `pdfkit-table` with auto-fitting landscape tables
- **Email Service**: `nodemailer` with built-in Mock Provider for sandbox testing and configurable SMTP for institutional mail relays
- **Security & Middleware**: Custom Demo Identity Provider, Department barrier middleware, CORS, and centralized error handling

## 3. Storage & Schema
- Normalized relational schema in `database/migrations/001_initial_schema.sql`
- High-fidelity synthetic test dataset in `database/seeds/001_initial_seeds.sql`
- Server-side foreign key constraints and cascade deletion for `saved_files` → `maintenance_calls` / `amc_records`

## 4. Testing & Quality Assurance
- Automated Unit & Integration Tests using Node.js native test runner (`node:test`, `supertest`)
- Verified File Isolation, Cross-File Spoof Protection, Export Document Generation, and Mock Email Delivery
