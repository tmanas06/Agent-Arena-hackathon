// VALIDATE: Tool to generate incident reports with images, analysis, and confidence scores
// Creates HTML reports with embedded images and structured data

import { Incident, AgentExecution } from '../../db/schema';
import { Database } from '../../db/schema';
import fs from 'fs';
import path from 'path';

export interface ReportData {
  incident: Incident;
  executions: AgentExecution[];
  images: Array<{ timestamp: string; data: string; description: string }>;
  summary: string;
  confidence_score: number;
  remediation_applied: string;
  verification_result: 'success' | 'partial' | 'failed';
}

export interface ReportGeneratorTool {
  generateReport(incidentId: string, images: Array<{ timestamp: string; data: string; description: string }>): Promise<string>;
  generateSummary(incidentId: string): Promise<string>;
}

export class ReportGenerator implements ReportGeneratorTool {
  constructor(private db: Database) {}

  async generateReport(incidentId: string, images: Array<{ timestamp: string; data: string; description: string }>): Promise<string> {
    const incident = await this.db.getIncident(incidentId);
    if (!incident) {
      throw new Error(`Incident ${incidentId} not found`);
    }

    const executions = await this.db.getExecutions(incidentId);
    const summary = await this.generateSummary(incidentId);

    const reportData: ReportData = {
      incident,
      executions,
      images,
      summary,
      confidence_score: incident.confidence_score || 0,
      remediation_applied: incident.remediation_action || 'None',
      verification_result: incident.status === 'resolved' ? 'success' : 
                           incident.status === 'failed' ? 'failed' : 'partial'
    };

    const html = this.generateHTML(reportData);
    
    // Save report
    const reportsDir = path.join(process.cwd(), 'data', 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const reportPath = path.join(reportsDir, `incident-${incidentId}-${Date.now()}.html`);
    fs.writeFileSync(reportPath, html);

    return reportPath;
  }

  async generateSummary(incidentId: string): Promise<string> {
    const incident = await this.db.getIncident(incidentId);
    if (!incident) {
      return 'Incident not found';
    }

    const executions = await this.db.getExecutions(incidentId);
    
    let summary = `# Incident Report: ${incident.type}\n\n`;
    summary += `**Location:** ${incident.location}\n`;
    summary += `**Severity:** ${incident.severity}\n`;
    summary += `**Status:** ${incident.status}\n`;
    summary += `**Created:** ${new Date(incident.created_at).toLocaleString()}\n\n`;

    if (incident.description) {
      summary += `## Description\n${incident.description}\n\n`;
    }

    if (incident.agent_plan) {
      summary += `## Agent Plan\n${incident.agent_plan}\n\n`;
    }

    summary += `## Execution Timeline\n\n`;
    for (const exec of executions) {
      summary += `### ${exec.stage.toUpperCase()} - ${exec.action}\n`;
      summary += `**Result:** ${exec.result}\n`;
      summary += `**Confidence:** ${(exec.confidence * 100).toFixed(1)}%\n`;
      summary += `**Timestamp:** ${new Date(exec.timestamp).toLocaleString()}\n\n`;
    }

    if (incident.remediation_action) {
      summary += `## Remediation Applied\n${incident.remediation_action}\n\n`;
    }

    if (incident.confidence_score !== undefined) {
      summary += `## Confidence Score\n${(incident.confidence_score * 100).toFixed(1)}%\n\n`;
    }

    if (incident.resolved_at) {
      summary += `## Resolution\nIncident resolved at ${new Date(incident.resolved_at).toLocaleString()}\n`;
    }

    return summary;
  }

  private generateHTML(data: ReportData): string {
    const imagesHTML = data.images.map(img => `
      <div class="image-container">
        <h4>${img.description}</h4>
        <p><small>${new Date(img.timestamp).toLocaleString()}</small></p>
        <img src="${img.data}" alt="${img.description}" style="max-width: 100%; border: 1px solid #333; margin: 10px 0;" />
      </div>
    `).join('');

    const executionsHTML = data.executions.map(exec => `
      <div class="execution-item">
        <h4>${exec.stage.toUpperCase()}: ${exec.action}</h4>
        <p><strong>Result:</strong> ${exec.result}</p>
        <p><strong>Confidence:</strong> ${(exec.confidence * 100).toFixed(1)}%</p>
        <p><small>${new Date(exec.timestamp).toLocaleString()}</small></p>
      </div>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Incident Report: ${data.incident.id}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
            background: #1a1a2e;
            color: #e0e0e0;
        }
        h1 { color: #00d4ff; }
        h2 { color: #00ff88; margin-top: 30px; }
        h3 { color: #ffaa00; }
        .status-badge {
            display: inline-block;
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: bold;
            margin: 10px 0;
        }
        .status-resolved { background: #00ff88; color: #000; }
        .status-failed { background: #ff4444; color: #fff; }
        .status-partial { background: #ffaa00; color: #000; }
        .confidence-bar {
            width: 100%;
            height: 30px;
            background: #333;
            border-radius: 15px;
            overflow: hidden;
            margin: 10px 0;
        }
        .confidence-fill {
            height: 100%;
            background: linear-gradient(90deg, #00ff88, #00d4ff);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #000;
            font-weight: bold;
        }
        .execution-item {
            background: #2a2a3e;
            padding: 15px;
            margin: 10px 0;
            border-radius: 8px;
            border-left: 4px solid #00d4ff;
        }
        .image-container {
            background: #2a2a3e;
            padding: 15px;
            margin: 15px 0;
            border-radius: 8px;
        }
        pre {
            background: #2a2a3e;
            padding: 15px;
            border-radius: 8px;
            overflow-x: auto;
        }
    </style>
</head>
<body>
    <h1>Incident Report: ${data.incident.type}</h1>
    
    <div>
        <p><strong>Incident ID:</strong> ${data.incident.id}</p>
        <p><strong>Location:</strong> ${data.incident.location}</p>
        <p><strong>Severity:</strong> ${data.incident.severity}</p>
        <p><strong>Created:</strong> ${new Date(data.incident.created_at).toLocaleString()}</p>
        ${data.incident.resolved_at ? `<p><strong>Resolved:</strong> ${new Date(data.incident.resolved_at).toLocaleString()}</p>` : ''}
        <span class="status-badge status-${data.verification_result}">${data.incident.status.toUpperCase()}</span>
    </div>

    <h2>Confidence Score</h2>
    <div class="confidence-bar">
        <div class="confidence-fill" style="width: ${data.confidence_score * 100}%">
            ${(data.confidence_score * 100).toFixed(1)}%
        </div>
    </div>

    <h2>Description</h2>
    <p>${data.incident.description}</p>

    ${data.incident.agent_plan ? `
    <h2>Agent Plan</h2>
    <pre>${data.incident.agent_plan}</pre>
    ` : ''}

    <h2>Execution Timeline</h2>
    ${executionsHTML}

    ${data.images.length > 0 ? `
    <h2>Captured Images</h2>
    ${imagesHTML}
    ` : ''}

    ${data.remediation_applied !== 'None' ? `
    <h2>Remediation Applied</h2>
    <p>${data.remediation_applied}</p>
    ` : ''}

    <h2>Summary</h2>
    <pre>${data.summary}</pre>

    <footer style="margin-top: 50px; padding-top: 20px; border-top: 1px solid #333; text-align: center; color: #888;">
        <p>Generated by Autonomous Field Engineer Agent</p>
        <p>Report generated at ${new Date().toLocaleString()}</p>
    </footer>
</body>
</html>`;
  }
}

