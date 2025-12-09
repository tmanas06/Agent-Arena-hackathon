import React, { useState, useEffect } from 'react';
import IncidentPanel from '../components/IncidentPanel';
import PlanVisualization from '../components/PlanVisualization';
import BlockchainPanel from '../components/BlockchainPanel';

const API_BASE = 'http://localhost:3000/api';

interface Incident {
  id: string;
  type: string;
  severity: string;
  location: string;
  status: string;
  description: string;
}

const Dashboard: React.FC = () => {
  const [_incidents, _setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<string | null>(null);
  const [executions, setExecutions] = useState<any[]>([]);

  useEffect(() => {
    // Poll for updates
    const interval = setInterval(() => {
      if (selectedIncident) {
        fetchExecutions(selectedIncident);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [selectedIncident]);

  const fetchExecutions = async (incidentId: string) => {
    try {
      const response = await fetch(`${API_BASE}/incidents/${incidentId}/executions`);
      const data = await response.json();
      setExecutions(data);
    } catch (error) {
      console.error('Error fetching executions:', error);
    }
  };

  const triggerIncident = async (type: string, location: string) => {
    try {
      const response = await fetch(`${API_BASE}/incidents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          severity: 'high',
          location,
          description: `Simulated ${type} incident at ${location}`
        })
      });

      const data = await response.json();
      
      // Start investigation
      await fetch(`${API_BASE}/incidents/${data.incident_id}/investigate`, {
        method: 'POST'
      });

      alert(`Incident ${data.incident_id} created and investigation started!`);
    } catch (error) {
      console.error('Error triggering incident:', error);
      alert('Failed to trigger incident');
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <h2 style={{ color: '#00d4ff', marginBottom: '20px' }}>Incident Dashboard</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: '20px',
        marginBottom: '30px'
      }}>
        <div style={{
          background: '#1a1a2e',
          padding: '20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff'
        }}>
          <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Trigger Test Incidents</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={() => triggerIncident('overheating', 'rack-3')}
              style={{
                background: '#ff4444',
                color: '#fff',
                border: 'none',
                padding: '10px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              🔥 Overheating Alert (Rack 3)
            </button>
            <button
              onClick={() => triggerIncident('high_memory', 'rack-2')}
              style={{
                background: '#ffaa00',
                color: '#000',
                border: 'none',
                padding: '10px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              💾 High Memory (Rack 2)
            </button>
            <button
              onClick={() => triggerIncident('offline_service', 'rack-5')}
              style={{
                background: '#ff4444',
                color: '#fff',
                border: 'none',
                padding: '10px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ⚠️ Offline Service (Rack 5)
            </button>
            <button
              onClick={() => triggerIncident('network_anomaly', 'rack-5')}
              style={{
                background: '#ffaa00',
                color: '#000',
                border: 'none',
                padding: '10px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              🌐 Network Anomaly (Rack 5)
            </button>
          </div>
        </div>

        <div style={{
          background: '#1a1a2e',
          padding: '20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff'
        }}>
          <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Agent Status</h3>
          <p>Agent is ready to handle incidents</p>
          <p style={{ color: '#888', fontSize: '14px', marginTop: '10px' }}>
            Click an incident button above to trigger an autonomous investigation
          </p>
        </div>
        <BlockchainPanel />
      </div>

      {selectedIncident && (
        <div style={{ marginTop: '20px' }}>
          <PlanVisualization incidentId={selectedIncident} executions={executions} />
        </div>
      )}

      <IncidentPanel
        selectedIncident={selectedIncident}
        onSelectIncident={setSelectedIncident}
      />
    </div>
  );
};

export default Dashboard;

