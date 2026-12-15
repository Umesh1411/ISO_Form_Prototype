import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/api.js';

dotenv.config();

const app = express();

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-EduCampus-Auth-Mode']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    mode: 'DEMO_STANDALONE',
    workflowModel: 'OPTION_2_INTEGRATED_WORD_EDITOR',
    timestamp: new Date().toISOString(),
    institution: 'Vishwakarma Institute of Technology, Pune',
    activeDepartments: ['mechanical', 'civil', 'electrical'],
    totalForms: 18
  });
});

app.use('/api', apiRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

export default app;
