// VALIDATE: API endpoints for incident management

import { Router, Request, Response } from 'express';
import { Database } from '../db/schema';
import { ADKTSAgent } from '../agent/adk-ts-agent';
import { OM1Simulator } from '../simulator/om1-simulator';
import { getBlockchainService } from '../web3/blockchain-service';

export function createIncidentsRouter(db: Database, agent: ADKTSAgent, simulator: OM1Simulator): Router {
  const router = Router();

  // Create new incident
  router.post('/', async (req: Request, res: Response) => {
    try {
      const { type, severity, location, description } = req.body;

      if (!type || !severity || !location || !description) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const incidentId = await db.createIncident({
        type,
        severity,
        location,
        description,
        status: 'open'
      });

      // Trigger incident in simulator if applicable
      if (type === 'overheating' || type === 'high_memory' || type === 'offline_service' || type === 'network_anomaly') {
        simulator.triggerIncident(type, location);
      }

      res.json({ incident_id: incidentId, status: 'created' });
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get incident
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const incident = await db.getIncident(req.params.id);
      if (!incident) {
        res.status(404).json({ error: 'Incident not found' });
        return;
      }
      res.json(incident);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Trigger agent investigation
  router.post('/:id/investigate', async (req: Request, res: Response) => {
    try {
      const incident = await db.getIncident(req.params.id);
      if (!incident) {
        res.status(404).json({ error: 'Incident not found' });
        return;
      }

      // Update status
      await db.updateIncident(req.params.id, { status: 'investigating' });

      // Start agent investigation (async)
      agent.handleIncident(req.params.id).catch(err => {
        console.error(`Agent investigation error for ${req.params.id}:`, err);
      });

      res.json({ status: 'investigation_started', incident_id: req.params.id });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Get incident executions
  router.get('/:id/executions', async (req: Request, res: Response) => {
    try {
      const executions = await db.getExecutions(req.params.id);
      res.json(executions);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // List all incidents
  router.get('/', async (_req: Request, res: Response) => {
    try {
      const incidents = await db.getAllIncidents();
      res.json(incidents);
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get report file path for an incident
  router.get('/:id/report', async (req: Request, res: Response) => {
    try {
      const fs = require('fs');
      const path = require('path');
      const reportsDir = path.join(process.cwd(), 'data', 'reports');
      
      if (!fs.existsSync(reportsDir)) {
        return res.status(404).json({ error: 'Reports directory not found' });
      }

      // Find report file matching incident ID
      const files = fs.readdirSync(reportsDir);
      const reportFile = files.find((file: string) => file.includes(req.params.id) && file.endsWith('.html'));
      
      if (!reportFile) {
        return res.status(404).json({ error: 'Report not found' });
      }

      const reportPath = path.join(reportsDir, reportFile);
      const reportUrl = `/api/incidents/${req.params.id}/report/file`;
      
      res.json({ 
        incident_id: req.params.id,
        report_path: reportPath,
        report_url: reportUrl,
        report_file: reportFile
      });
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Serve report file
  router.get('/:id/report/file', async (req: Request, res: Response) => {
    try {
      const fs = require('fs');
      const path = require('path');
      const reportsDir = path.join(process.cwd(), 'data', 'reports');
      
      const files = fs.readdirSync(reportsDir);
      const reportFile = files.find((file: string) => file.includes(req.params.id) && file.endsWith('.html'));
      
      if (!reportFile) {
        return res.status(404).json({ error: 'Report not found' });
      }

      const reportPath = path.join(reportsDir, reportFile);
      res.sendFile(path.resolve(reportPath));
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get incident from blockchain
  router.get('/blockchain/:id', async (req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      if (!blockchainService.isBlockchainConnected()) {
        return res.status(503).json({ error: 'Blockchain not connected' });
      }

      const incident = await blockchainService.getIncident(req.params.id);
      res.json(incident);
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // List all blockchain incidents
  router.get('/blockchain', async (_req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      if (!blockchainService.isBlockchainConnected()) {
        return res.status(503).json({ error: 'Blockchain not connected' });
      }

      const incidentIds = await blockchainService.getAllIncidentIds();
      const incidents = await Promise.all(
        incidentIds.map(id => blockchainService.getIncident(id).catch(() => null))
      );
      
      res.json(incidents.filter(i => i !== null));
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Verify incident integrity
  router.post('/verify', async (req: Request, res: Response) => {
    try {
      const { incidentId, hash } = req.body;
      if (!incidentId || !hash) {
        return res.status(400).json({ error: 'Missing incidentId or hash' });
      }

      const blockchainService = getBlockchainService();
      if (!blockchainService.isBlockchainConnected()) {
        return res.status(503).json({ error: 'Blockchain not connected' });
      }

      const isValid = await blockchainService.verifyIncidentHash(incidentId, hash);
      res.json({ valid: isValid, incidentId, hash });
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  return router;
}

