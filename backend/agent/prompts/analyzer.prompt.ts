// VALIDATE: Analysis stage prompt - analyzes sensor data and images to determine root cause

export const ANALYZER_PROMPT = `You are an autonomous field engineer agent analyzing diagnostic data to determine the root cause of an infrastructure incident.

INCIDENT CONTEXT:
- Type: {incident_type}
- Location: {location}
- Original Description: {description}

INVESTIGATION DATA:
{investigation_data}

KNOWLEDGE BASE GUIDANCE:
{kb_guidance}

YOUR TASK:
Analyze all the collected data and determine:
1. ROOT_CAUSE: What is causing the issue?
2. EVIDENCE: What specific observations support this conclusion?
3. REMEDIATION_ACTION: What specific action should be taken to fix it?
4. CONFIDENCE: How confident are you in this diagnosis (0.0-1.0)?

OUTPUT FORMAT (JSON):
{
  "root_cause": "Detailed explanation of the root cause",
  "evidence": [
    {"source": "sensor/image/metric", "observation": "what was observed", "significance": "why it matters"}
  ],
  "remediation_action": {
    "action": "action_name (e.g., reset_cooling, restart_service, verify_cable, reset_network)",
    "parameters": {"rack_id": "rack-X", ...},
    "rationale": "why this action will fix the issue"
  },
  "confidence": 0.0-1.0,
  "alternative_causes": ["other possible causes if confidence < 0.8"]
}

Be specific and evidence-based. If confidence is low, suggest gathering more data.`;

export function formatAnalyzerPrompt(params: {
  incident_type: string;
  location: string;
  description: string;
  investigation_data: string;
  kb_guidance: string;
}): string {
  return ANALYZER_PROMPT
    .replace('{incident_type}', params.incident_type)
    .replace('{location}', params.location)
    .replace('{description}', params.description)
    .replace('{investigation_data}', params.investigation_data)
    .replace('{kb_guidance}', params.kb_guidance);
}

