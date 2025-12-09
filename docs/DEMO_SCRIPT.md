# Demo Script Guide

## Overview

The demo script (`scripts/demo.js`) demonstrates a complete end-to-end incident scenario where the autonomous agent investigates and resolves an infrastructure issue.

## Running the Demo

### Prerequisites

1. Install dependencies: `npm install`
2. Build the project: `npm run build`
3. Start the server: `npm start` (in one terminal)
4. Run the demo: `npm run demo` (in another terminal)

### Demo Flow

The demo script:

1. **Checks Server**: Verifies the server is running
2. **Creates Incident**: Triggers an overheating incident on Rack 3
3. **Starts Investigation**: Initiates autonomous agent investigation
4. **Monitors Progress**: Watches agent execution stages in real-time
5. **Waits for Resolution**: Monitors until incident is resolved
6. **Displays Results**: Shows final status, confidence, and execution timeline

### Expected Output

```
🚀 Autonomous Field Engineer - Demo Script

============================================================
This demo will:
1. Start the server (if not running)
2. Trigger an overheating incident
3. Let the agent investigate and fix it
4. Display the results

✅ Server is running

📋 Scenario: Overheating Alert on Rack 3

1️⃣  Creating incident...
   ✅ Incident created: incident-1234567890-abc123

2️⃣  Starting agent investigation...
   ✅ Investigation started

3️⃣  Monitoring agent progress...

   🔄 PLANNING: Created investigation plan
   🔄 PERCEPTION: Navigated to zone-a
   🔄 PERCEPTION: Captured image of rack LED
   🔄 DECISION: Determined root cause and remediation
   🔄 EXECUTION: Executed remediation
   🔄 VERIFICATION: Verified fix

4️⃣  Waiting for agent to complete investigation and remediation...

============================================================
📊 Final Results:

   Status: resolved
   Confidence: 95.0%
   Remediation: reset_cooling
   Resolved at: 1/1/2024, 12:00:00 AM

   Execution steps: 5
   1. planning: Created investigation plan (80% confidence)
   2. perception: Navigated to zone-a (80% confidence)
   3. decision: Determined root cause (90% confidence)
   4. execution: Executed remediation (90% confidence)
   5. verification: Verified fix (95% confidence)

============================================================
✅ Demo completed successfully!
```

## Customizing the Demo

### Change Incident Type

Edit `scripts/demo.js` and modify the incident creation:

```javascript
const createResponse = await makeRequest('POST', '/incidents', {
  type: 'high_memory',  // Change this
  severity: 'high',
  location: 'rack-2',   // Change this
  description: 'High memory usage detected'
});
```

### Available Incident Types

- `overheating` - Red LED, cooling reset
- `high_memory` - Memory > 90%, service restart
- `offline_service` - Service down, cable verification
- `network_anomaly` - High latency, switch reset

### Adjust Timeout

Modify the timeout in `waitForIncidentResolution`:

```javascript
const finalIncident = await waitForIncidentResolution(incidentId, 180000); // 3 minutes
```

## Troubleshooting

### Server Not Running

If you see:
```
⚠️  Server not running. Please start it with: npm start
```

Solution: Start the server in a separate terminal:
```bash
npm start
```

### Timeout Errors

If the demo times out:
- Check server logs for errors
- Verify database is accessible
- Ensure simulator is working correctly
- Increase timeout value

### Agent Not Progressing

If agent gets stuck:
- Check server logs
- Verify incident was created
- Check database for execution logs
- Restart server and try again

## Advanced Usage

### Multiple Incidents

Modify the script to trigger multiple incidents sequentially:

```javascript
const incidents = [
  { type: 'overheating', location: 'rack-3' },
  { type: 'high_memory', location: 'rack-2' }
];

for (const incident of incidents) {
  // Create and handle each incident
}
```

### Custom Monitoring

Add custom monitoring logic:

```javascript
const monitorInterval = setInterval(async () => {
  const execResponse = await makeRequest('GET', `/incidents/${incidentId}/executions`);
  // Custom analysis of executions
}, 1000);
```

## Integration with Frontend

The demo script can run alongside the frontend dashboard. Both will show real-time updates:

1. Start server: `npm start`
2. Start frontend: `npm run dev` (or webpack-dev-server)
3. Run demo: `npm run demo`
4. Watch dashboard: Open http://localhost:3001

The dashboard will show the incident being created and resolved in real-time.

## Performance Notes

- Demo typically completes in 30-60 seconds
- Agent stages may take 5-10 seconds each
- Navigation adds 2-5 seconds per location
- Image capture is instant (simulated)

## Next Steps

After running the demo:

1. Check generated report in `data/reports/`
2. Review execution logs in database
3. Examine captured images
4. Try other incident types
5. Explore the frontend dashboard

