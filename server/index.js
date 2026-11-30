import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './db.js';

import authRouter from './routes/auth.js';
import salesRouter from './routes/sales.js';
import servicesRouter from './routes/services.js';
import employeesRouter from './routes/employees.js';
import expensesRouter from './routes/expenses.js';
import dashboardRouter from './routes/dashboard.js';
import reportsRouter from './routes/reports.js';
import auditRouter from './routes/audit.js';
import settingsRouter from './routes/settings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Global process error handlers to prevent termination on unhandled errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Middlewares
app.use(cors());
app.use(express.json());

// Serve static Logo directory
const logoDir = path.join(__dirname, '..', 'Logo');
app.use('/logo-assets', express.static(logoDir));

// Ensure Postgres state is loaded before handling API requests and flushed before sending JSON
app.use('/api', async (req, res, next) => {
  try {
    await db.ensureFresh();
  } catch (err) {
    return next(err);
  }
  const origJson = res.json.bind(res);
  res.json = async (body) => {
    await db.flush();
    return origJson(body);
  };
  next();
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/sales', salesRouter);
app.use('/api/services', servicesRouter);
app.use('/api/employees', employeesRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/audit', auditRouter);
app.use('/api/settings', settingsRouter);

// Serve client in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// Fallback for SPA routing
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  const indexPath = path.join(clientDist, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.json({ message: "Barber's Club API Server running. Open Vite frontend on port 5173." });
    }
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error occurred' });
});

if (!process.env.VERCEL) {
  const server = app.listen(PORT, () => {
    console.log(`💈 Barber's Club Server active on http://localhost:${PORT}`);
  });
  server.on('error', (err) => {
    console.error('Server error:', err);
  });
  server.on('close', () => {
    console.warn('Server closed');
  });
}

export default app;
