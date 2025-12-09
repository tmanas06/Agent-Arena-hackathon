import React, { useState, useEffect, useRef } from 'react';

const API_BASE = 'http://localhost:3000/api';

const RobotCamera: React.FC = () => {
  const [imageData, setImageData] = useState<string | null>(null);
  const [timestamp, setTimestamp] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchCameraFeed = async () => {
    try {
      const response = await fetch(`${API_BASE}/visualization/camera`);
      const data = await response.json();
      setImageData(data.image);
      setTimestamp(data.timestamp);
    } catch (error) {
      console.error('Error fetching camera feed:', error);
    }
  };

  useEffect(() => {
    if (isStreaming) {
      fetchCameraFeed();
      intervalRef.current = setInterval(fetchCameraFeed, 1000); // Update every second
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isStreaming]);

  return (
    <div style={{
      background: '#1a1a2e',
      padding: '20px',
      borderRadius: '8px',
      border: '1px solid #00d4ff'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
        <h3 style={{ color: '#00ff88', margin: 0 }}>Robot Camera Feed</h3>
        <div>
          <button
            onClick={() => setIsStreaming(!isStreaming)}
            style={{
              background: isStreaming ? '#ff4444' : '#00ff88',
              color: isStreaming ? '#fff' : '#000',
              border: 'none',
              padding: '8px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold',
              marginRight: '10px'
            }}
          >
            {isStreaming ? 'Stop Stream' : 'Start Stream'}
          </button>
          <button
            onClick={fetchCameraFeed}
            style={{
              background: '#00d4ff',
              color: '#000',
              border: 'none',
              padding: '8px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Capture Now
          </button>
        </div>
      </div>

      {imageData ? (
        <div>
          <img
            src={imageData}
            alt="Robot camera feed"
            style={{
              width: '100%',
              maxWidth: '1280px',
              height: 'auto',
              border: '2px solid #00d4ff',
              borderRadius: '5px',
              background: '#000'
            }}
          />
          <p style={{ marginTop: '10px', color: '#888', fontSize: '14px' }}>
            Last update: {timestamp ? new Date(timestamp).toLocaleString() : 'N/A'}
          </p>
        </div>
      ) : (
        <div style={{
          width: '100%',
          height: '400px',
          background: '#000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px solid #333',
          borderRadius: '5px',
          color: '#666'
        }}>
          {isStreaming ? 'Loading camera feed...' : 'Camera feed stopped. Click "Start Stream" to begin.'}
        </div>
      )}
    </div>
  );
};

export default RobotCamera;

