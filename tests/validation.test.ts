// VALIDATE: Validation tests for data integrity and constraints

import { Database } from '../backend/db/schema';

describe('Validation Tests', () => {
  let db: Database;

  beforeAll(async () => {
    db = new Database(':memory:');
  });

  afterAll(async () => {
    await db.close();
  });

  test('should create incident with valid data', async () => {
    const incidentId = await db.createIncident({
      type: 'overheating',
      severity: 'high',
      location: 'rack-3',
      description: 'Test incident',
      status: 'open'
    });

    expect(incidentId).toBeDefined();
    expect(typeof incidentId).toBe('string');

    const incident = await db.getIncident(incidentId);
    expect(incident).toBeDefined();
    expect(incident!.type).toBe('overheating');
    expect(incident!.severity).toBe('high');
  });

  test('should update incident status', async () => {
    const incidentId = await db.createIncident({
      type: 'test',
      severity: 'low',
      location: 'rack-1',
      description: 'Test',
      status: 'open'
    });

    await db.updateIncident(incidentId, { status: 'resolved' });

    const incident = await db.getIncident(incidentId);
    expect(incident!.status).toBe('resolved');
  });

  test('should log execution', async () => {
    const incidentId = await db.createIncident({
      type: 'test',
      severity: 'low',
      location: 'rack-1',
      description: 'Test',
      status: 'open'
    });

    const execId = await db.logExecution({
      incident_id: incidentId,
      stage: 'planning',
      action: 'test action',
      result: 'test result',
      confidence: 0.8
    });

    expect(execId).toBeDefined();

    const executions = await db.getExecutions(incidentId);
    expect(executions.length).toBe(1);
    expect(executions[0].stage).toBe('planning');
  });

  test('should get robot state', async () => {
    const state = await db.getRobotState();
    expect(state).toBeDefined();
    expect(state!.battery_level).toBeGreaterThanOrEqual(0);
    expect(state!.battery_level).toBeLessThanOrEqual(100);
  });
});

