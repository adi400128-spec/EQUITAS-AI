import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { calculateFairnessMetrics, detectSensitiveAttributes } from './src/lib/fairness.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.post('/api/analyze-bias', async (req, res) => {
    try {
      const { data, sensitiveAttribute, unprivilegedValue, privilegedValue, outcomeAttribute, favorableOutcome } = req.body;
      
      if (!data || !Array.isArray(data)) {
        return res.status(400).json({ error: 'Invalid data format' });
      }

      const detectedSensitive = detectSensitiveAttributes(data);
      
      let results = null;
      if (sensitiveAttribute && outcomeAttribute) {
        results = calculateFairnessMetrics(
          data,
          sensitiveAttribute,
          unprivilegedValue,
          privilegedValue,
          outcomeAttribute,
          favorableOutcome
        );
      }

      res.json({ 
        detectedSensitive,
        results,
        dataSummary: {
          totalRows: data.length,
          columns: Object.keys(data[0] || {})
        }
      });
    } catch (error) {
      console.error('Analysis error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
