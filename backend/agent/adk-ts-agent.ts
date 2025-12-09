// VALIDATE: Main ADK-TS agent with multi-stage autonomous reasoning
// Stages: Planning -> Perception -> Decision -> Execution -> Verification

import { Database, Incident, AgentExecution } from '../db/schema';
import { OM1Simulator } from '../simulator/om1-simulator';
import { OM1RobotControl } from './tools/om1-robot-control';
import { MetricsAPI } from './tools/metrics-api';
import { KBLookup } from './tools/kb-lookup';
import { ReportGenerator } from './tools/report-generator';
import { formatPlannerPrompt } from './prompts/planner.prompt';

export interface AgentPlan {
  assessment: string;
  navigation_plan: Array<{ zone: string; target: { x: number; y: number; z: number }; purpose: string }>;
  investigation_steps: Array<{ step: number; action: string; tool: string; expected_outcome: string }>;
  remediation_strategy: string;
  verification_plan: string[];
  confidence: number;
}

export interface AnalysisResult {
  root_cause: string;
  evidence: Array<{ source: string; observation: string; significance: string }>;
  remediation_action: {
    action: string;
    parameters: Record<string, any>;
    rationale: string;
  };
  confidence: number;
  alternative_causes?: string[];
}

export class ADKTSAgent {
  private robotControl: OM1RobotControl;
  private metricsAPI: MetricsAPI;
  private kbLookup: KBLookup;
  private reportGenerator: ReportGenerator;
  private db: Database;
  private simulator: OM1Simulator;

  private investigationData: Array<{ type: string; data: any; timestamp: string }> = [];
  private capturedImages: Array<{ timestamp: string; data: string; description: string }> = [];

  constructor(db: Database, simulator: OM1Simulator) {
    this.db = db;
    this.simulator = simulator;
    this.robotControl = new OM1RobotControl(simulator);
    this.metricsAPI = new MetricsAPI(simulator.getSceneManager());
    this.kbLookup = new KBLookup();
    this.reportGenerator = new ReportGenerator(db);
  }

  // Main autonomous loop
  async handleIncident(incidentId: string): Promise<{ success: boolean; reportPath?: string; blockchainTxHash?: string; error?: string }> {
    try {
      const incident = await this.db.getIncident(incidentId);
      if (!incident) {
        throw new Error(`Incident ${incidentId} not found`);
      }

      console.log(`\n[AGENT] Starting autonomous investigation for incident: ${incident.type} at ${incident.location}`);

      // Stage 1: Planning
      const plan = await this.stagePlanning(incident);
      await this.logExecution(incidentId, 'planning', 'Created investigation plan', JSON.stringify(plan), plan.confidence);

      // Stage 2: Perception (Investigation)
      const investigationResult = await this.stagePerception(incident, plan);
      await this.logExecution(incidentId, 'perception', 'Completed investigation', JSON.stringify(investigationResult), 0.8);

      // Stage 3: Decision (Analysis)
      const analysis = await this.stageDecision(incident, investigationResult);
      await this.logExecution(incidentId, 'decision', 'Determined root cause and remediation', JSON.stringify(analysis), analysis.confidence);

      // Stage 4: Execution
      const executionResult = await this.stageExecution(incident, analysis);
      await this.logExecution(incidentId, 'execution', 'Executed remediation', JSON.stringify(executionResult), executionResult.success ? 0.9 : 0.3);

      // Stage 5: Verification
      const verificationResult = await this.stageVerification(incident, analysis);
      await this.logExecution(incidentId, 'verification', 'Verified fix', JSON.stringify(verificationResult), verificationResult.confidence);

      // Update incident status
      const finalStatus = verificationResult.success ? 'resolved' : 'failed';
      await this.db.updateIncident(incidentId, {
        status: finalStatus,
        agent_plan: JSON.stringify(plan),
        remediation_action: analysis.remediation_action.action,
        confidence_score: verificationResult.confidence,
        resolved_at: verificationResult.success ? new Date().toISOString() : undefined
      });

      // Generate report
      const reportPath = await this.reportGenerator.generateReport(incidentId, this.capturedImages);

      // Record on blockchain if resolution was successful
      let blockchainTxHash: string | undefined;
      if (verificationResult.success) {
        try {
            const { getBlockchainService } = await import('../web3/blockchain-service');
            const blockchainService = getBlockchainService();
            if (blockchainService.isBlockchainConnected()) {
              console.log(`[BLOCKCHAIN] Recording incident ${incidentId} on blockchain...`);
              
              const reportSummary = await this.reportGenerator.generateSummary(incidentId);
              const blockchainData = {
              incidentId,
              incidentType: incident.type,
              location: incident.location,
              rootCause: analysis.root_cause,
              actionsTaken: analysis.remediation_action.action,
              confidenceScore: verificationResult.confidence,
              reportHash: '',
              timestamp: Date.now()
            };

            const tx = await blockchainService.recordIncident(blockchainData, reportSummary);
            blockchainTxHash = tx.hash;
            
            // Store blockchain transaction in database
            await this.db.updateIncident(incidentId, {
              blockchain_tx_hash: tx.hash,
              blockchain_block_number: tx.blockNumber
            });
            
            console.log(`[BLOCKCHAIN] ✅ Incident recorded on blockchain: ${tx.hash}`);
            console.log(`[BLOCKCHAIN] Block: ${tx.blockNumber}, Confirmations: ${tx.confirmations}`);
          } else {
            console.warn('[BLOCKCHAIN] Blockchain not connected - skipping on-chain recording');
          }
        } catch (error) {
          console.error(`[BLOCKCHAIN] Failed to record on blockchain:`, error);
          // Don't fail the whole operation if blockchain recording fails
        }
      }

      console.log(`[AGENT] Incident ${incidentId} ${finalStatus}. Report: ${reportPath}`);
      if (blockchainTxHash) {
        console.log(`[AGENT] Blockchain TX: ${blockchainTxHash}`);
      }

      return { success: verificationResult.success, reportPath, blockchainTxHash };

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[AGENT] Error handling incident ${incidentId}:`, errorMsg);
      await this.db.updateIncident(incidentId, { status: 'failed' });
      return { success: false, error: errorMsg };
    }
  }

  // Stage 1: Planning
  private async stagePlanning(incident: Incident): Promise<AgentPlan> {
    console.log(`[PLANNING] Creating investigation plan for ${incident.type}...`);

    const robotState = await this.db.getRobotState();
    if (!robotState) {
      throw new Error('Robot state not found');
    }

    // Query knowledge base for guidance
    const kbResults = await this.kbLookup.query(incident.type);
    const remediationSteps = kbResults.length > 0 ? kbResults[0].remediation_steps : [];

    // Get location coordinates
    const locationCoords = this.getLocationCoordinates(incident.location);

    // Generate plan using LLM reasoning (simulated)
    formatPlannerPrompt({
      incident_type: incident.type,
      location: incident.location,
      severity: incident.severity,
      description: incident.description,
      robot_position: JSON.stringify(robotState.position),
      robot_battery: robotState.battery_level,
      robot_zone: robotState.current_zone,
      robot_status: robotState.status
    });

    // Simulate LLM response (in production, call actual LLM)
    const plan: AgentPlan = this.generatePlan(incident, locationCoords, remediationSteps);

    await this.db.updateIncident(incident.id, { agent_plan: JSON.stringify(plan) });

    return plan;
  }

  // Stage 2: Perception
  private async stagePerception(_incident: Incident, plan: AgentPlan): Promise<any> {
    console.log(`[PERCEPTION] Executing investigation steps...`);

    this.investigationData = [];
    this.capturedImages = [];

    // Execute navigation plan
    for (const navStep of plan.navigation_plan) {
      console.log(`[PERCEPTION] Navigating to ${navStep.zone}...`);
      const navResult = await this.robotControl.navigate(navStep.zone, navStep.target);
      
      if (!navResult.success) {
        console.warn(`[PERCEPTION] Navigation failed: ${navResult.error}`);
        // Try to continue with current position
      }

      // Rotate to face target area
      const targetRotation = this.calculateRotationToTarget(navResult.final_position, navStep.target);
      await this.robotControl.rotateTo(targetRotation);
    }

    // Execute investigation steps
    for (const step of plan.investigation_steps) {
      console.log(`[PERCEPTION] Step ${step.step}: ${step.action}`);

      try {
        let result: any;

        switch (step.tool) {
          case 'capture_image':
            const imageResult = await this.robotControl.captureImage();
            if (imageResult.success) {
              this.capturedImages.push({
                timestamp: imageResult.timestamp,
                data: imageResult.image_data,
                description: step.action
              });
              result = { image_captured: true, timestamp: imageResult.timestamp };
            }
            break;

          case 'scan_environment':
            const objects = await this.robotControl.scanEnvironment();
            result = { recognized_objects: objects };
            break;

          case 'get_sensor_data':
            const sensorType = this.extractSensorType(step.action);
            const sensorData = await this.robotControl.getSensorData(sensorType as any);
            result = { sensor_type: sensorType, data: sensorData.data };
            break;

          case 'fetch_metrics':
            const serviceId = this.extractServiceId(_incident.location);
            const metricType = this.extractMetricType(step.action);
            const metrics = await this.metricsAPI.fetchMetrics(serviceId, metricType);
            result = { metrics };
            break;

          case 'kb_query':
            const kbResults = await this.kbLookup.query(step.action);
            result = { kb_guidance: kbResults };
            break;

          default:
            result = { note: `Tool ${step.tool} not executed` };
        }

        this.investigationData.push({
          type: step.tool,
          data: result,
          timestamp: new Date().toISOString()
        });

        // Small delay between steps
        await this.delay(500);

      } catch (error) {
        console.error(`[PERCEPTION] Error in step ${step.step}:`, error);
        this.investigationData.push({
          type: 'error',
          data: { error: error instanceof Error ? error.message : 'Unknown error' },
          timestamp: new Date().toISOString()
        });
      }
    }

    return {
      investigation_data: this.investigationData,
      images_captured: this.capturedImages.length
    };
  }

  // Stage 3: Decision
  private async stageDecision(incident: Incident, investigationData: any): Promise<AnalysisResult> {
    console.log(`[DECISION] Analyzing investigation data...`);

    const kbResults = await this.kbLookup.query(incident.type);

    // Simulate LLM analysis (in production, call actual LLM)
    const analysis = this.analyzeData(incident, investigationData, kbResults);

    return analysis;
  }

  // Stage 4: Execution
  private async stageExecution(_incident: Incident, analysis: AnalysisResult): Promise<{ success: boolean; message: string }> {
    console.log(`[EXECUTION] Executing remediation: ${analysis.remediation_action.action}...`);

    try {
      const success = await this.simulator.executeRemediation(
        analysis.remediation_action.action,
        analysis.remediation_action.parameters
      );

      return {
        success,
        message: success 
          ? `Successfully executed ${analysis.remediation_action.action}`
          : `Failed to execute ${analysis.remediation_action.action}`
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown execution error'
      };
    }
  }

  // Stage 5: Verification
  private async stageVerification(incident: Incident, _analysis: AnalysisResult): Promise<{ success: boolean; confidence: number; details: string }> {
    console.log(`[VERIFICATION] Verifying fix...`);

    // Re-check metrics and sensors
    const serviceId = this.extractServiceId(incident.location);
    const rackId = incident.location;

    let verificationSuccess = false;
    let confidence = 0.5;

    try {
      // Check if issue is resolved based on incident type
      const rack = this.simulator.getSceneManager().getRack(rackId);
      if (!rack) {
        return { success: false, confidence: 0.0, details: 'Rack not found' };
      }

      switch (incident.type) {
        case 'overheating':
          verificationSuccess = rack.led_color === 'green' && rack.temperature < 60;
          confidence = verificationSuccess ? 0.95 : 0.2;
          break;

        case 'high_memory':
          const memoryMetric = await this.metricsAPI.fetchMetrics(serviceId, 'memory');
          verificationSuccess = memoryMetric ? memoryMetric.value < 70 : false;
          confidence = verificationSuccess ? 0.9 : 0.3;
          break;

        case 'offline_service':
          const serviceStatus = await this.metricsAPI.checkServiceStatus(serviceId);
          verificationSuccess = serviceStatus === 'online';
          confidence = verificationSuccess ? 0.9 : 0.2;
          break;

        case 'network_anomaly':
          const latencyMetric = await this.metricsAPI.fetchMetrics(serviceId, 'network_latency');
          verificationSuccess = latencyMetric ? latencyMetric.value < 100 : false;
          confidence = verificationSuccess ? 0.85 : 0.3;
          break;

        default:
          verificationSuccess = true; // Assume success for unknown types
          confidence = 0.7;
      }

      // Capture verification image
      const verifyImage = await this.robotControl.captureImage();
      if (verifyImage.success) {
        this.capturedImages.push({
          timestamp: verifyImage.timestamp,
          data: verifyImage.image_data,
          description: 'Verification image after remediation'
        });
      }

      const details = verificationSuccess
        ? `Issue resolved. Verification checks passed.`
        : `Issue may not be fully resolved. Additional investigation may be needed.`;

      return { success: verificationSuccess, confidence, details };

    } catch (error) {
      return {
        success: false,
        confidence: 0.1,
        details: error instanceof Error ? error.message : 'Verification error'
      };
    }
  }

  // Helper methods
  private generatePlan(incident: Incident, locationCoords: { x: number; y: number; z: number }, remediationSteps: string[]): AgentPlan {
    // Generate plan based on incident type
    const zone = locationCoords.z < 0 ? 'zone-a' : 'zone-b';

    const plan: AgentPlan = {
      assessment: `Investigating ${incident.type} at ${incident.location}. Need to gather diagnostic data to determine root cause.`,
      navigation_plan: [
        { zone, target: locationCoords, purpose: `Navigate to ${incident.location} to investigate issue` }
      ],
      investigation_steps: [],
      remediation_strategy: remediationSteps.join(' -> '),
      verification_plan: [
        'Re-check metrics after remediation',
        'Capture verification image',
        'Confirm issue is resolved'
      ],
      confidence: 0.7
    };

    // Add investigation steps based on incident type
    switch (incident.type) {
      case 'overheating':
        plan.investigation_steps = [
          { step: 1, action: 'Capture image of rack LED', tool: 'capture_image', expected_outcome: 'Confirm red LED is visible' },
          { step: 2, action: 'Get temperature sensor reading', tool: 'get_sensor_data', expected_outcome: 'Temperature > 80°C' },
          { step: 3, action: 'Scan environment for visual confirmation', tool: 'scan_environment', expected_outcome: 'Red LED detected' }
        ];
        break;

      case 'high_memory':
        plan.investigation_steps = [
          { step: 1, action: 'Capture image of memory gauge', tool: 'capture_image', expected_outcome: 'Gauge shows > 90%' },
          { step: 2, action: 'Fetch memory metrics', tool: 'fetch_metrics', expected_outcome: 'Memory usage > 90%' },
          { step: 3, action: 'Check service status', tool: 'fetch_metrics', expected_outcome: 'Service may be degraded' }
        ];
        break;

      case 'offline_service':
        plan.investigation_steps = [
          { step: 1, action: 'Scan for QR code on equipment', tool: 'scan_environment', expected_outcome: 'QR code with service ID' },
          { step: 2, action: 'Capture image of cable connections', tool: 'capture_image', expected_outcome: 'Cable status visible' },
          { step: 3, action: 'Check service status', tool: 'fetch_metrics', expected_outcome: 'Service offline' }
        ];
        break;

      case 'network_anomaly':
        plan.investigation_steps = [
          { step: 1, action: 'Capture image of network switch', tool: 'capture_image', expected_outcome: 'Switch status visible' },
          { step: 2, action: 'Fetch network latency metrics', tool: 'fetch_metrics', expected_outcome: 'Latency > 200ms' },
          { step: 3, action: 'Scan for switch status LED', tool: 'scan_environment', expected_outcome: 'LED status indicator' }
        ];
        break;

      default:
        plan.investigation_steps = [
          { step: 1, action: 'Capture diagnostic image', tool: 'capture_image', expected_outcome: 'Visual confirmation' },
          { step: 2, action: 'Scan environment', tool: 'scan_environment', expected_outcome: 'Object recognition' }
        ];
    }

    return plan;
  }

  private analyzeData(incident: Incident, _investigationData: any, _kbResults: any[]): AnalysisResult {
    // Analyze based on incident type and investigation data

    let analysis: AnalysisResult;

    switch (incident.type) {
      case 'overheating':
        analysis = {
          root_cause: 'Cooling system failure or high ambient temperature causing rack to overheat',
          evidence: [
            { source: 'image', observation: 'Red LED visible on rack', significance: 'Indicates overheating condition' },
            { source: 'sensor', observation: 'Temperature > 80°C', significance: 'Confirms overheating' }
          ],
          remediation_action: {
            action: 'reset_cooling',
            parameters: { rack_id: incident.location },
            rationale: 'Resetting cooling system should restore normal temperature and turn LED green'
          },
          confidence: 0.9
        };
        break;

      case 'high_memory':
        analysis = {
          root_cause: 'Memory usage critically high, likely memory leak or insufficient resources',
          evidence: [
            { source: 'gauge', observation: 'Memory gauge shows > 90%', significance: 'Memory critically high' },
            { source: 'metrics', observation: 'Memory usage > 95%', significance: 'Confirms high memory condition' }
          ],
          remediation_action: {
            action: 'restart_service',
            parameters: { rack_id: incident.location },
            rationale: 'Restarting service will clear memory and restore normal operation'
          },
          confidence: 0.85
        };
        break;

      case 'offline_service':
        analysis = {
          root_cause: 'Service offline, possible cable disconnection or service crash',
          evidence: [
            { source: 'qr_code', observation: 'QR code scanned with service ID', significance: 'Identified affected service' },
            { source: 'metrics', observation: 'Service status: offline', significance: 'Confirms service is down' }
          ],
          remediation_action: {
            action: 'verify_cable',
            parameters: { rack_id: incident.location },
            rationale: 'Verifying cable connection should restore service if cable is the issue'
          },
          confidence: 0.8
        };
        break;

      case 'network_anomaly':
        analysis = {
          root_cause: 'Network latency spike, possible switch overload or hardware issue',
          evidence: [
            { source: 'metrics', observation: 'Network latency > 200ms', significance: 'Confirms network anomaly' },
            { source: 'switch', observation: 'Switch status LED may indicate issue', significance: 'Visual confirmation' }
          ],
          remediation_action: {
            action: 'reset_network',
            parameters: { rack_id: incident.location },
            rationale: 'Resetting network switch should restore normal latency'
          },
          confidence: 0.75
        };
        break;

      default:
        analysis = {
          root_cause: 'Unknown issue, requires further investigation',
          evidence: [],
          remediation_action: {
            action: 'none',
            parameters: {},
            rationale: 'Insufficient data to determine remediation'
          },
          confidence: 0.3
        };
    }

    return analysis;
  }

  private getLocationCoordinates(location: string): { x: number; y: number; z: number } {
    // Map location names to coordinates
    const locationMap: Record<string, { x: number; y: number; z: number }> = {
      'rack-1': { x: -5, y: 0, z: -3 },
      'rack-2': { x: -3, y: 0, z: -3 },
      'rack-3': { x: -1, y: 0, z: -3 },
      'rack-4': { x: -5, y: 0, z: 3 },
      'rack-5': { x: -3, y: 0, z: 3 },
      'Zone A': { x: -3, y: 0, z: -3 },
      'Zone B': { x: -3, y: 0, z: 3 },
      'BatteryStation': { x: 0, y: 0, z: 0 }
    };

    return locationMap[location] || { x: 0, y: 0, z: 0 };
  }

  private calculateRotationToTarget(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const angle = Math.atan2(dx, dz);
    return { x: 0, y: angle, z: 0 };
  }

  private extractSensorType(action: string): string {
    if (action.includes('temperature')) return 'temperature';
    if (action.includes('battery')) return 'battery';
    if (action.includes('camera')) return 'camera';
    return 'temperature';
  }

  private extractServiceId(location: string): string {
    return location; // Use location as service ID for now
  }

  private extractMetricType(action: string): string {
    if (action.includes('memory')) return 'memory';
    if (action.includes('network') || action.includes('latency')) return 'network_latency';
    if (action.includes('temperature')) return 'temperature';
    return 'memory';
  }

  private async logExecution(incidentId: string, stage: AgentExecution['stage'], action: string, result: string, confidence: number): Promise<void> {
    await this.db.logExecution({
      incident_id: incidentId,
      stage,
      action,
      result,
      confidence
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

