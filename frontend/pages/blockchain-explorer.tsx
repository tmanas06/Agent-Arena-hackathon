import React, { useState, useEffect } from 'react';
import IncidentBlockchain from '../components/IncidentBlockchain';

const API_BASE = 'http://localhost:3000/api';

interface BlockchainIncident {
  incidentId: string;
  incidentType: string;
  location: string;
  rootCause: string;
  actionsTaken: string;
  confidenceScore: number;
  timestamp: number;
  reportHash: string;
}

const BlockchainExplorer: React.FC = () => {
  const [incidents, setIncidents] = useState<BlockchainIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchId, setSearchId] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedIncident, setSelectedIncident] = useState<string | null>(null);

  useEffect(() => {
    fetchAllIncidents();
  }, []);

  const fetchAllIncidents = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/incidents/blockchain`);
      if (response.ok) {
        const data = await response.json();
        setIncidents(data);
      }
    } catch (error) {
      console.error('Error fetching blockchain incidents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchId) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/incidents/blockchain/${searchId}`);
      if (response.ok) {
        const data = await response.json();
        setIncidents([data]);
        setSelectedIncident(data.incidentId);
      } else {
        alert('Incident not found on blockchain');
      }
    } catch (error) {
      alert('Error searching incident');
    } finally {
      setLoading(false);
    }
  };

  const filteredIncidents = incidents.filter(incident => {
    if (filterType === 'all') return true;
    return incident.incidentType === filterType;
  });

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <h2 style={{ color: '#00d4ff', marginBottom: '20px' }}>Blockchain Explorer</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '30px'
      }}>
        <div style={{
          background: '#1a1a2e',
          padding: '20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff'
        }}>
          <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Search Incident</h3>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter incident ID"
              style={{
                flex: 1,
                padding: '10px',
                background: '#2a2a3e',
                border: '1px solid #333',
                borderRadius: '5px',
                color: '#fff'
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button
              onClick={handleSearch}
              style={{
                background: '#00d4ff',
                color: '#000',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '5px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              Search
            </button>
          </div>
        </div>

        <div style={{
          background: '#1a1a2e',
          padding: '20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff'
        }}>
          <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Filter by Type</h3>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            style={{
              width: '100%',
              padding: '10px',
              background: '#2a2a3e',
              border: '1px solid #333',
              borderRadius: '5px',
              color: '#fff'
            }}
          >
            <option value="all">All Types</option>
            <option value="overheating">Overheating</option>
            <option value="high_memory">High Memory</option>
            <option value="offline_service">Offline Service</option>
            <option value="network_anomaly">Network Anomaly</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p style={{ color: '#888' }}>Loading blockchain incidents...</p>
      ) : (
        <>
          <div style={{
            background: '#1a1a2e',
            padding: '20px',
            borderRadius: '8px',
            border: '1px solid #00d4ff',
            marginBottom: '20px'
          }}>
            <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>
              All Incidents on Blockchain ({filteredIncidents.length})
            </h3>
            {filteredIncidents.length === 0 ? (
              <p style={{ color: '#888' }}>No incidents found on blockchain</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {filteredIncidents.map((incident) => (
                  <div
                    key={incident.incidentId}
                    onClick={() => setSelectedIncident(incident.incidentId)}
                    style={{
                      background: selectedIncident === incident.incidentId ? '#2a2a3e' : '#2a2a3e',
                      padding: '15px',
                      borderRadius: '5px',
                      border: selectedIncident === incident.incidentId ? '2px solid #00d4ff' : '1px solid #333',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 'bold', color: '#00d4ff' }}>
                          {incident.incidentId}
                        </p>
                        <p style={{ margin: '5px 0', fontSize: '14px', color: '#888' }}>
                          {incident.incidentType} @ {incident.location}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ margin: 0, color: '#00ff88' }}>
                          {(incident.confidenceScore * 100).toFixed(1)}%
                        </p>
                        <p style={{ margin: '5px 0', fontSize: '12px', color: '#666' }}>
                          {new Date(incident.timestamp * 1000).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedIncident && (
            <IncidentBlockchain incidentId={selectedIncident} />
          )}
        </>
      )}
    </div>
  );
};

export default BlockchainExplorer;

