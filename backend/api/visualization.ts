// VALIDATE: API endpoints for visualization data (camera feed, scene state)

import { Router, Request, Response } from 'express';
import { OM1Simulator } from '../simulator/om1-simulator';

export function createVisualizationRouter(simulator: OM1Simulator): Router {
  const router = Router();

  // Get camera feed (latest image)
  router.get('/camera', async (_req: Request, res: Response) => {
    try {
      const image = await simulator.captureImage();
      const base64 = image.data.toString('base64');
      res.json({
        image: `data:image/png;base64,${base64}`,
        timestamp: image.timestamp,
        width: image.width,
        height: image.height
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Get scene state (racks, equipment status)
  router.get('/scene', async (_req: Request, res: Response) => {
    try {
      const scene = simulator.getSceneManager();
      const racks = scene.getAllRacks();
      const activeIncidents = scene.getActiveIncidents();

      res.json({
        racks,
        active_incidents: activeIncidents,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Get recognized objects from current view
  router.get('/objects', async (_req: Request, res: Response) => {
    try {
      const objects = await simulator.scanEnvironment();
      res.json({ objects, timestamp: new Date().toISOString() });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  return router;
}

