// VALIDATE: API endpoints for robot status and control

import { Router, Request, Response } from 'express';
import { Database } from '../db/schema';
import { OM1Simulator } from '../simulator/om1-simulator';

export function createRobotStatusRouter(db: Database, simulator: OM1Simulator): Router {
  const router = Router();

  // Get robot status
  router.get('/status', async (_req: Request, res: Response) => {
    try {
      const robotState = await db.getRobotState();
      if (!robotState) {
        return res.status(404).json({ error: 'Robot state not found' });
      }
      res.json(robotState);
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get robot position
  router.get('/position', async (_req: Request, res: Response) => {
    try {
      const position = simulator.getPosition();
      const rotation = simulator.getRotation();
      res.json({ position, rotation });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Get robot battery
  router.get('/battery', async (_req: Request, res: Response) => {
    try {
      const battery = simulator.getBattery();
      res.json({ battery_level: battery });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Charge battery
  router.post('/charge', async (_req: Request, res: Response) => {
    try {
      const success = await simulator.chargeBattery();
      res.json({ success, message: success ? 'Charging initiated' : 'Failed to charge' });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  return router;
}

