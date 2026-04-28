const express = require('express');
const path = require('path');
const fs = require('fs');
const routes = require('./routes');
const scheduler = require('./scheduler');

const PORT = Number(process.env.PORT) || 4317;
const HOST = '127.0.0.1';

const app = express();
app.use(express.json());

// Allow the dev frontend (vite on 5173) to reach the API
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use('/api', routes);

const distDir = path.join(__dirname, '..', 'web', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send('warmup-scheduler API. Run `npm run dev:web` for the UI on :5173.');
  });
}

scheduler.rebuildAll();

app.listen(PORT, HOST, () => {
  console.log(`[warmup-scheduler] listening on http://${HOST}:${PORT}`);
});
