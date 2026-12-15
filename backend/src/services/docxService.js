import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function generateDocx({ formDefinition, savedFile, records }) {
  const formId = formDefinition.id;

  return new Promise((resolve, reject) => {
    try {
      const tempId = `docx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const jsonPath = path.join(os.tmpdir(), `${tempId}.json`);
      const outPath = path.join(os.tmpdir(), `${tempId}.docx`);

      const payload = {
        form_id: formId,
        saved_file: savedFile,
        records: records
      };

      fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2), 'utf8');

      const pythonScript = path.resolve(__dirname, 'docx_generator.py');

      execFile('python', [pythonScript, jsonPath, outPath], (err, stdout, stderr) => {
        if (err) {
          console.error('Python exact docx generator failed:', stderr || err.message);
          // Clean up jsonPath if exists
          try { fs.unlinkSync(jsonPath); } catch (_) {}
          return reject(new Error(`Failed to generate exact DOCX from official template: ${stderr || err.message}`));
        }

        try {
          const buffer = fs.readFileSync(outPath);
          // Clean up temp files
          try { fs.unlinkSync(jsonPath); } catch (_) {}
          try { fs.unlinkSync(outPath); } catch (_) {}
          resolve(buffer);
        } catch (readErr) {
          reject(readErr);
        }
      });
    } catch (e) {
      reject(e);
    }
  });
}
