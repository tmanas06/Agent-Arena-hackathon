import React, { useState } from 'react';

const ReportGenerator: React.FC = () => {
  const [reportPath] = useState<string | null>(null);

  return (
    <div style={{
      background: '#1a1a2e',
      padding: '20px',
      borderRadius: '8px',
      border: '1px solid #00d4ff'
    }}>
      <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Incident Reports</h3>
      <p style={{ color: '#888', marginBottom: '20px' }}>
        Reports are automatically generated when incidents are resolved by the agent.
        They include investigation timeline, captured images, root cause analysis, and verification results.
      </p>

      <div style={{
        background: '#2a2a3e',
        padding: '20px',
        borderRadius: '5px',
        marginTop: '20px'
      }}>
        <p style={{ color: '#aaa' }}>
          <strong>Report Location:</strong> Reports are saved to <code style={{ background: '#1a1a2e', padding: '2px 6px', borderRadius: '3px' }}>data/reports/</code> directory
        </p>
        <p style={{ color: '#aaa', marginTop: '10px' }}>
          Each report is an HTML file with embedded images and can be opened in any web browser.
        </p>
      </div>

      {reportPath && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          background: '#2a2a3e',
          borderRadius: '5px',
          border: '1px solid #00ff88'
        }}>
          <p style={{ color: '#00ff88', margin: 0 }}>
            Report generated: <a href={reportPath} target="_blank" rel="noopener noreferrer" style={{ color: '#00d4ff' }}>{reportPath}</a>
          </p>
        </div>
      )}
    </div>
  );
};

export default ReportGenerator;

