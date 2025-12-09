// VALIDATE: Main OM1 robot simulator - handles navigation, movement, sensor access
// Provides API for agent to control robot and get sensor data

import { PhysicsEngine, Vector3 } from './physics';
import { SensorSimulator, ImageData, DepthData, RecognizedObject } from './sensor-simulator';

// Re-export for use in other modules
export type { RecognizedObject } from './sensor-simulator';
import { SceneManager, RackState } from './scene-manager';
import { Database, RobotState } from '../db/schema';

export interface NavigationResult {
  success: boolean;
  final_position: Vector3;
  path_taken: Vector3[];
  error?: string;
}

export interface SensorReading {
  type: 'camera' | 'depth' | 'temperature' | 'battery';
  data: any;
  timestamp: string;
}

export class OM1Simulator {
  private physics: PhysicsEngine;
  private sensors: SensorSimulator;
  private scene: SceneManager;
  private db: Database;

  private robotPosition: Vector3 = { x: 0, y: 0, z: 0 };
  private robotRotation: Vector3 = { x: 0, y: 0, z: 0 };
  private robotBattery: number = 100;
  private robotStatus: RobotState['status'] = 'idle';
  private currentZone: string = 'Zone A';

  // Navigation speed constant (not currently used in simplified simulation)
  // private navigationSpeed: number = 0.5; // m/s

  constructor(db: Database) {
    this.physics = new PhysicsEngine({ width: 10, height: 3, depth: 10 });
    this.sensors = new SensorSimulator();
    this.scene = new SceneManager();
    this.db = db;

    // Sync scene state with sensor simulator
    this.syncSceneToSensors();
  }

  private syncSceneToSensors(): void {
    // Update sensor simulator with current scene state
    for (const rack of this.scene.getAllRacks()) {
      if (rack.led_color === 'red') {
        this.sensors.updateSceneState(`rack-3-led`, {
          color: 'red',
          status: 'on'
        });
      }
      if (rack.memory_usage !== undefined) {
        this.sensors.updateSceneState(`rack-${rack.id.split('-')[1]}-gauge`, {
          value: rack.memory_usage,
          unit: 'percent'
        });
      }
    }
  }

  // Navigation commands
  async navigateTo(_zone: string, targetLocation: Vector3): Promise<NavigationResult> {
    if (this.robotBattery < 10) {
      return {
        success: false,
        final_position: this.robotPosition,
        path_taken: [],
        error: 'Battery too low for navigation'
      };
    }

    this.robotStatus = 'navigating';
    await this.db.updateRobotState({ status: this.robotStatus });

    // Find path
    const path = this.physics.findPath(this.robotPosition, targetLocation);
    if (!path || path.length === 0) {
      this.robotStatus = 'idle';
      await this.db.updateRobotState({ status: this.robotStatus });
      return {
        success: false,
        final_position: this.robotPosition,
        path_taken: [],
        error: 'No valid path found'
      };
    }

    // Execute path
    const pathTaken: Vector3[] = [this.robotPosition];
    for (let i = 1; i < path.length; i++) {
      const next = path[i];
      const distance = this.distance(this.robotPosition, next);

      // Simulate movement (in real implementation, this would be async with delays)
      this.robotPosition = { ...next };
      pathTaken.push(this.robotPosition);

      // Consume battery
      this.robotBattery = Math.max(0, this.robotBattery - (distance * 0.1));
      if (this.robotBattery <= 0) {
        this.robotStatus = 'error';
        await this.db.updateRobotState({
          position: this.robotPosition,
          battery_level: this.robotBattery,
          status: this.robotStatus
        });
        return {
          success: false,
          final_position: this.robotPosition,
          path_taken: pathTaken,
          error: 'Battery depleted during navigation'
        };
      }

      // Update zone
      const zone = this.scene.getZoneByLocation(this.robotPosition);
      if (zone) {
        this.currentZone = zone.name;
      }
    }

    this.robotStatus = 'idle';
    await this.db.updateRobotState({
      position: this.robotPosition,
      rotation: this.robotRotation,
      battery_level: this.robotBattery,
      current_zone: this.currentZone,
      status: this.robotStatus
    });

    return {
      success: true,
      final_position: this.robotPosition,
      path_taken: pathTaken
    };
  }

  async rotateTo(targetRotation: Vector3): Promise<boolean> {
    this.robotRotation = { ...targetRotation };
    await this.db.updateRobotState({ rotation: this.robotRotation });
    return true;
  }

  async scanEnvironment(): Promise<RecognizedObject[]> {
    this.robotStatus = 'scanning';
    await this.db.updateRobotState({ status: this.robotStatus });

    const image = await this.captureImage();
    const recognized = this.sensors.recognizeObjects(image, this.robotPosition, this.robotRotation);

    this.robotStatus = 'idle';
    await this.db.updateRobotState({ status: this.robotStatus });

    return recognized;
  }

  // Sensor access
  async captureImage(focusArea?: { center: Vector3; radius: number }): Promise<ImageData> {
    return await this.sensors.captureImage(this.robotPosition, this.robotRotation, focusArea);
  }

  async getDepthData(): Promise<DepthData> {
    return this.sensors.generateDepthData(this.robotPosition, this.robotRotation);
  }

  async getSensorData(sensorType: 'camera' | 'depth' | 'temperature' | 'battery'): Promise<SensorReading> {
    switch (sensorType) {
      case 'camera':
        const image = await this.captureImage();
        return {
          type: 'camera',
          data: image,
          timestamp: image.timestamp
        };
      case 'depth':
        const depth = await this.getDepthData();
        return {
          type: 'depth',
          data: depth,
          timestamp: depth.timestamp
        };
      case 'temperature':
        // Get temperature from nearby rack
        const nearbyRack = this.findNearestRack();
        return {
          type: 'temperature',
          data: nearbyRack ? nearbyRack.temperature : 25,
          timestamp: new Date().toISOString()
        };
      case 'battery':
        return {
          type: 'battery',
          data: this.robotBattery,
          timestamp: new Date().toISOString()
        };
      default:
        throw new Error(`Unknown sensor type: ${sensorType}`);
    }
  }

  // Robot control
  async chargeBattery(): Promise<boolean> {
    if (this.currentZone !== 'Battery Station') {
      // Navigate to charging station first
      const chargePos = { x: 0, y: 0, z: 0 };
      const navResult = await this.navigateTo('battery-station', chargePos);
      if (!navResult.success) {
        return false;
      }
    }

    this.robotStatus = 'charging';
    await this.db.updateRobotState({ status: this.robotStatus });

    // Simulate charging
    this.robotBattery = 100;
    await this.db.updateRobotState({ battery_level: this.robotBattery, status: 'idle' });

    return true;
  }

  // Remediation actions
  async executeRemediation(action: string, parameters: Record<string, any>): Promise<boolean> {
    this.robotStatus = 'executing';
    await this.db.updateRobotState({ status: this.robotStatus });

    let success = false;

    switch (action) {
      case 'reset_cooling':
        success = this.scene.resetCooling(parameters.rack_id || 'rack-3');
        break;
      case 'restart_service':
        success = this.scene.restartService(parameters.rack_id || 'rack-2');
        break;
      case 'verify_cable':
        success = this.scene.verifyCableConnection(parameters.rack_id || 'rack-5');
        break;
      case 'reset_network':
        success = this.scene.resetNetworkSwitch(parameters.rack_id || 'rack-5');
        break;
      default:
        console.warn(`Unknown remediation action: ${action}`);
    }

    if (success) {
      this.syncSceneToSensors();
    }

    this.robotStatus = 'idle';
    await this.db.updateRobotState({ status: this.robotStatus });

    return success;
  }

  // State queries
  getPosition(): Vector3 {
    return { ...this.robotPosition };
  }

  getRotation(): Vector3 {
    return { ...this.robotRotation };
  }

  getBattery(): number {
    return this.robotBattery;
  }

  getStatus(): RobotState['status'] {
    return this.robotStatus;
  }

  getCurrentZone(): string {
    return this.currentZone;
  }

  getSceneManager(): SceneManager {
    return this.scene;
  }

  // Helper methods
  private findNearestRack(): RackState | undefined {
    let nearest: RackState | undefined;
    let minDist = Infinity;

    for (const rack of this.scene.getAllRacks()) {
      const dist = this.distance(this.robotPosition, rack.position);
      if (dist < minDist) {
        minDist = dist;
        nearest = rack;
      }
    }

    return nearest;
  }

  private distance(a: Vector3, b: Vector3): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // Trigger incidents
  triggerIncident(type: string, location?: string): void {
    switch (type) {
      case 'overheating':
        this.scene.triggerOverheatingAlert(location as any);
        break;
      case 'high_memory':
        this.scene.triggerHighMemoryAlert(location as any);
        break;
      case 'offline_service':
        this.scene.triggerOfflineServiceAlert(location as any);
        break;
      case 'network_anomaly':
        this.scene.triggerNetworkAnomaly(location as any);
        break;
      default:
        console.warn(`Unknown incident type: ${type}`);
    }
    this.syncSceneToSensors();
  }
}

