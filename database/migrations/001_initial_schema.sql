-- EduCampus ISO Forms Unified Schema (MySQL 8.x & H2 Compatible)
-- Hierarchy: Department -> Official ISO Form -> Integrated Word Document Canvas -> Audit Trail

CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(20) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS form_definitions (
  id VARCHAR(50) PRIMARY KEY,
  department_id VARCHAR(50) NOT NULL,
  form_number VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  revision_info VARCHAR(120),
  category VARCHAR(100) NOT NULL,
  description TEXT,
  template_filename VARCHAR(120) NOT NULL,
  orientation VARCHAR(20) DEFAULT 'portrait',
  has_hierarchy TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  INDEX idx_form_dept (department_id)
);

CREATE TABLE IF NOT EXISTS iso_documents (
  id VARCHAR(50) PRIMARY KEY,
  department_id VARCHAR(50) NOT NULL,
  form_number VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  revision_info VARCHAR(120),
  category VARCHAR(100),
  template_filename VARCHAR(120) NOT NULL,
  orientation VARCHAR(20) DEFAULT 'portrait',
  has_hierarchy TINYINT(1) DEFAULT 0,
  workflow_stage VARCHAR(50) DEFAULT 'DRAFT',
  content_json LONGTEXT NOT NULL,
  updated_by VARCHAR(120) DEFAULT 'Prof. Vijay Marathe',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  FOREIGN KEY (id) REFERENCES form_definitions(id) ON DELETE CASCADE,
  INDEX idx_doc_dept (department_id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  document_id VARCHAR(50) NOT NULL,
  department_id VARCHAR(50),
  action VARCHAR(60) NOT NULL,
  performed_by VARCHAR(120) NOT NULL,
  details TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (document_id) REFERENCES iso_documents(id) ON DELETE CASCADE,
  INDEX idx_audit_doc (document_id)
);
