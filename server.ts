import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import type {Response} from 'express';
import {controlTower, InvalidFlightException} from './src/server/atc.ts';
import type {TowerSnapshot} from './src/types/atc.ts';

const PORT = 3000;
const TICK_INTERVAL_MS = 2000;

const app = express();
app.use(express.json({limit: '16kb'}));

const sseClients = new Set<Response>();
let simulationTimer: ReturnType<typeof setInterval> | null = null;

function broadcastSnapshot(snapshot: TowerSnapshot): void {
  const payload = `data: ${JSON.stringify(snapshot)}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }
}

function syncSimulationLoop(): void {
  const config = controlTower.getConfig();
  if (config.isRunning && simulationTimer === null) {
    simulationTimer = setInterval(() => {
      try {
        const snapshot = controlTower.tick();
        broadcastSnapshot(snapshot);
      } catch (err) {
        console.error('Simulation tick failed:', err);
      }
    }, TICK_INTERVAL_MS);
  } else if (!config.isRunning && simulationTimer !== null) {
    clearInterval(simulationTimer);
    simulationTimer = null;
  }
}

app.get('/api/tower', (_req, res) => {
  res.json(controlTower.getSnapshot());
});

app.get('/api/tower/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  sseClients.add(res);
  res.write(`data: ${JSON.stringify(controlTower.getSnapshot())}\n\n`);

  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

app.get('/api/flights', (req, res) => {
  const status =
    typeof req.query.status === 'string' ? req.query.status : undefined;
  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const rawLimit =
    typeof req.query.limit === 'string' ? Number(req.query.limit) : 100;
  const limit = Number.isFinite(rawLimit) ? rawLimit : 100;

  res.json({
    flights: controlTower.queryFlights({status, query, limit}),
  });
});

app.get('/api/messages', (req, res) => {
  const severity =
    typeof req.query.severity === 'string' ? req.query.severity : undefined;
  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const rawLimit =
    typeof req.query.limit === 'string' ? Number(req.query.limit) : 200;
  const limit = Number.isFinite(rawLimit) ? rawLimit : 200;

  res.json({
    messages: controlTower.queryMessages({severity, query, limit}),
  });
});

app.post('/api/flights', (req, res) => {
  try {
    const body = req.body ?? {};
    const flight = controlTower.addFlight({
      flightNumber: body.flightNumber,
      airline: body.airline,
      flightType: body.flightType,
      operation: body.operation,
      fuel: body.fuel,
      details: body.details,
    });
    const snapshot = controlTower.getSnapshot();
    broadcastSnapshot(snapshot);
    res.status(201).json({flight, snapshot});
  } catch (err) {
    if (err instanceof InvalidFlightException) {
      res.status(400).json({error: err.message});
      return;
    }
    console.error('Error adding flight:', err);
    res.status(500).json({error: 'Unable to process flight request.'});
  }
});

app.delete('/api/flights/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({error: 'Invalid flight ID.'});
    return;
  }
  try {
    const snapshot = controlTower.cancelQueuedFlight(id);
    broadcastSnapshot(snapshot);
    res.json({snapshot});
  } catch (err) {
    if (err instanceof InvalidFlightException) {
      res.status(400).json({error: err.message});
      return;
    }
    console.error('Error deleting flight:', err);
    res.status(500).json({error: 'Unable to withdraw flight request.'});
  }
});

app.post('/api/simulation/start', (_req, res) => {
  const snapshot = controlTower.setRunning(true);
  syncSimulationLoop();
  broadcastSnapshot(snapshot);
  res.json({snapshot});
});

app.post('/api/simulation/pause', (_req, res) => {
  const snapshot = controlTower.setRunning(false);
  syncSimulationLoop();
  broadcastSnapshot(snapshot);
  res.json({snapshot});
});

app.post('/api/simulation/tick', (_req, res) => {
  const snapshot = controlTower.tick();
  broadcastSnapshot(snapshot);
  res.json({snapshot});
});

app.post('/api/simulation/sample', (_req, res) => {
  try {
    const snapshot = controlTower.loadSampleTraffic();
    broadcastSnapshot(snapshot);
    res.json({snapshot});
  } catch (err) {
    if (err instanceof InvalidFlightException) {
      res.status(400).json({error: err.message});
      return;
    }
    console.error('Error loading sample traffic:', err);
    res.status(500).json({error: 'Unable to load sample flights.'});
  }
});

app.post('/api/simulation/reset', (_req, res) => {
  const snapshot = controlTower.resetTower();
  syncSimulationLoop();
  broadcastSnapshot(snapshot);
  res.json({snapshot});
});

app.patch('/api/tower/config', (req, res) => {
  const runwayCount = Number(req.body?.runwayCount);
  try {
    const snapshot = controlTower.setRunwayCount(runwayCount);
    broadcastSnapshot(snapshot);
    res.json({snapshot});
  } catch (err) {
    if (err instanceof InvalidFlightException) {
      res.status(400).json({error: err.message});
      return;
    }
    console.error('Error updating tower config:', err);
    res.status(500).json({error: 'Unable to update runway configuration.'});
  }
});

async function startServer(): Promise<void> {
  syncSimulationLoop();

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian ATC server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Meridian ATC server:', err);
  process.exit(1);
});
