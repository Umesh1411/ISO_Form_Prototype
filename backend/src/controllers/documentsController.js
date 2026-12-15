import { db } from '../config/db.js';
import { generateDocx } from '../services/docxService.js';
import { logAudit, getAuditLogs } from '../services/auditService.js';

function hydrateDoc(row) {
  if (!row) return null;
  let content = row.content;
  if (!content && typeof row.content_json === 'string') {
    try {
      content = JSON.parse(row.content_json);
    } catch (_) {
      content = {};
    }
  }
  return {
    ...row,
    has_hierarchy: Boolean(row.has_hierarchy),
    content: content || {}
  };
}

export async function getDepartments(req, res) {
  try {
    const [rows] = await db.query('SELECT * FROM departments');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getAllDocuments(req, res) {
  try {
    const [rows] = await db.query('SELECT * FROM iso_documents');
    res.json({ success: true, data: rows.map(hydrateDoc) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getDocumentsByDepartment(req, res) {
  try {
    const { departmentId } = req.params;
    const [rows] = await db.query('SELECT * FROM iso_documents WHERE department_id = ?', [departmentId]);
    res.json({ success: true, data: rows.map(hydrateDoc) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getDocumentById(req, res) {
  try {
    const { docId } = req.params;
    const [rows] = await db.query('SELECT * FROM iso_documents WHERE id = ?', [docId]);
    if (!rows.length) {
      return res.status(404).json({ success: false, error: 'ISO document not found' });
    }
    res.json({ success: true, data: hydrateDoc(rows[0]) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function updateDocument(req, res) {
  try {
    const { docId } = req.params;
    const [rows] = await db.query('SELECT * FROM iso_documents WHERE id = ?', [docId]);
    if (!rows.length) {
      return res.status(404).json({ success: false, error: 'ISO document not found' });
    }

    const existing = hydrateDoc(rows[0]);
    const nextTitle = req.body.title ?? existing.title;
    const nextContent = req.body.content ?? existing.content;
    const nextStage = nextContent?.workflow_stage || existing.workflow_stage || 'DRAFT';
    const updatedBy = req.user?.name || 'Prof. Vijay Marathe';

    await db.execute(
      'UPDATE iso_documents SET title = ?, workflow_stage = ?, content_json = ?, updated_by = ? WHERE id = ?',
      [nextTitle, nextStage, JSON.stringify(nextContent), updatedBy, docId]
    );

    await logAudit({
      documentId: docId,
      departmentId: existing.department_id,
      action: 'UPDATE_DOCUMENT',
      performedBy: updatedBy,
      details: `Saved Word document edits for ${existing.form_number} (${nextTitle})`
    });

    const [updatedRows] = await db.query('SELECT * FROM iso_documents WHERE id = ?', [docId]);
    res.json({ success: true, data: hydrateDoc(updatedRows[0]), message: 'Document saved successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function exportDocumentDocx(req, res) {
  try {
    const { docId } = req.params;
    const [rows] = await db.query('SELECT * FROM iso_documents WHERE id = ?', [docId]);
    if (!rows.length) {
      return res.status(404).json({ success: false, error: 'ISO document not found' });
    }

    const doc = hydrateDoc(rows[0]);
    const records = Array.isArray(doc.content?.records) ? doc.content.records : [doc.content];

    const docxBuffer = await generateDocx({
      formDefinition: { id: doc.id, form_number: doc.form_number, title: doc.title },
      savedFile: {
        file_name: doc.title,
        period_label: doc.content?.financial_year || doc.content?.month_year || '2026-2027',
        ...doc.content
      },
      records
    });

    const filename = `${doc.form_number.replace(/\s+/g, '_')}_${doc.department_id.toUpperCase()}.docx`;

    await logAudit({
      documentId: docId,
      departmentId: doc.department_id,
      action: 'EXPORT_DOCX',
      performedBy: req.user?.name || 'Prof. Vijay Marathe',
      details: `Exported exact-template DOCX: ${filename}`
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(docxBuffer);
  } catch (err) {
    console.error('DOCX Export error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function getDocumentAuditLogs(req, res) {
  try {
    const { docId } = req.params;
    const logs = await getAuditLogs(docId);
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}
