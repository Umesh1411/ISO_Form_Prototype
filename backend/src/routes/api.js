import { Router } from 'express';
import {
  getDepartments,
  getAllDocuments,
  getDocumentsByDepartment,
  getDocumentById,
  updateDocument,
  exportDocumentDocx,
  getDocumentAuditLogs
} from '../controllers/documentsController.js';
import { demoIdentityMiddleware, enforceDepartmentAccess } from '../middleware/authMiddleware.js';

const router = Router();
router.use(demoIdentityMiddleware);

// Departments & Forms
router.get('/departments', getDepartments);
router.get('/departments/:departmentId/documents', enforceDepartmentAccess(), getDocumentsByDepartment);
router.get('/departments/:departmentId/forms', enforceDepartmentAccess(), getDocumentsByDepartment);

// Unified Option 2 Integrated Word Document Endpoints (All 18 ISO Forms)
router.get('/documents', getAllDocuments);
router.get('/documents/:docId', getDocumentById);
router.put('/documents/:docId', updateDocument);
router.get('/documents/:docId/export/docx', exportDocumentDocx);
router.get('/documents/:docId/audit', getDocumentAuditLogs);

// Backward-compatible civil route aliases
router.get('/civil/documents', (req, res) => {
  req.params.departmentId = 'civil';
  return getDocumentsByDepartment(req, res);
});
router.get('/civil/documents/:docId', getDocumentById);
router.put('/civil/documents/:docId', updateDocument);
router.get('/civil/documents/:docId/export/docx', exportDocumentDocx);

export default router;
