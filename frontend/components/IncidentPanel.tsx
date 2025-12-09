import React, { useState, useEffect } from 'react';

interface Incident {
  id: string;
  type: string;
  severity: string;
  location: string;
  status: string;
  description: string;
  created_at: string;
}

interface IncidentPanelProps {
  selectedIncident: string | null;
  onSelectIncident: (id: string | null) => void;
}

const IncidentPanel: React.FC<IncidentPanelProps> = ({ selectedIncident, onSelectIncident }) => {
  const [incidents, _setIncidents] = useState<Incident[]>([]);

  useEffect(() => {
    // In a real implementation, this would fetch from the API
    // For now, we'll use WebSocket or polling
    const interval = setInterval(() => {
      // Simulated - in production, fetch from /api/incidents
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return '#00ff88';
      case 'failed': return '#ff4444';
      case 'investigating': return '#00d4ff';
      case 'fixing': return '#ffaa00';
      default: return '#888';
    }
  };

  return (
    <div style={{
      background: '#1a1a2e',
      padding: '20px',
      borderRadius: '8px',
      border: '1px solid #00d4ff'
    }}>
      <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Recent Incidents</h3>
      {incidents.length === 0 ? (
        <p style={{ color: '#888' }}>No incidents yet. Trigger one from the dashboard to see it here.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {incidents.map(incident => (
            <div
              key={incident.id}
              onClick={() => onSelectIncident(incident.id)}
              style={{
                background: selectedIncident === incident.id ? '#2a2a3e' : '#2a2a3e',
                padding: '15px',
                borderRadius: '5px',
                border: selectedIncident === incident.id ? '2px solid #00d4ff' : '1px solid #333',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 'bold', color: '#00d4ff' }}>{incident.type}</p>
                  <p style={{ margin: '5px 0', fontSize: '14px', color: '#888' }}>{incident.location}</p>
                </div>
                <span style={{
                  color: getStatusColor(incident.status),
                  fontWeight: 'bold',
                  fontSize: '12px',
                  textTransform: 'uppercase'
                }}>
                  {incident.status}
                </span>
              </div>
              <p style={{ margin: '10px 0 0 0', fontSize: '13px', color: '#aaa' }}>{incident.description}</p>
              <p style={{ margin: '5px 0 0 0', fontSize: '11px', color: '#666' }}>
                {new Date(incident.created_at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default IncidentPanel;

