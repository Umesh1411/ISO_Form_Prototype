import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'educampus_iso',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let activeEngine = 'none'; // 'mysql' | 'embedded'
let pool = null;

const fallbackDataPath = path.resolve(__dirname, '../../data/embedded_db.json');
const canonicalSeedPath = path.resolve(__dirname, '../../../database/seeds/documents_seed.json');

function loadCanonicalSeed() {
  const raw = fs.readFileSync(canonicalSeedPath, 'utf8');
  return JSON.parse(raw);
}

class EmbeddedStore {
  constructor() {
    this.data = {
      departments: [],
      form_definitions: [],
      iso_documents: [],
      audit_logs: []
    };
    this.load();
  }

  load() {
    try {
      const dir = path.dirname(fallbackDataPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(fallbackDataPath)) {
        const parsed = JSON.parse(fs.readFileSync(fallbackDataPath, 'utf8'));
        if (Array.isArray(parsed.iso_documents) && parsed.iso_documents.length >= 18) {
          this.data = parsed;
          return;
        }
      }
      this.seedInitial();
    } catch (err) {
      console.warn('Resetting embedded DB to canonical seed:', err.message);
      this.seedInitial();
    }
  }

  save() {
    try {
      const dir = path.dirname(fallbackDataPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(fallbackDataPath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Error saving embedded DB:', err.message);
    }
  }

  seedInitial() {
    const seed = loadCanonicalSeed();
    const now = new Date().toISOString();
    this.data = {
      departments: seed.departments.map(d => ({ ...d, active: d.active ? 1 : 0, created_at: now })),
      form_definitions: seed.documents.map(doc => ({
        id: doc.id,
        department_id: doc.department_id,
        form_number: doc.form_number,
        title: doc.title,
        revision_info: doc.revision_info,
        category: doc.category,
        description: doc.description,
        template_filename: doc.template_filename,
        orientation: doc.orientation || 'portrait',
        has_hierarchy: doc.has_hierarchy ? 1 : 0,
        created_at: now
      })),
      iso_documents: seed.documents.map(doc => ({
        ...doc,
        workflow_stage: doc.content?.workflow_stage || 'DRAFT',
        updated_by: 'Prof. Vijay Marathe',
        updated_at: now
      })),
      audit_logs: [
        {
          id: 'audit-init-001',
          document_id: 'ff-401',
          department_id: 'civil',
          action: 'SYSTEM_INIT',
          performed_by: 'System Seed',
          details: 'Initialized 3 active departments and 18 ISO forms for Option 2 integrated Word editing.',
          ip_address: '127.0.0.1',
          created_at: now
        }
      ]
    };
    this.save();
  }
}

const embedded = new EmbeddedStore();

export async function initDatabase() {
  try {
    console.log(`Connecting to MySQL database at ${dbConfig.host}:${dbConfig.port}...`);
    const rootConn = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password
    });
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\`;`);
    await rootConn.end();

    pool = mysql.createPool(dbConfig);
    const [test] = await pool.query('SELECT 1 as connected');
    if (test && test[0]?.connected === 1) {
      activeEngine = 'mysql';
      console.log('✓ Connected to MySQL 8.x database:', dbConfig.database);
      await runMysqlMigrations(pool);
      return { engine: 'mysql' };
    }
  } catch (err) {
    console.warn(`⚠ MySQL unavailable (${err.code || err.message}); activating Embedded Persistent JSON DB.`);
    activeEngine = 'embedded';
    return { engine: 'embedded', warning: err.message };
  }
}

async function runMysqlMigrations(pool) {
  try {
    const migrationPath = path.resolve(__dirname, '../../../database/migrations/001_initial_schema.sql');
    if (fs.existsSync(migrationPath)) {
      const sql = fs.readFileSync(migrationPath, 'utf8');
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const statement of statements) {
        await pool.query(statement);
      }
    }
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM iso_documents');
    if ((rows[0]?.count || 0) === 0) {
      const seedPath = path.resolve(__dirname, '../../../database/seeds/001_initial_seeds.sql');
      if (fs.existsSync(seedPath)) {
        const seedSql = fs.readFileSync(seedPath, 'utf8');
        const seedStmts = seedSql.split(';').map(s => s.trim()).filter(Boolean);
        for (const s of seedStmts) {
          await pool.query(s);
        }
      }
    }
  } catch (mErr) {
    console.warn('Notice during MySQL migration/seed:', mErr.message);
  }
}

export function getEngine() {
  return activeEngine;
}

export const db = {
  getEngine: () => activeEngine,
  store: embedded,

  async query(sql, params = []) {
    if (activeEngine === 'mysql' && pool) {
      return pool.query(sql, params);
    }
    return embeddedQuery(sql, params);
  },

  async execute(sql, params = []) {
    if (activeEngine === 'mysql' && pool) {
      return pool.execute(sql, params);
    }
    return embeddedQuery(sql, params);
  }
};

function normalizeRow(doc) {
  if (!doc) return doc;
  if (typeof doc.content_json === 'string' && !doc.content) {
    try {
      return { ...doc, content: JSON.parse(doc.content_json) };
    } catch (_) {
      return { ...doc, content: {} };
    }
  }
  return doc;
}

function embeddedQuery(sql, params = []) {
  const norm = sql.trim().toLowerCase();

  if (norm.startsWith('select')) {
    if (norm.includes('from departments')) {
      return [embedded.data.departments];
    }
    if (norm.includes('from iso_documents')) {
      if (norm.includes('where department_id =')) {
        const docs = embedded.data.iso_documents.filter(d => d.department_id === params[0]).map(normalizeRow);
        return [docs];
      }
      if (norm.includes('where id =')) {
        const doc = embedded.data.iso_documents.find(d => d.id === params[0]);
        return [doc ? [normalizeRow(doc)] : []];
      }
      return [embedded.data.iso_documents.map(normalizeRow)];
    }
    if (norm.includes('from form_definitions')) {
      if (norm.includes('department_id')) {
        return [embedded.data.form_definitions.filter(f => f.department_id === params[0])];
      }
      if (norm.includes('id =')) {
        const form = embedded.data.form_definitions.find(f => f.id === params[0]);
        return [form ? [form] : []];
      }
      return [embedded.data.form_definitions];
    }
    if (norm.includes('from audit_logs')) {
      let logs = embedded.data.audit_logs;
      if (params[0]) logs = logs.filter(l => l.document_id === params[0]);
      logs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return [logs];
    }
  }

  if (norm.startsWith('update iso_documents')) {
    const [title, workflow_stage, content_json, updated_by, id] = params;
    const doc = embedded.data.iso_documents.find(d => d.id === id);
    if (!doc) return [{ affectedRows: 0 }];
    if (title !== undefined && title !== null) doc.title = title;
    if (workflow_stage !== undefined && workflow_stage !== null) doc.workflow_stage = workflow_stage;
    if (content_json !== undefined && content_json !== null) {
      doc.content = typeof content_json === 'string' ? JSON.parse(content_json) : content_json;
    }
    doc.updated_by = updated_by || doc.updated_by;
    doc.updated_at = new Date().toISOString();
    embedded.save();
    return [{ affectedRows: 1 }];
  }

  if (norm.startsWith('insert into audit_logs')) {
    const [id, document_id, department_id, action, performed_by, details, ip_address] = params;
    embedded.data.audit_logs.unshift({
      id,
      document_id,
      department_id,
      action,
      performed_by,
      details,
      ip_address,
      created_at: new Date().toISOString()
    });
    embedded.save();
    return [{ insertId: id, affectedRows: 1 }];
  }

  return [[]];
}
