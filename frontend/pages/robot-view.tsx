import React, { useState, useEffect } from 'react';
import RobotCamera from '../components/RobotCamera';

const API_BASE = 'http://localhost:3000/api';

interface RobotStatus {
  position: { x: number; y: number; z: number };
  battery_level: number;
  current_zone: string;
  status: string;
}

const RobotView: React.FC = () => {
  const [robotStatus, setRobotStatus] = useState<RobotStatus | null>(null);
  const [scene, setScene] = useState<any>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await fetch(`${API_BASE}/robot/status`);
        const data = await response.json();
        setRobotStatus(data);
      } catch (error) {
        console.error('Error fetching robot status:', error);
      }
    };

    const fetchScene = async () => {
      try {
        const response = await fetch(`${API_BASE}/visualization/scene`);
        const data = await response.json();
        setScene(data);
      } catch (error) {
        console.error('Error fetching scene:', error);
      }
    };

    fetchStatus();
    fetchScene();

    const interval = setInterval(() => {
      fetchStatus();
      fetchScene();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleCharge = async () => {
    try {
      await fetch(`${API_BASE}/robot/charge`, { method: 'POST' });
      alert('Charging initiated');
    } catch (error) {
      console.error('Error charging:', error);
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <h2 style={{ color: '#00d4ff', marginBottom: '20px' }}>Robot Status & Camera</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '20px'
      }}>
        <div style={{
          background: '#1a1a2e',
          padding: '20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff'
        }}>
          <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Robot Status</h3>
          {robotStatus ? (
            <div>
              <p><strong>Position:</strong> ({robotStatus.position.x.toFixed(2)}, {robotStatus.position.y.toFixed(2)}, {robotStatus.position.z.toFixed(2)})</p>
              <p><strong>Zone:</strong> {robotStatus.current_zone}</p>
              <p><strong>Status:</strong> <span style={{ color: '#00ff88' }}>{robotStatus.status}</span></p>
              <div style={{ marginTop: '15px' }}>
                <p><strong>Battery:</strong> {robotStatus.battery_level.toFixed(1)}%</p>
                <div style={{
                  width: '100%',
                  height: '20px',
                  background: '#333',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  marginTop: '5px'
                }}>
                  <div style={{
                    width: `${robotStatus.battery_level}%`,
                    height: '100%',
                    background: robotStatus.battery_level > 20 ? '#00ff88' : '#ff4444',
                    transition: 'width 0.3s'
                  }} />
                </div>
                {robotStatus.battery_level < 20 && (
                  <button
                    onClick={handleCharge}
                    style={{
                      marginTop: '10px',
                      background: '#00d4ff',
                      color: '#000',
                      border: 'none',
                      padding: '8px 15px',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    Charge Battery
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p>Loading robot status...</p>
          )}
        </div>

        <div style={{
          background: '#1a1a2e',
          padding: '20px',
          borderRadius: '8px',
          border: '1px solid #00d4ff'
        }}>
          <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Scene Overview</h3>
          {scene ? (
            <div>
              <p><strong>Active Incidents:</strong> {scene.active_incidents.length}</p>
              <p><strong>Racks Monitored:</strong> {scene.racks.length}</p>
              <div style={{ marginTop: '15px', fontSize: '14px' }}>
                {scene.racks.map((rack: any) => (
                  <div key={rack.id} style={{ marginBottom: '10px', padding: '10px', background: '#2a2a3e', borderRadius: '5px' }}>
                    <p><strong>{rack.id}</strong> - LED: <span style={{ color: rack.led_color === 'red' ? '#ff4444' : '#00ff88' }}>{rack.led_color}</span></p>
                    {rack.temperature && <p>Temp: {rack.temperature}°C</p>}
                    {rack.memory_usage && <p>Memory: {rack.memory_usage}%</p>}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p>Loading scene data...</p>
          )}
        </div>
      </div>

      <RobotCamera />
    </div>
  );
};

export default RobotView;

