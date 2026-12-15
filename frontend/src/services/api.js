import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

export const api = {
  getHealth: () => client.get('/health').then(r => r.data),

  // Departments & Forms
  getDepartments: () => client.get('/departments').then(r => r.data),
  getDocumentsByDepartment: (deptId) => client.get(`/departments/${deptId}/documents`).then(r => r.data),

  // Unified Integrated Word Document Editor (All 18 ISO Forms)
  getAllDocuments: () => client.get('/documents').then(r => r.data),
  getDocumentById: (docId) => client.get(`/documents/${docId}`).then(r => r.data),
  updateDocument: (docId, data) => client.put(`/documents/${docId}`, data).then(r => r.data),
  getDocumentAuditLogs: (docId) => client.get(`/documents/${docId}/audit`).then(r => r.data),

  async downloadDocumentDocx(docId, fallbackFilename = 'ISO_Document.docx') {
    const response = await client.get(`/documents/${docId}/export/docx`, {
      responseType: 'blob',
      params: { t: Date.now() }
    });

    const contentType = response.headers['content-type'] || '';
    if (contentType.includes('application/json')) {
      const text = await response.data.text();
      let msg = 'DOCX export failed';
      try {
        msg = JSON.parse(text).error || msg;
      } catch (_) {}
      throw new Error(msg);
    }

    let filename = fallbackFilename;
    const disposition = response.headers['content-disposition'];
    if (disposition) {
      const match = /filename="?([^";]+)"?/i.exec(disposition);
      if (match && match[1]) filename = match[1];
    }

    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
};
