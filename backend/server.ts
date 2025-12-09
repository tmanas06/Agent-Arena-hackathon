// VALIDATE: Main Express server with WebSocket support for real-time updates

import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { Database } from './db/schema';
import { OM1Simulator } from './simulator/om1-simulator';
import { ADKTSAgent } from './agent/adk-ts-agent';
import { createIncidentsRouter } from './api/incidents';
import { createRobotStatusRouter } from './api/robot-status';
import { createVisualizationRouter } from './api/visualization';
import { createBlockchainRouter } from './api/blockchain';
import path from 'path';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;
const WS_PORT = process.env.WS_PORT ? parseInt(process.env.WS_PORT) : 8080;

async function main() {
  // Initialize database
  const db = new Database();

  // Initialize simulator
  const simulator = new OM1Simulator(db);

  // Initialize agent
  const agent = new ADKTSAgent(db, simulator);

  // Create Express app
  const app = express();
  app.use(cors());
  app.use(express.json());

  // API routes
  app.use('/api/incidents', createIncidentsRouter(db, agent, simulator));
  app.use('/api/robot', createRobotStatusRouter(db, simulator));
  app.use('/api/visualization', createVisualizationRouter(simulator));
  app.use('/api/blockchain', createBlockchainRouter());

  // Serve report files
  app.use('/reports', express.static(path.join(process.cwd(), 'data', 'reports')));

  // Root endpoint
  app.get('/', (_req, res) => {
    res.json({ 
      message: 'Autonomous Field Engineer API',
      version: '1.0.0',
      endpoints: {
        health: '/health',
        incidents: '/api/incidents',
        robot: '/api/robot',
        visualization: '/api/visualization'
      },
      frontend: 'http://localhost:3001'
    });
  });

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Serve frontend (in production)
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../frontend')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, '../frontend/index.html'));
    });
  }

  // Create HTTP server
  const server = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ port: WS_PORT });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');

    // Send periodic updates
    const interval = setInterval(async () => {
      try {
        const robotState = await db.getRobotState();
        const scene = simulator.getSceneManager();
        const activeIncidents = scene.getActiveIncidents();

        ws.send(JSON.stringify({
          type: 'update',
          robot: robotState,
          active_incidents: activeIncidents.length,
          timestamp: new Date().toISOString()
        }));
      } catch (error) {
        console.error('WebSocket update error:', error);
      }
    }, 1000); // Update every second

    ws.on('close', () => {
      clearInterval(interval);
      console.log('WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clearInterval(interval);
    });
  });

  // Start server
  server.listen(PORT, () => {
    console.log(`\n🚀 Autonomous Field Engineer Server`);
    console.log(`   HTTP API: http://localhost:${PORT}`);
    console.log(`   WebSocket: ws://localhost:${WS_PORT}`);
    console.log(`   Health: http://localhost:${PORT}/health\n`);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    wss.close();
    server.close();
    await db.close();
    process.exit(0);
  });
}

main().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

