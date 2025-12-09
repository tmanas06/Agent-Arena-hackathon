// VALIDATE: Integration tests for full system workflow

import { Database } from '../backend/db/schema';
import { OM1Simulator } from '../backend/simulator/om1-simulator';
import { ADKTSAgent } from '../backend/agent/adk-ts-agent';

describe('Integration Tests', () => {
  let db: Database;
  let simulator: OM1Simulator;
  let agent: ADKTSAgent;

  beforeAll(async () => {
    db = new Database(':memory:');
    simulator = new OM1Simulator(db);
    agent = new ADKTSAgent(db, simulator);
  });

  afterAll(async () => {
    await db.close();
  });

  test('full incident resolution workflow', async () => {
    // Create incident
    const incidentId = await db.createIncident({
      type: 'overheating',
      severity: 'high',
      location: 'rack-3',
      description: 'Integration test incident',
      status: 'open'
    });

    // Trigger in simulator
    simulator.triggerIncident('overheating', 'rack-3');

    // Agent handles incident
    const result = await agent.handleIncident(incidentId);

    expect(result).toBeDefined();
    expect(result.success).toBeDefined();

    // Verify incident was updated
    const incident = await db.getIncident(incidentId);
    expect(incident).toBeDefined();
    expect(['resolved', 'failed', 'investigating', 'fixing', 'verifying']).toContain(incident!.status);

    // Verify executions were logged
    const executions = await db.getExecutions(incidentId);
    expect(executions.length).toBeGreaterThan(0);
  }, 60000); // 60 second timeout
});

