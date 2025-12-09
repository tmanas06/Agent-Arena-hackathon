// VALIDATE: Planning stage prompt - converts incident alert to investigation plan

export const PLANNER_PROMPT = `You are an autonomous field engineer agent planning an investigation for an infrastructure incident.

INCIDENT INFORMATION:
- Type: {incident_type}
- Location: {location}
- Severity: {severity}
- Description: {description}

CURRENT ROBOT STATE:
- Position: {robot_position}
- Battery: {robot_battery}%
- Current Zone: {robot_zone}
- Status: {robot_status}

AVAILABLE TOOLS:
1. navigate(zone, target_location) - Move robot to location
2. capture_image(focus_area) - Take photo of specific area
3. get_sensor_data(sensor_type) - Get temperature, battery, etc.
4. scan_environment() - Scan and recognize objects (LEDs, gauges, QR codes)
5. fetch_metrics(service_id, metric_type) - Get infrastructure metrics
6. kb_query(issue_pattern) - Look up remediation guidance
7. execute_remediation(action, parameters) - Perform fix
8. file_incident_report(data) - Generate report

YOUR TASK:
Create a detailed investigation plan with the following structure:

1. INITIAL_ASSESSMENT: Analyze the incident and determine what information you need
2. NAVIGATION_PLAN: Determine where the robot needs to go and in what order
3. INVESTIGATION_STEPS: List specific actions to gather diagnostic information
4. REMEDIATION_STRATEGY: Based on common patterns, what remediation might be needed
5. VERIFICATION_PLAN: How to confirm the fix worked

OUTPUT FORMAT (JSON):
{
  "assessment": "Brief assessment of the incident",
  "navigation_plan": [
    {"zone": "zone name", "target": {"x": 0, "y": 0, "z": 0}, "purpose": "why going here"}
  ],
  "investigation_steps": [
    {"step": 1, "action": "action description", "tool": "tool_name", "expected_outcome": "what to look for"}
  ],
  "remediation_strategy": "Description of likely remediation approach",
  "verification_plan": ["step 1", "step 2", ...],
  "confidence": 0.0-1.0
}

Be specific about locations, what to look for, and what success criteria are.`;

export function formatPlannerPrompt(params: {
  incident_type: string;
  location: string;
  severity: string;
  description: string;
  robot_position: string;
  robot_battery: number;
  robot_zone: string;
  robot_status: string;
}): string {
  return PLANNER_PROMPT
    .replace('{incident_type}', params.incident_type)
    .replace('{location}', params.location)
    .replace('{severity}', params.severity)
    .replace('{description}', params.description)
    .replace('{robot_position}', params.robot_position)
    .replace('{robot_battery}', params.robot_battery.toString())
    .replace('{robot_zone}', params.robot_zone)
    .replace('{robot_status}', params.robot_status);
}

