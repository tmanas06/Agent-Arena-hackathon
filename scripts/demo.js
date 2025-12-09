// Demo script - runs a complete incident scenario end-to-end

const { execSync } = require('child_process');
const http = require('http');

const API_BASE = 'http://localhost:3000/api';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: `/api${path}`,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function waitForIncidentResolution(incidentId, maxWait = 60000) {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWait) {
    const response = await makeRequest('GET', `/incidents/${incidentId}`);
    if (response.data && (response.data.status === 'resolved' || response.data.status === 'failed')) {
      return response.data;
    }
    await sleep(2000);
  }
  
  throw new Error('Timeout waiting for incident resolution');
}

async function runDemo() {
  console.log('\n🚀 Autonomous Field Engineer - Demo Script\n');
  console.log('=' .repeat(60));
  console.log('This demo will:');
  console.log('1. Start the server (if not running)');
  console.log('2. Trigger an overheating incident');
  console.log('3. Let the agent investigate and fix it');
  console.log('4. Display the results\n');

  // Check if server is running
  try {
    await makeRequest('GET', '/health');
    console.log('✅ Server is running\n');
  } catch (error) {
    console.log('⚠️  Server not running. Please start it with: npm start');
    console.log('   Then run this demo again.\n');
    process.exit(1);
  }

  // Demo scenario: Overheating
  console.log('📋 Scenario: Overheating Alert on Rack 3\n');

  // Create incident
  console.log('1️⃣  Creating incident...');
  const createResponse = await makeRequest('POST', '/incidents', {
    type: 'overheating',
    severity: 'high',
    location: 'rack-3',
    description: 'Red LED indicator detected on Rack 3 - possible overheating condition'
  });

  if (createResponse.status !== 200) {
    console.error('❌ Failed to create incident');
    process.exit(1);
  }

  const incidentId = createResponse.data.incident_id;
  console.log(`   ✅ Incident created: ${incidentId}\n`);

  // Start investigation
  console.log('2️⃣  Starting agent investigation...');
  const investigateResponse = await makeRequest('POST', `/incidents/${incidentId}/investigate`);
  console.log('   ✅ Investigation started\n');

  // Monitor progress
  console.log('3️⃣  Monitoring agent progress...\n');
  let lastStage = '';
  
  const monitorInterval = setInterval(async () => {
    try {
      const execResponse = await makeRequest('GET', `/incidents/${incidentId}/executions`);
      if (execResponse.data && execResponse.data.length > 0) {
        const latest = execResponse.data[execResponse.data.length - 1];
        if (latest.stage !== lastStage) {
          console.log(`   🔄 ${latest.stage.toUpperCase()}: ${latest.action}`);
          lastStage = latest.stage;
        }
      }
    } catch (error) {
      // Ignore monitoring errors
    }
  }, 1000);

  // Wait for resolution
  console.log('4️⃣  Waiting for agent to complete investigation and remediation...\n');
  
  try {
    const finalIncident = await waitForIncidentResolution(incidentId, 120000);
    clearInterval(monitorInterval);

    console.log('\n' + '='.repeat(60));
    console.log('📊 Final Results:\n');
    console.log(`   Status: ${finalIncident.status}`);
    console.log(`   Confidence: ${(finalIncident.confidence_score * 100).toFixed(1)}%`);
    if (finalIncident.remediation_action) {
      console.log(`   Remediation: ${finalIncident.remediation_action}`);
    }
    if (finalIncident.resolved_at) {
      console.log(`   Resolved at: ${new Date(finalIncident.resolved_at).toLocaleString()}`);
    }

    // Get executions
    const execResponse = await makeRequest('GET', `/incidents/${incidentId}/executions`);
    if (execResponse.data) {
      console.log(`\n   Execution steps: ${execResponse.data.length}`);
      execResponse.data.forEach((exec, i) => {
        console.log(`   ${i + 1}. ${exec.stage}: ${exec.action} (${(exec.confidence * 100).toFixed(0)}% confidence)`);
      });
    }

    console.log('\n' + '='.repeat(60));
    console.log(finalIncident.status === 'resolved' ? '✅ Demo completed successfully!' : '⚠️  Demo completed with issues');
    console.log('\n');

  } catch (error) {
    clearInterval(monitorInterval);
    console.error(`\n❌ Error: ${error.message}`);
    process.exit(1);
  }
}

// Run demo
runDemo().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

