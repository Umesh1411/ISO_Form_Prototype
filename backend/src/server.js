import app from './app.js';
import { initDatabase, getEngine } from './config/db.js';

const PORT = parseInt(process.env.PORT || '5000', 10);

async function startServer() {
  try {
    const dbStatus = await initDatabase();
    app.listen(PORT, () => {
      console.log('========================================================');
      console.log(`🚀 EduCampus ISO Forms Backend API running on port ${PORT}`);
      console.log(`   Database Engine: [${getEngine().toUpperCase()}]`);
      console.log(`   Demo Identity: Active (Prof. Vijay Marathe)`);
      console.log(`   Health Check: http://localhost:${PORT}/api/health`);
      console.log('========================================================');
    });
  } catch (err) {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  }
}

startServer();
