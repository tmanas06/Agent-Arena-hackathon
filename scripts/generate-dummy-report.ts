// Script to generate a dummy incident report for overheating alert on rack 3

import { Database } from '../backend/db/schema';
import { ReportGenerator } from '../backend/agent/tools/report-generator';
import path from 'path';
import { promisify } from 'util';

async function generateDummyReport() {
  console.log('🔥 Generating dummy overheating alert report for Rack 3...\n');

  // Initialize database
  const db = new Database();
  
  // Wait for database to initialize
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Add blockchain columns if they don't exist (migration)
  console.log('🔧 Checking database schema...');
  const run = promisify(db['db'].run.bind(db['db'])) as (sql: string, ...params: any[]) => Promise<any>;
  try {
    await run(`ALTER TABLE incidents ADD COLUMN blockchain_tx_hash TEXT`);
  } catch (e: any) {
    if (!e.message.includes('duplicate column')) {
      // Column might already exist, that's fine
    }
  }
  try {
    await run(`ALTER TABLE incidents ADD COLUMN blockchain_block_number INTEGER`);
  } catch (e: any) {
    if (!e.message.includes('duplicate column')) {
      // Column might already exist, that's fine
    }
  }
  
  // Create dummy incident
  const resolvedAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 minutes later

  console.log('📝 Creating incident in database...');
  
  const incidentId = await db.createIncident({
    type: 'overheating',
    severity: 'high',
    status: 'resolved',
    location: 'rack-3',
    description: 'Critical overheating alert detected on Rack 3. Temperature sensors reported 85°C, exceeding safe operating threshold of 70°C. Immediate intervention required to prevent hardware damage.',
    resolved_at: resolvedAt,
    agent_plan: JSON.stringify({
      assessment: 'High-priority thermal incident requiring immediate investigation and remediation',
      navigation_plan: [
        { zone: 'data-center', target: { x: 12.5, y: 0, z: 8.3 }, purpose: 'Navigate to Rack 3 location' }
      ],
      investigation_steps: [
        { step: 1, action: 'Navigate to Rack 3', tool: 'navigate', expected_outcome: 'Robot positioned at rack-3' },
        { step: 2, action: 'Capture thermal image of rack', tool: 'capture_image', expected_outcome: 'Visual confirmation of overheating area' },
        { step: 3, action: 'Get temperature sensor readings', tool: 'get_sensor_data', expected_outcome: 'Exact temperature measurements' },
        { step: 4, action: 'Check cooling system status', tool: 'scan_environment', expected_outcome: 'Identify cooling system issues' },
        { step: 5, action: 'Query knowledge base for overheating remediation', tool: 'kb_query', expected_outcome: 'Recommended fix procedures' }
      ],
      remediation_strategy: 'Based on sensor data, likely cause is blocked air vents or failed cooling unit. Remediation will involve clearing obstructions and/or resetting cooling system.',
      verification_plan: [
        'Monitor temperature for 5 minutes after remediation',
        'Verify temperature drops below 70°C',
        'Confirm cooling system operational',
        'Check for any residual thermal anomalies'
      ],
      confidence: 0.92
    }, null, 2),
    remediation_action: 'reset_cooling - Cleared blocked air vents on Rack 3, reset cooling unit, and verified airflow. Temperature reduced from 85°C to 68°C within 3 minutes.',
    confidence_score: 0.92
  });

  console.log('✅ Incident created:', incidentId);

  // Update incident with resolved_at after creation
  await db.updateIncident(incidentId, { resolved_at: resolvedAt });

  // Create dummy execution logs
  console.log('📊 Creating execution timeline...');
  const executions = [
    {
      incident_id: incidentId,
      stage: 'planning' as const,
      action: 'Create investigation plan',
      result: 'Plan created: Navigate to rack-3, capture thermal images, check sensors, query KB, execute remediation',
      confidence: 0.90
    },
    {
      incident_id: incidentId,
      stage: 'perception' as const,
      action: 'Navigate to rack-3',
      result: 'Successfully navigated to coordinates (12.5, 0, 8.3). Robot positioned at Rack 3.',
      confidence: 0.95
    },
    {
      incident_id: incidentId,
      stage: 'perception' as const,
      action: 'Capture thermal image',
      result: 'Captured thermal image showing hot spot on upper section of rack. Temperature reading: 85°C at sensor T3-U7.',
      confidence: 0.93,
      image_data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    },
    {
      incident_id: incidentId,
      stage: 'perception' as const,
      action: 'Get sensor data',
      result: 'Sensor readings: T3-U7: 85°C, T3-U6: 72°C, T3-U5: 68°C. Cooling unit status: Fan speed 40% (should be 80%). Airflow restricted.',
      confidence: 0.94
    },
    {
      incident_id: incidentId,
      stage: 'decision' as const,
      action: 'Analyze root cause',
      result: 'Root cause identified: Blocked air vents on upper section combined with reduced cooling unit fan speed. Airflow obstruction detected at vents V3-U7 and V3-U8.',
      confidence: 0.92
    },
    {
      incident_id: incidentId,
      stage: 'execution' as const,
      action: 'Execute remediation: reset_cooling',
      result: 'Cleared blocked air vents V3-U7 and V3-U8. Reset cooling unit CU-3. Increased fan speed to 85%. Airflow restored.',
      confidence: 0.91
    },
    {
      incident_id: incidentId,
      stage: 'verification' as const,
      action: 'Verify temperature reduction',
      result: 'Temperature monitoring: T3-U7 dropped from 85°C to 68°C over 3 minutes. All sensors now within safe range (65-70°C). Cooling system operational.',
      confidence: 0.95
    }
  ];

  for (const exec of executions) {
    await db.logExecution(exec);
  }

  console.log('✅ Execution timeline created with', executions.length, 'steps');

  // Create dummy images
  const images = [
    {
      timestamp: new Date(Date.now() + 4 * 60 * 1000).toISOString(),
      data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      description: 'Thermal image of Rack 3 showing hot spot at upper section (85°C)'
    },
    {
      timestamp: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
      data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      description: 'After remediation: Temperature normalized to 68°C, cooling system operational'
    }
  ];

  console.log('📸 Adding captured images...');

  // Generate report
  console.log('📄 Generating HTML report...');
  const reportGenerator = new ReportGenerator(db);
  const reportPath = await reportGenerator.generateReport(incidentId, images);

  console.log('\n✅ Report generated successfully!');
  console.log('📁 Report location:', reportPath);
  console.log('🌐 Open in browser:', `file://${path.resolve(reportPath)}`);
  console.log('\n📋 Incident Summary:');
  console.log('   ID:', incidentId);
  console.log('   Type: Overheating Alert');
  console.log('   Location: Rack 3');
  console.log('   Status: Resolved');
  console.log('   Confidence: 92%');
  console.log('   Remediation: Reset cooling system, cleared air vents');
  console.log('   Resolution Time: ~15 minutes');
}

// Run the script
generateDummyReport()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error generating report:', error);
    process.exit(1);
  });

