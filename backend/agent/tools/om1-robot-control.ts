// VALIDATE: Tool for agent to control OM1 robot - navigation, image capture, sensor access
// Provides high-level interface for robot operations

import { OM1Simulator, NavigationResult, SensorReading, RecognizedObject } from '../../simulator/om1-simulator';
import { Vector3 } from '../../simulator/physics';

export interface RobotControlTool {
  navigate(zone: string, targetLocation: { x: number; y: number; z: number }): Promise<NavigationResult>;
  captureImage(focusArea?: { center: { x: number; y: number; z: number }; radius: number }): Promise<{ success: boolean; image_data: string; timestamp: string }>;
  getSensorData(sensorType: 'camera' | 'depth' | 'temperature' | 'battery'): Promise<SensorReading>;
  scanEnvironment(): Promise<RecognizedObject[]>;
  rotateTo(rotation: { x: number; y: number; z: number }): Promise<boolean>;
  getRobotStatus(): Promise<{ position: Vector3; battery: number; zone: string; status: string }>;
  chargeBattery(): Promise<boolean>;
}

export class OM1RobotControl implements RobotControlTool {
  constructor(private simulator: OM1Simulator) {}

  async navigate(zone: string, targetLocation: { x: number; y: number; z: number }): Promise<NavigationResult> {
    try {
      const result = await this.simulator.navigateTo(zone, targetLocation);
      return result;
    } catch (error) {
      return {
        success: false,
        final_position: this.simulator.getPosition(),
        path_taken: [],
        error: error instanceof Error ? error.message : 'Unknown navigation error'
      };
    }
  }

  async captureImage(focusArea?: { center: { x: number; y: number; z: number }; radius: number }): Promise<{ success: boolean; image_data: string; timestamp: string }> {
    try {
      const focus = focusArea ? {
        center: focusArea.center as Vector3,
        radius: focusArea.radius
      } : undefined;

      const image = await this.simulator.captureImage(focus);
      
      // Convert buffer to base64
      const base64 = image.data.toString('base64');
      
      return {
        success: true,
        image_data: `data:image/png;base64,${base64}`,
        timestamp: image.timestamp
      };
    } catch (error) {
      return {
        success: false,
        image_data: '',
        timestamp: new Date().toISOString()
      };
    }
  }

  async getSensorData(sensorType: 'camera' | 'depth' | 'temperature' | 'battery'): Promise<SensorReading> {
    try {
      return await this.simulator.getSensorData(sensorType);
    } catch (error) {
      throw new Error(`Failed to get sensor data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async scanEnvironment(): Promise<RecognizedObject[]> {
    try {
      return await this.simulator.scanEnvironment();
    } catch (error) {
      console.error('Scan environment error:', error);
      return [];
    }
  }

  async rotateTo(rotation: { x: number; y: number; z: number }): Promise<boolean> {
    try {
      return await this.simulator.rotateTo(rotation as Vector3);
    } catch (error) {
      console.error('Rotate error:', error);
      return false;
    }
  }

  async getRobotStatus(): Promise<{ position: Vector3; battery: number; zone: string; status: string }> {
    return {
      position: this.simulator.getPosition(),
      battery: this.simulator.getBattery(),
      zone: this.simulator.getCurrentZone(),
      status: this.simulator.getStatus()
    };
  }

  async chargeBattery(): Promise<boolean> {
    try {
      return await this.simulator.chargeBattery();
    } catch (error) {
      console.error('Charge battery error:', error);
      return false;
    }
  }
}

