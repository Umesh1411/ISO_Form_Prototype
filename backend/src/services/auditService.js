import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/db.js';

export async function logAudit({
  documentId,
  departmentId = null,
  action,
  performedBy = 'Prof. Vijay Marathe',
  details = '',
  ipAddress = '127.0.0.1'
}) {
  try {
    const id = `aud-${uuidv4().slice(0, 8)}`;
    await db.execute(
      'INSERT INTO audit_logs (id, document_id, department_id, action, performed_by, details, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, documentId, departmentId, action, performedBy, details, ipAddress]
    );
  } catch (err) {
    console.error('Audit logging failed:', err.message);
  }
}

export async function getAuditLogs(documentId) {
  const [rows] = await db.query(
    'SELECT * FROM audit_logs WHERE document_id = ? ORDER BY created_at DESC',
    [documentId]
  );
  return rows;
}
