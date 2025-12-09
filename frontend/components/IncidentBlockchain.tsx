import React, { useState, useEffect } from 'react';

const API_BASE = 'http://localhost:3000/api';

interface IncidentBlockchainProps {
  incidentId: string;
  transactionHash?: string;
}

interface BlockchainIncident {
  incidentId: string;
  incidentType: string;
  location: string;
  rootCause: string;
  actionsTaken: string;
  confidenceScore: number;
  timestamp: number;
  reportHash: string;
  exists: boolean;
}

const IncidentBlockchain: React.FC<IncidentBlockchainProps> = ({ incidentId, transactionHash }) => {
  const [blockchainIncident, setBlockchainIncident] = useState<BlockchainIncident | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txUrl, setTxUrl] = useState<string>('');

  useEffect(() => {
    if (transactionHash) {
      fetchTransactionUrl(transactionHash);
    }
    if (incidentId) {
      fetchBlockchainIncident();
    }
  }, [incidentId, transactionHash]);

  const fetchTransactionUrl = async (hash: string) => {
    try {
      const response = await fetch(`${API_BASE}/blockchain/transaction/${hash}`);
      const data = await response.json();
      setTxUrl(data.url);
    } catch (error) {
      console.error('Error fetching transaction URL:', error);
    }
  };

  const fetchBlockchainIncident = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/incidents/blockchain/${incidentId}`);
      if (response.ok) {
        const data = await response.json();
        setBlockchainIncident(data);
      } else if (response.status === 503) {
        setError('Blockchain not connected');
      } else {
        setError('Incident not found on blockchain');
      }
    } catch (error) {
      setError('Failed to fetch blockchain data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        background: '#1a1a2e',
        padding: '20px',
        borderRadius: '8px',
        border: '1px solid #00d4ff'
      }}>
        <p style={{ color: '#888' }}>Loading blockchain data...</p>
      </div>
    );
  }

  return (
    <div style={{
      background: '#1a1a2e',
      padding: '20px',
      borderRadius: '8px',
      border: '1px solid #00d4ff',
      marginTop: '20px'
    }}>
      <h3 style={{ color: '#00ff88', marginBottom: '15px' }}>Blockchain Record</h3>

      {transactionHash && (
        <div style={{
          background: '#2a2a3e',
          padding: '15px',
          borderRadius: '5px',
          marginBottom: '15px'
        }}>
          <p style={{ margin: '5px 0' }}>
            <strong>Transaction Hash:</strong>
          </p>
          <p style={{ 
            fontFamily: 'monospace', 
            fontSize: '12px', 
            color: '#00d4ff',
            wordBreak: 'break-all',
            margin: '5px 0'
          }}>
            {transactionHash}
          </p>
          {txUrl && (
            <a 
              href={txUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ 
                color: '#00ff88', 
                textDecoration: 'none',
                fontSize: '14px'
              }}
            >
              View on Block Explorer →
            </a>
          )}
        </div>
      )}

      {error ? (
        <div style={{ color: '#ff4444' }}>
          <p>⚠️ {error}</p>
          {error === 'Incident not found on blockchain' && (
            <button
              onClick={fetchBlockchainIncident}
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
              Retry
            </button>
          )}
        </div>
      ) : blockchainIncident ? (
        <div>
          <div style={{
            background: '#2a2a3e',
            padding: '15px',
            borderRadius: '5px',
            marginBottom: '10px'
          }}>
            <p><strong>Type:</strong> {blockchainIncident.incidentType}</p>
            <p><strong>Location:</strong> {blockchainIncident.location}</p>
            <p><strong>Confidence:</strong> {(blockchainIncident.confidenceScore * 100).toFixed(1)}%</p>
            <p><strong>Timestamp:</strong> {new Date(blockchainIncident.timestamp * 1000).toLocaleString()}</p>
          </div>
          
          <div style={{
            background: '#2a2a3e',
            padding: '15px',
            borderRadius: '5px',
            marginBottom: '10px'
          }}>
            <p><strong>Root Cause:</strong></p>
            <p style={{ color: '#aaa', fontSize: '14px' }}>{blockchainIncident.rootCause}</p>
          </div>

          <div style={{
            background: '#2a2a3e',
            padding: '15px',
            borderRadius: '5px',
            marginBottom: '10px'
          }}>
            <p><strong>Actions Taken:</strong></p>
            <p style={{ color: '#aaa', fontSize: '14px' }}>{blockchainIncident.actionsTaken}</p>
          </div>

          <div style={{
            background: '#2a2a3e',
            padding: '15px',
            borderRadius: '5px'
          }}>
            <p><strong>Report Hash:</strong></p>
            <p style={{ 
              fontFamily: 'monospace', 
              fontSize: '11px', 
              color: '#00d4ff',
              wordBreak: 'break-all'
            }}>
              {blockchainIncident.reportHash}
            </p>
            <p style={{ fontSize: '12px', color: '#888', marginTop: '5px' }}>
              Use this hash to verify report integrity
            </p>
          </div>
        </div>
      ) : (
        <p style={{ color: '#888' }}>No blockchain data available</p>
      )}
    </div>
  );
};

export default IncidentBlockchain;

