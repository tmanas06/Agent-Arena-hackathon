// VALIDATE: Tool to fetch infrastructure metrics (CPU, memory, network, service status)
// Simulates metrics API that agent can query

import { SceneManager } from '../../simulator/scene-manager';

export interface MetricData {
  service_id: string;
  metric_type: string;
  value: number;
  unit: string;
  timestamp: string;
  status: 'normal' | 'warning' | 'critical';
}

export interface MetricsAPITool {
  fetchMetrics(serviceId: string, metricType: string): Promise<MetricData | null>;
  getAllMetrics(serviceId: string): Promise<MetricData[]>;
  checkServiceStatus(serviceId: string): Promise<'online' | 'offline' | 'degraded'>;
}

export class MetricsAPI implements MetricsAPITool {
  constructor(private sceneManager: SceneManager) {}

  async fetchMetrics(serviceId: string, metricType: string): Promise<MetricData | null> {
    // Extract rack ID from service ID or use service ID directly
    const rackId = this.extractRackId(serviceId);
    const rack = this.sceneManager.getRack(rackId);

    if (!rack) {
      return null;
    }

    let value: number;
    let unit: string;
    let status: 'normal' | 'warning' | 'critical' = 'normal';

    switch (metricType) {
      case 'memory':
        value = rack.memory_usage || 0;
        unit = 'percent';
        status = value > 90 ? 'critical' : value > 70 ? 'warning' : 'normal';
        break;
      case 'temperature':
        value = rack.temperature;
        unit = 'celsius';
        status = value > 80 ? 'critical' : value > 60 ? 'warning' : 'normal';
        break;
      case 'network_latency':
        value = rack.network_latency || 50;
        unit = 'milliseconds';
        status = value > 200 ? 'critical' : value > 100 ? 'warning' : 'normal';
        break;
      case 'cpu':
        // Simulated CPU usage
        value = rack.memory_usage ? rack.memory_usage * 0.8 : 40;
        unit = 'percent';
        status = value > 90 ? 'critical' : value > 70 ? 'warning' : 'normal';
        break;
      default:
        return null;
    }

    return {
      service_id: serviceId,
      metric_type: metricType,
      value,
      unit,
      timestamp: new Date().toISOString(),
      status
    };
  }

  async getAllMetrics(serviceId: string): Promise<MetricData[]> {
    const metrics: string[] = ['memory', 'temperature', 'network_latency', 'cpu'];
    const results: MetricData[] = [];

    for (const metricType of metrics) {
      const metric = await this.fetchMetrics(serviceId, metricType);
      if (metric) {
        results.push(metric);
      }
    }

    return results;
  }

  async checkServiceStatus(serviceId: string): Promise<'online' | 'offline' | 'degraded'> {
    const rackId = this.extractRackId(serviceId);
    const rack = this.sceneManager.getRack(rackId);

    if (!rack) {
      return 'offline';
    }

    return rack.service_status || 'online';
  }

  private extractRackId(serviceId: string): string {
    // Try to extract rack ID from service ID
    // Examples: "rack-2", "NODE-B-SERVICE-001" -> "rack-4"
    if (serviceId.startsWith('rack-')) {
      return serviceId;
    }

    // Map service IDs to racks
    const serviceToRack: Record<string, string> = {
      'NODE-B-SERVICE-001': 'rack-4',
      'NODE-A-SERVICE-001': 'rack-1',
      'NODE-A-SERVICE-002': 'rack-2',
      'NODE-A-SERVICE-003': 'rack-3',
      'NODE-B-SERVICE-002': 'rack-5'
    };

    return serviceToRack[serviceId] || serviceId;
  }
}

