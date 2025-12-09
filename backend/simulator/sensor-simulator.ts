// VALIDATE: Simulates robot sensors (RGB camera, depth sensor, object recognition)
// Generates realistic sensor data based on robot position and scene state

import { Vector3 } from './physics';

// Canvas is optional - will use fallback if not available
let createCanvas: any = null;

try {
  const canvasModule = require('canvas');
  createCanvas = canvasModule.createCanvas;
} catch (error) {
  console.warn('Canvas module not available - image generation will be limited');
}

export interface ImageData {
  width: number;
  height: number;
  data: Buffer; // PNG encoded image
  timestamp: string;
}

export interface DepthData {
  width: number;
  height: number;
  distances: number[][]; // Distance in meters for each pixel
  timestamp: string;
}

export interface RecognizedObject {
  type: 'led' | 'gauge' | 'qr_code' | 'switch' | 'cable' | 'rack';
  position: { x: number; y: number }; // Pixel coordinates
  confidence: number;
  metadata?: {
    color?: string;
    value?: number;
    text?: string;
    status?: string;
  };
}

export class SensorSimulator {
  private cameraWidth: number = 1280;
  private cameraHeight: number = 720;
  private cameraFOV: number = 60; // degrees
  private depthRange: { min: number; max: number } = { min: 0.1, max: 10.0 };

  // Scene state - tracks what's visible in the environment
  private sceneState: Map<string, {
    position: Vector3;
    type: string;
    properties: Record<string, any>;
  }> = new Map();

  constructor() {
    this.initializeSceneState();
  }

  private initializeSceneState(): void {
    // Rack 3 with red LED (overheating scenario)
    this.sceneState.set('rack-3-led', {
      position: { x: -1, y: 1.5, z: -3 },
      type: 'led',
      properties: { color: 'red', status: 'on' }
    });

    // Gauges on racks
    for (let i = 1; i <= 5; i++) {
      this.sceneState.set(`rack-${i}-gauge`, {
        position: { x: -5 + (i <= 3 ? (i - 1) * 2 : (i - 4) * 2), y: 1.2, z: (i <= 3 ? -3 : 3) },
        type: 'gauge',
        properties: { value: i === 2 ? 95 : 45, unit: 'percent' }
      });
    }

    // QR codes on equipment
    this.sceneState.set('rack-4-qr', {
      position: { x: -3, y: 0.8, z: 3 },
      type: 'qr_code',
      properties: { text: 'NODE-B-SERVICE-001', status: 'online' }
    });

    // Network switches
    this.sceneState.set('switch-1', {
      position: { x: 2, y: 1.0, z: -2 },
      type: 'switch',
      properties: { status: 'normal', latency: 50 }
    });
  }

  updateSceneState(id: string, properties: Record<string, any>): void {
    const existing = this.sceneState.get(id);
    if (existing) {
      existing.properties = { ...existing.properties, ...properties };
    }
  }

  // Generate RGB camera image from robot's perspective
  async captureImage(
    robotPosition: Vector3,
    robotRotation: Vector3,
    focusArea?: { center: Vector3; radius: number }
  ): Promise<ImageData> {
    // Fallback if canvas is not available
    if (!createCanvas) {
      // Return a minimal placeholder image
      const placeholder = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      );
      return {
        width: this.cameraWidth,
        height: this.cameraHeight,
        data: placeholder,
        timestamp: new Date().toISOString()
      };
    }

    const canvas = createCanvas(this.cameraWidth, this.cameraHeight);
    const ctx = canvas.getContext('2d');

    // Background (dark server room)
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, this.cameraWidth, this.cameraHeight);

    // Draw visible objects
    const visibleObjects = this.getVisibleObjects(robotPosition, robotRotation, focusArea);
    
    for (const obj of visibleObjects) {
      this.drawObject(ctx, obj, robotPosition, robotRotation);
    }

    // Add noise/sensor artifacts
    this.addSensorNoise(ctx);

    const buffer = canvas.toBuffer('image/png');

    return {
      width: this.cameraWidth,
      height: this.cameraHeight,
      data: buffer,
      timestamp: new Date().toISOString()
    };
  }

  // Generate depth map
  generateDepthData(
    robotPosition: Vector3,
    robotRotation: Vector3
  ): DepthData {
    const width = 640; // Lower resolution for depth
    const height = 480;
    const distances: number[][] = [];

    for (let y = 0; y < height; y++) {
      distances[y] = [];
      for (let x = 0; x < width; x++) {
        // Calculate ray direction
        const fovRad = (this.cameraFOV * Math.PI) / 180;
        const aspect = width / height;
        const px = ((x / width) * 2 - 1) * Math.tan(fovRad / 2) * aspect;
        const py = ((y / height) * 2 - 1) * Math.tan(fovRad / 2);

        // Rotate ray by robot rotation
        const rayDir = this.rotateVector({ x: px, y: py, z: 1 }, robotRotation);
        
        // Raycast to find distance
        const distance = this.raycast(robotPosition, rayDir);
        distances[y][x] = Math.max(this.depthRange.min, Math.min(this.depthRange.max, distance));
      }
    }

    return {
      width,
      height,
      distances,
      timestamp: new Date().toISOString()
    };
  }

  // Recognize objects in image
  recognizeObjects(
    _imageData: ImageData,
    robotPosition: Vector3,
    robotRotation: Vector3
  ): RecognizedObject[] {
    const recognized: RecognizedObject[] = [];
    const visibleObjects = this.getVisibleObjects(robotPosition, robotRotation);

    for (const obj of visibleObjects) {
      const screenPos = this.worldToScreen(obj.position, robotPosition, robotRotation);
      if (screenPos.x >= 0 && screenPos.x < this.cameraWidth &&
          screenPos.y >= 0 && screenPos.y < this.cameraHeight) {
        
        let type: RecognizedObject['type'] = 'rack';
        if (obj.type === 'led') type = 'led';
        else if (obj.type === 'gauge') type = 'gauge';
        else if (obj.type === 'qr_code') type = 'qr_code';
        else if (obj.type === 'switch') type = 'switch';
        else if (obj.type === 'cable') type = 'cable';

        recognized.push({
          type,
          position: screenPos,
          confidence: 0.85 + Math.random() * 0.1,
          metadata: obj.properties
        });
      }
    }

    return recognized;
  }

  private getVisibleObjects(
    robotPosition: Vector3,
    robotRotation: Vector3,
    focusArea?: { center: Vector3; radius: number }
  ): Array<{ position: Vector3; type: string; properties: Record<string, any> }> {
    const visible: Array<{ position: Vector3; type: string; properties: Record<string, any> }> = [];

    for (const [_id, obj] of this.sceneState.entries()) {
      // Check if object is in focus area
      if (focusArea) {
        const dist = this.distance(obj.position, focusArea.center);
        if (dist > focusArea.radius) continue;
      }

      // Check if object is in camera FOV
      const toObject = {
        x: obj.position.x - robotPosition.x,
        y: obj.position.y - robotPosition.y,
        z: obj.position.z - robotPosition.z
      };
      const distance = Math.sqrt(toObject.x ** 2 + toObject.y ** 2 + toObject.z ** 2);
      if (distance > 10) continue; // Too far

      // Check angle
      const forward = this.rotateVector({ x: 0, y: 0, z: 1 }, robotRotation);
      const dot = (toObject.x * forward.x + toObject.y * forward.y + toObject.z * forward.z) / distance;
      const angle = Math.acos(Math.max(-1, Math.min(1, dot))) * (180 / Math.PI);
      
      if (angle < this.cameraFOV / 2) {
        visible.push(obj);
      }
    }

    return visible;
  }

  private drawObject(
    ctx: any,
    obj: { position: Vector3; type: string; properties: Record<string, any> },
    robotPosition: Vector3,
    robotRotation: Vector3
  ): void {
    const screenPos = this.worldToScreen(obj.position, robotPosition, robotRotation);
    
    if (obj.type === 'led') {
      const color = obj.properties.color || 'green';
      ctx.fillStyle = color === 'red' ? '#ff0000' : color === 'yellow' ? '#ffff00' : '#00ff00';
      ctx.beginPath();
      ctx.arc(screenPos.x, screenPos.y, 15, 0, Math.PI * 2);
      ctx.fill();
      // Add glow effect
      ctx.shadowBlur = 20;
      ctx.shadowColor = ctx.fillStyle;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (obj.type === 'gauge') {
      ctx.fillStyle = '#333';
      ctx.fillRect(screenPos.x - 30, screenPos.y - 30, 60, 60);
      ctx.fillStyle = '#fff';
      ctx.font = '12px Arial';
      ctx.fillText(`${obj.properties.value}%`, screenPos.x - 15, screenPos.y + 5);
    } else if (obj.type === 'qr_code') {
      ctx.fillStyle = '#000';
      ctx.fillRect(screenPos.x - 40, screenPos.y - 40, 80, 80);
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.fillText(obj.properties.text || 'QR', screenPos.x - 35, screenPos.y);
    } else if (obj.type === 'switch') {
      ctx.fillStyle = obj.properties.status === 'normal' ? '#00ff00' : '#ff0000';
      ctx.fillRect(screenPos.x - 20, screenPos.y - 20, 40, 40);
    }
  }

  private worldToScreen(worldPos: Vector3, robotPos: Vector3, robotRot: Vector3): { x: number; y: number } {
    // Transform world position to camera space
    const relative = {
      x: worldPos.x - robotPos.x,
      y: worldPos.y - robotPos.y,
      z: worldPos.z - robotPos.z
    };

    // Rotate by inverse of robot rotation
    const rotated = this.rotateVector(relative, {
      x: -robotRot.x,
      y: -robotRot.y,
      z: -robotRot.z
    });

    // Project to screen
    if (rotated.z <= 0) return { x: -1000, y: -1000 }; // Behind camera

    const fovRad = (this.cameraFOV * Math.PI) / 180;
    const fx = this.cameraWidth / (2 * Math.tan(fovRad / 2));
    const fy = this.cameraHeight / (2 * Math.tan(fovRad / 2));

    const x = (rotated.x / rotated.z) * fx + this.cameraWidth / 2;
    const y = -(rotated.y / rotated.z) * fy + this.cameraHeight / 2;

    return { x, y };
  }

  private rotateVector(v: Vector3, rotation: Vector3): Vector3 {
    // Simple rotation (Y-axis only for now)
    const cosY = Math.cos(rotation.y);
    const sinY = Math.sin(rotation.y);
    
    return {
      x: v.x * cosY - v.z * sinY,
      y: v.y,
      z: v.x * sinY + v.z * cosY
    };
  }

  private raycast(origin: Vector3, _direction: Vector3): number {
    // Simplified raycast - check distance to nearest obstacle
    let minDist = this.depthRange.max;
    
    for (const obj of this.sceneState.values()) {
      const toObj = {
        x: obj.position.x - origin.x,
        y: obj.position.y - origin.y,
        z: obj.position.z - origin.z
      };
      const dist = Math.sqrt(toObj.x ** 2 + toObj.y ** 2 + toObj.z ** 2);
      if (dist < minDist) {
        minDist = dist;
      }
    }

    return minDist;
  }

  private distance(a: Vector3, b: Vector3): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  private addSensorNoise(ctx: any): void {
    // Add slight noise to simulate real camera
    if (!ctx.getImageData) return; // Skip if canvas not available
    const imageData = ctx.getImageData(0, 0, this.cameraWidth, this.cameraHeight);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 10;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
    }
    
    ctx.putImageData(imageData, 0, 0);
  }
}

