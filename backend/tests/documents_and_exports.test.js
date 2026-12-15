import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../src/app.js';
import { initDatabase } from '../src/config/db.js';

const ALL_FORM_IDS = [
  'ff-553', 'ff-554', 'ff-555', 'ff-556',
  'ff-401', 'ff-402', 'ff-403', 'ff-404', 'ff-405',
  'ff-551', 'ff-552', 'ff-558', 'ff-560', 'ff-565', 'ff-568', 'ff-569', 'ff-570', 'ff-571'
];

describe('EduCampus ISO Forms - Unified Option 2 Word Editor & Export Suite', () => {
  before(async () => {
    await initDatabase();
  });

  test('GET /api/health confirms unified Option 2 mode with 18 forms', async () => {
    const res = await request(app).get('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'healthy');
    assert.strictEqual(res.body.workflowModel, 'OPTION_2_INTEGRATED_WORD_EDITOR');
    assert.deepStrictEqual(res.body.activeDepartments, ['mechanical', 'civil', 'electrical']);
    assert.strictEqual(res.body.totalForms, 18);
  });

  test('All 3 departments are active and expose all 18 forms', async () => {
    const deptRes = await request(app).get('/api/departments');
    assert.strictEqual(deptRes.status, 200);
    assert.strictEqual(deptRes.body.data.length, 3);

    const mech = await request(app).get('/api/departments/mechanical/documents');
    const civil = await request(app).get('/api/departments/civil/documents');
    const elec = await request(app).get('/api/departments/electrical/documents');

    assert.strictEqual(mech.status, 200);
    assert.strictEqual(mech.body.data.length, 4);
    assert.strictEqual(civil.status, 200);
    assert.strictEqual(civil.body.data.length, 5);
    assert.strictEqual(elec.status, 200);
    assert.strictEqual(elec.body.data.length, 9);
  });

  test('Editing and saving a document persists updates and records audit log', async () => {
    const original = await request(app).get('/api/documents/ff-553');
    assert.strictEqual(original.status, 200);

    const updatedContent = {
      ...original.body.data.content,
      room_no: 'CAD Lab 999 (Test Verification)',
      problem_description: 'Verified inline Word canvas save before export'
    };

    const putRes = await request(app)
      .put('/api/documents/ff-553')
      .send({ content: updatedContent });
    assert.strictEqual(putRes.status, 200);
    assert.strictEqual(putRes.body.data.content.room_no, 'CAD Lab 999 (Test Verification)');

    const auditRes = await request(app).get('/api/documents/ff-553/audit');
    assert.strictEqual(auditRes.status, 200);
    assert.ok(auditRes.body.data.some(a => a.action === 'UPDATE_DOCUMENT'));
  });

  test('Exact DOCX export succeeds for every single one of the 18 forms', async () => {
    for (const docId of ALL_FORM_IDS) {
      const res = await request(app)
        .get(`/api/documents/${docId}/export/docx`)
        .buffer(true)
        .parse((resStream, callback) => {
          const chunks = [];
          resStream.on('data', c => chunks.push(c));
          resStream.on('end', () => callback(null, Buffer.concat(chunks)));
        });

      assert.strictEqual(res.status, 200, `${docId} export should return 200`);
      assert.strictEqual(
        res.headers['content-type'],
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        `${docId} should have DOCX content-type`
      );
      assert.ok(res.body.length > 5000, `${docId} DOCX buffer should not be empty`);
      assert.strictEqual(res.body.slice(0, 2).toString('utf8'), 'PK', `${docId} must be a valid OOXML zip archive`);
    }
  });
});
