// VALIDATE: Manages the virtual environment state (racks, equipment, incidents)
// Tracks infrastructure health, LED states, service status, etc.

import { Vector3 } from './physics';

export interface Zone {
  id: string;
  name: string;
  bounds: { min: Vector3; max: Vector3 };
  racks: string[];
}

export interface RackState {
  id: string;
  zone: string;
  position: Vector3;
  led_color: 'green' | 'yellow' | 'red' | 'off';
  temperature: number; // Celsius
  memory_usage?: number; // Percent
  service_status?: 'online' | 'offline' | 'degraded';
  qr_code?: string;
  network_latency?: number; // ms
}

export interface IncidentState {
  id: string;
  type: string;
  location: string;
  active: boolean;
  resolved: boolean;
  affected_equipment: string[];
}

export class SceneManager {
  private zones: Map<string, Zone> = new Map();
  private racks: Map<string, RackState> = new Map();
  private incidents: Map<string, IncidentState> = new Map();

  constructor() {
    this.initializeZones();
    this.initializeRacks();
  }

  private initializeZones(): void {
    this.zones.set('zone-a', {
      id: 'zone-a',
      name: 'Zone A',
      bounds: {
        min: { x: -6, y: 0, z: -5 },
        max: { x: 2, y: 3, z: 0 }
      },
      racks: ['rack-1', 'rack-2', 'rack-3']
    });

    this.zones.set('zone-b', {
      id: 'zone-b',
      name: 'Zone B',
      bounds: {
        min: { x: -6, y: 0, z: 0 },
        max: { x: 2, y: 3, z: 5 }
      },
      racks: ['rack-4', 'rack-5']
    });

    this.zones.set('battery-station', {
      id: 'battery-station',
      name: 'Battery Station',
      bounds: {
        min: { x: -1, y: 0, z: -1 },
        max: { x: 1, y: 1, z: 1 }
      },
      racks: []
    });
  }

  private initializeRacks(): void {
    // Zone A racks
    for (let i = 1; i <= 3; i++) {
      this.racks.set(`rack-${i}`, {
        id: `rack-${i}`,
        zone: 'zone-a',
        position: { x: -5 + (i - 1) * 2, y: 0, z: -3 },
        led_color: i === 3 ? 'red' : 'green', // Rack 3 starts with red LED
        temperature: i === 3 ? 85 : 25,
        memory_usage: i === 2 ? 95 : 45,
        service_status: 'online',
        network_latency: 50
      });
    }

    // Zone B racks
    for (let i = 4; i <= 5; i++) {
      this.racks.set(`rack-${i}`, {
        id: `rack-${i}`,
        zone: 'zone-b',
        position: { x: -5 + (i - 4) * 2, y: 0, z: 3 },
        led_color: 'green',
        temperature: 25,
        memory_usage: 45,
        service_status: i === 4 ? 'online' : 'offline',
        qr_code: i === 4 ? 'NODE-B-SERVICE-001' : undefined,
        network_latency: i === 5 ? 500 : 50
      });
    }
  }

  getZone(id: string): Zone | undefined {
    return this.zones.get(id);
  }

  getZoneByLocation(position: Vector3): Zone | undefined {
    for (const zone of this.zones.values()) {
      if (position.x >= zone.bounds.min.x && position.x <= zone.bounds.max.x &&
          position.y >= zone.bounds.min.y && position.y <= zone.bounds.max.y &&
          position.z >= zone.bounds.min.z && position.z <= zone.bounds.max.z) {
        return zone;
      }
    }
    return undefined;
  }

  getRack(id: string): RackState | undefined {
    return this.racks.get(id);
  }

  getAllRacks(): RackState[] {
    return Array.from(this.racks.values());
  }

  updateRack(id: string, updates: Partial<RackState>): void {
    const rack = this.racks.get(id);
    if (rack) {
      this.racks.set(id, { ...rack, ...updates });
    }
  }

  // Scenario 1: Overheating LED Alert
  triggerOverheatingAlert(rackId: string = 'rack-3'): void {
    const rack = this.racks.get(rackId);
    if (rack) {
      this.updateRack(rackId, {
        led_color: 'red',
        temperature: 85
      });
      this.createIncident({
        id: `incident-overheat-${Date.now()}`,
        type: 'overheating',
        location: rackId,
        active: true,
        resolved: false,
        affected_equipment: [rackId]
      });
    }
  }

  // Scenario 2: High Memory
  triggerHighMemoryAlert(rackId: string = 'rack-2'): void {
    const rack = this.racks.get(rackId);
    if (rack) {
      this.updateRack(rackId, {
        memory_usage: 95
      });
      this.createIncident({
        id: `incident-memory-${Date.now()}`,
        type: 'high_memory',
        location: rackId,
        active: true,
        resolved: false,
        affected_equipment: [rackId]
      });
    }
  }

  // Scenario 3: Offline Service
  triggerOfflineServiceAlert(rackId: string = 'rack-5'): void {
    const rack = this.racks.get(rackId);
    if (rack) {
      this.updateRack(rackId, {
        service_status: 'offline'
      });
      this.createIncident({
        id: `incident-offline-${Date.now()}`,
        type: 'offline_service',
        location: rackId,
        active: true,
        resolved: false,
        affected_equipment: [rackId]
      });
    }
  }

  // Scenario 4: Battery Low (handled by robot state, not scene)
  // Scenario 5: Network Anomaly
  triggerNetworkAnomaly(rackId: string = 'rack-5'): void {
    const rack = this.racks.get(rackId);
    if (rack) {
      this.updateRack(rackId, {
        network_latency: 500,
        led_color: 'yellow'
      });
      this.createIncident({
        id: `incident-network-${Date.now()}`,
        type: 'network_anomaly',
        location: rackId,
        active: true,
        resolved: false,
        affected_equipment: [rackId]
      });
    }
  }

  // Remediation actions
  resetCooling(rackId: string): boolean {
    const rack = this.racks.get(rackId);
    if (rack && rack.led_color === 'red') {
      this.updateRack(rackId, {
        led_color: 'green',
        temperature: 25
      });
      this.resolveIncident(rackId, 'overheating');
      return true;
    }
    return false;
  }

  restartService(rackId: string): boolean {
    const rack = this.racks.get(rackId);
    if (rack) {
      this.updateRack(rackId, {
        memory_usage: 30,
        service_status: 'online'
      });
      this.resolveIncident(rackId, 'high_memory');
      return true;
    }
    return false;
  }

  verifyCableConnection(rackId: string): boolean {
    const rack = this.racks.get(rackId);
    if (rack && rack.service_status === 'offline') {
      // Simulate cable check - if QR code is readable, cable is connected
      if (rack.qr_code) {
        this.updateRack(rackId, {
          service_status: 'online'
        });
        this.resolveIncident(rackId, 'offline_service');
        return true;
      }
    }
    return false;
  }

  resetNetworkSwitch(rackId: string): boolean {
    const rack = this.racks.get(rackId);
    if (rack && rack.network_latency && rack.network_latency > 200) {
      this.updateRack(rackId, {
        network_latency: 50,
        led_color: 'green'
      });
      this.resolveIncident(rackId, 'network_anomaly');
      return true;
    }
    return false;
  }

  private createIncident(incident: IncidentState): void {
    this.incidents.set(incident.id, incident);
  }

  private resolveIncident(location: string, type: string): void {
    for (const incident of this.incidents.values()) {
      if (incident.location === location && incident.type === type && incident.active) {
        incident.active = false;
        incident.resolved = true;
      }
    }
  }

  getActiveIncidents(): IncidentState[] {
    return Array.from(this.incidents.values()).filter(i => i.active && !i.resolved);
  }

  getIncident(id: string): IncidentState | undefined {
    return this.incidents.get(id);
  }
}

