// VALIDATE: Tests for OM1 simulator functionality

import { OM1Simulator } from '../backend/simulator/om1-simulator';
import { Database } from '../backend/db/schema';

describe('OM1 Simulator', () => {
  let db: Database;
  let simulator: OM1Simulator;

  beforeAll(async () => {
    db = new Database(':memory:');
    simulator = new OM1Simulator(db);
  });

  afterAll(async () => {
    await db.close();
  });

  test('should create simulator instance', () => {
    expect(simulator).toBeDefined();
  });

  test('should get robot position', () => {
    const position = simulator.getPosition();
    expect(position).toBeDefined();
    expect(position.x).toBeDefined();
    expect(position.y).toBeDefined();
    expect(position.z).toBeDefined();
  });

  test('should get robot battery level', () => {
    const battery = simulator.getBattery();
    expect(battery).toBeGreaterThanOrEqual(0);
    expect(battery).toBeLessThanOrEqual(100);
  });

  test('should navigate robot', async () => {
    const result = await simulator.navigateTo('zone-a', { x: -3, y: 0, z: -3 });
    expect(result).toBeDefined();
    expect(result.success).toBeDefined();
  });

  test('should capture image', async () => {
    const image = await simulator.captureImage();
    expect(image).toBeDefined();
    expect(image.width).toBe(1280);
    expect(image.height).toBe(720);
    expect(image.data).toBeDefined();
  });

  test('should scan environment', async () => {
    const objects = await simulator.scanEnvironment();
    expect(Array.isArray(objects)).toBe(true);
  });

  test('should execute remediation', async () => {
    // Trigger incident first
    simulator.triggerIncident('overheating', 'rack-3');
    
    const result = await simulator.executeRemediation('reset_cooling', { rack_id: 'rack-3' });
    expect(typeof result).toBe('boolean');
  });
});

