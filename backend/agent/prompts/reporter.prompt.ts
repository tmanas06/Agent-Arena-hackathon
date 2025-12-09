// VALIDATE: Reporting stage prompt - generates final incident report summary

export const REPORTER_PROMPT = `You are an autonomous field engineer agent generating a final incident report.

INCIDENT SUMMARY:
- ID: {incident_id}
- Type: {incident_type}
- Location: {location}
- Status: {status}

EXECUTION TIMELINE:
{execution_timeline}

REMEDIATION RESULT:
- Action Taken: {remediation_action}
- Success: {verification_result}
- Final Confidence: {confidence_score}

YOUR TASK:
Generate a comprehensive incident report summary that includes:

1. EXECUTIVE_SUMMARY: Brief overview of incident and resolution
2. TIMELINE: Chronological account of agent actions
3. ROOT_CAUSE_ANALYSIS: What caused the issue
4. REMEDIATION: What was done to fix it
5. VERIFICATION: How success was confirmed
6. RECOMMENDATIONS: Any preventive measures or follow-up actions
7. LESSONS_LEARNED: What can be improved

OUTPUT FORMAT (Markdown):
# Incident Report: {incident_type}

## Executive Summary
...

## Timeline
...

## Root Cause Analysis
...

## Remediation
...

## Verification
...

## Recommendations
...

## Lessons Learned
...

Make it professional, clear, and actionable.`;

export function formatReporterPrompt(params: {
  incident_id: string;
  incident_type: string;
  location: string;
  status: string;
  execution_timeline: string;
  remediation_action: string;
  verification_result: string;
  confidence_score: number;
}): string {
  return REPORTER_PROMPT
    .replace('{incident_id}', params.incident_id)
    .replace('{incident_type}', params.incident_type)
    .replace('{location}', params.location)
    .replace('{status}', params.status)
    .replace('{execution_timeline}', params.execution_timeline)
    .replace('{remediation_action}', params.remediation_action)
    .replace('{verification_result}', params.verification_result)
    .replace('{confidence_score}', params.confidence_score.toString());
}

