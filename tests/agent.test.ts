// VALIDATE: Tests for ADK-TS agent functionality

import { ADKTSAgent } from '../backend/agent/adk-ts-agent';
import { Database } from '../backend/db/schema';
import { OM1Simulator } from '../backend/simulator/om1-simulator';

describe('ADK-TS Agent', () => {
  let db: Database;
  let simulator: OM1Simulator;
  let agent: ADKTSAgent;

  beforeAll(async () => {
    db = new Database(':memory:'); // In-memory database for tests
    simulator = new OM1Simulator(db);
    agent = new ADKTSAgent(db, simulator);
  });

  afterAll(async () => {
    await db.close();
  });

  test('should create agent instance', () => {
    expect(agent).toBeDefined();
  });

  test('should handle overheating incident', async () => {
    const incidentId = await db.createIncident({
      type: 'overheating',
      severity: 'high',
      location: 'rack-3',
      description: 'Test overheating incident',
      status: 'open'
    });

    const result = await agent.handleIncident(incidentId);

    expect(result).toBeDefined();
    expect(result.success).toBeDefined();
  }, 30000); // 30 second timeout

  test('should handle high memory incident', async () => {
    const incidentId = await db.createIncident({
      type: 'high_memory',
      severity: 'high',
      location: 'rack-2',
      description: 'Test high memory incident',
      status: 'open'
    });

    const result = await agent.handleIncident(incidentId);

    expect(result).toBeDefined();
  }, 30000);
});

