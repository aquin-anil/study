import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import dotenv from 'dotenv';
import authAndUsersRouter from './src/server/routes/authAndUsers.ts';
import notesAndGroupsRouter from './src/server/routes/notesAndGroups.ts';
import communityAndToolsRouter from './src/server/routes/communityAndTools.ts';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', true);
  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true }));

  const uploadDir = path.resolve(process.cwd(), 'uploads');
  fs.mkdirSync(uploadDir, { recursive: true });

  // Safe file serving with strict path confinement
  app.get('/api/files/:filename', (req, res) => {
    const rawName = path.basename(String(req.params.filename || ''));
    const resolved = path.resolve(uploadDir, rawName);
    if (!resolved.startsWith(uploadDir + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File not found.' });
    }
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
    }
    return res.sendFile(resolved);
  });

  app.use('/api', authAndUsersRouter);
  app.use('/api', notesAndGroupsRouter);
  app.use('/api', communityAndToolsRouter);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Studora server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Studora server:', err);
  process.exit(1);
});
