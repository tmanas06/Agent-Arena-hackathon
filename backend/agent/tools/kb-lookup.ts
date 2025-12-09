// VALIDATE: Knowledge base lookup tool - provides remediation guidance based on issue patterns
// Simulates internal knowledge base for troubleshooting

export interface KBEntry {
  issue_pattern: string;
  possible_causes: string[];
  remediation_steps: string[];
  confidence: number;
  related_incidents?: string[];
}

export interface KBLookupTool {
  query(issuePattern: string): Promise<KBEntry[]>;
  getRemediationSteps(issueType: string): Promise<string[]>;
}

export class KBLookup implements KBLookupTool {
  private knowledgeBase: Map<string, KBEntry> = new Map();

  constructor() {
    this.initializeKnowledgeBase();
  }

  private initializeKnowledgeBase(): void {
    // Overheating issues
    this.knowledgeBase.set('red_led_overheating', {
      issue_pattern: 'red LED indicator on server rack',
      possible_causes: [
        'Cooling system failure',
        'High ambient temperature',
        'Overloaded server',
        'Blocked air vents'
      ],
      remediation_steps: [
        'Navigate to affected rack',
        'Capture image to verify LED color',
        'Check temperature sensor reading',
        'Execute cooling system reset',
        'Verify LED changes to green',
        'Monitor temperature for 5 minutes'
      ],
      confidence: 0.9,
      related_incidents: ['overheating']
    });

    // High memory issues
    this.knowledgeBase.set('high_memory_usage', {
      issue_pattern: 'memory usage above 90%',
      possible_causes: [
        'Memory leak in application',
        'Insufficient memory allocation',
        'Background process consuming memory',
        'Cache not being cleared'
      ],
      remediation_steps: [
        'Navigate to affected server',
        'Capture gauge reading to confirm memory level',
        'Check service status',
        'Restart affected service',
        'Verify memory usage drops below 70%',
        'Monitor for 10 minutes'
      ],
      confidence: 0.85,
      related_incidents: ['high_memory']
    });

    // Offline service issues
    this.knowledgeBase.set('service_offline', {
      issue_pattern: 'service status offline or timeout',
      possible_causes: [
        'Network cable disconnected',
        'Service crashed',
        'Network switch failure',
        'Power issue'
      ],
      remediation_steps: [
        'Navigate to affected equipment',
        'Scan for QR code to identify service',
        'Capture image of cable connections',
        'Verify cable is properly connected',
        'If cable OK, restart service',
        'Verify service comes back online'
      ],
      confidence: 0.8,
      related_incidents: ['offline_service']
    });

    // Network anomaly issues
    this.knowledgeBase.set('network_latency_spike', {
      issue_pattern: 'network latency above 200ms',
      possible_causes: [
        'Network switch overload',
        'Cable degradation',
        'Switch hardware failure',
        'Network congestion'
      ],
      remediation_steps: [
        'Navigate to network switch location',
        'Check switch status LED',
        'Capture image of switch panel',
        'Reset network switch',
        'Verify latency returns to normal (<100ms)',
        'Monitor network for 15 minutes'
      ],
      confidence: 0.75,
      related_incidents: ['network_anomaly']
    });

    // Battery low issues
    this.knowledgeBase.set('robot_battery_low', {
      issue_pattern: 'robot battery below 20%',
      possible_causes: [
        'Extended operation time',
        'Battery degradation',
        'High power consumption during navigation'
      ],
      remediation_steps: [
        'Immediately navigate to battery charging station',
        'Initiate charging sequence',
        'Wait until battery reaches 80%',
        'Resume previous task'
      ],
      confidence: 1.0,
      related_incidents: []
    });
  }

  async query(issuePattern: string): Promise<KBEntry[]> {
    const results: KBEntry[] = [];
    const lowerPattern = issuePattern.toLowerCase();

    for (const entry of this.knowledgeBase.values()) {
      const matchScore = this.calculateMatchScore(lowerPattern, entry.issue_pattern.toLowerCase());
      if (matchScore > 0.3) {
        results.push({
          ...entry,
          confidence: entry.confidence * matchScore
        });
      }
    }

    // Sort by confidence
    results.sort((a, b) => b.confidence - a.confidence);

    return results;
  }

  async getRemediationSteps(issueType: string): Promise<string[]> {
    const key = issueType.toLowerCase().replace(/\s+/g, '_');
    const entry = this.knowledgeBase.get(key);

    if (entry) {
      return entry.remediation_steps;
    }

    // Try fuzzy match
    for (const [kbKey, kbEntry] of this.knowledgeBase.entries()) {
      if (kbKey.includes(key) || key.includes(kbKey.split('_')[0])) {
        return kbEntry.remediation_steps;
      }
    }

    // Default generic steps
    return [
      'Navigate to incident location',
      'Capture diagnostic images',
      'Analyze sensor data',
      'Execute remediation action',
      'Verify fix succeeded'
    ];
  }

  private calculateMatchScore(pattern: string, target: string): number {
    // Simple keyword matching
    const patternWords = pattern.split(/\s+/);
    const targetWords = target.split(/\s+/);
    
    let matches = 0;
    for (const word of patternWords) {
      if (word.length > 2 && targetWords.some(tw => tw.includes(word) || word.includes(tw))) {
        matches++;
      }
    }

    return matches / Math.max(patternWords.length, 1);
  }
}

