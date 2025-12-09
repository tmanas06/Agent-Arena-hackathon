import React, { useState, useEffect } from 'react';
import { useWallet } from '../contexts/WalletContext';

const API_BASE = 'http://localhost:3000/api';

interface BlockchainStatus {
  connected: boolean;
  network: string;
  chainId: number;
  walletAddress: string;
  blockExplorer: string;
}

const BlockchainPanel: React.FC = () => {
  const { wallet: frontendWallet } = useWallet();
  const [status, setStatus] = useState<BlockchainStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await fetch(`${API_BASE}/blockchain/status`);
        const data = await response.json();
        setStatus(data);
      } catch (error) {
        console.error('Error fetching blockchain status:', error);
        setStatus({
          connected: false,
          network: 'Unknown',
          chainId: 0,
          walletAddress: '',
          blockExplorer: ''
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 10000); // Update every 10 seconds

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{
        background: '#1a1a2e',
        padding: '20px',
        borderRadius: '8px',
        border: '1px solid #00d4ff'
      }}>
        <p style={{ color: '#888' }}>Loading blockchain status...</p>
      </div>
    );
  }

  // Determine overall status
  const frontendConnected = frontendWallet.connected;
  const backendConnected = status?.connected || false;
  const overallConnected = frontendConnected && backendConnected;
  const isSepolia = frontendWallet.chainId === 11155111 || status?.chainId === 11155111;

  return (
    <div style={{
      background: '#1a1a2e',
      padding: '20px',
      borderRadius: '8px',
      border: `1px solid ${overallConnected ? '#00ff88' : frontendConnected ? '#ffaa00' : '#ff4444'}`
    }}>
      <h3 style={{ 
        color: overallConnected ? '#00ff88' : frontendConnected ? '#ffaa00' : '#ff4444',
        marginBottom: '15px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
      }}>
        <span style={{
          width: '12px',
          height: '12px',
          borderRadius: '50%',
          background: overallConnected ? '#00ff88' : frontendConnected ? '#ffaa00' : '#ff4444',
          display: 'inline-block',
          boxShadow: overallConnected ? '0 0 10px #00ff88' : 'none'
        }} />
        Blockchain Status
      </h3>

      {/* Frontend Wallet Status */}
      <div style={{ marginBottom: '15px', paddingBottom: '15px', borderBottom: '1px solid #333' }}>
        <p style={{ fontSize: '12px', color: '#888', marginBottom: '8px', fontWeight: 'bold' }}>
          FRONTEND WALLET (MetaMask)
        </p>
        {frontendConnected ? (
          <div>
            <p>
              <strong>Status:</strong> 
              <span style={{ color: '#00ff88', marginLeft: '10px' }}>✅ Connected</span>
            </p>
            <p>
              <strong>Address:</strong> 
              <span style={{ 
                color: '#00ff88', 
                fontFamily: 'monospace',
                fontSize: '12px',
                marginLeft: '10px'
              }}>
                {frontendWallet.address ? `${frontendWallet.address.slice(0, 6)}...${frontendWallet.address.slice(-4)}` : 'N/A'}
              </span>
            </p>
            <p>
              <strong>Network:</strong> 
              <span style={{ color: '#00d4ff', marginLeft: '10px' }}>
                {frontendWallet.networkName || `Chain ${frontendWallet.chainId}`}
                {!isSepolia && frontendWallet.chainId !== 11155111 && (
                  <span style={{ color: '#ffaa00', marginLeft: '10px' }}>(Not Sepolia)</span>
                )}
              </span>
            </p>
          </div>
        ) : (
          <div>
            <p style={{ color: '#ff4444' }}>⚠️ Wallet not connected</p>
            <p style={{ color: '#888', fontSize: '12px', marginTop: '5px' }}>
              Click "Connect Wallet" in the navigation bar
            </p>
          </div>
        )}
      </div>

      {/* Backend Blockchain Status */}
      <div>
        <p style={{ fontSize: '12px', color: '#888', marginBottom: '8px', fontWeight: 'bold' }}>
          BACKEND BLOCKCHAIN (Server)
        </p>
        {backendConnected ? (
          <div>
            <p>
              <strong>Status:</strong> 
              <span style={{ color: '#00ff88', marginLeft: '10px' }}>✅ Connected</span>
            </p>
            <p><strong>Network:</strong> <span style={{ color: '#00d4ff' }}>{status?.network}</span></p>
            <p><strong>Chain ID:</strong> {status?.chainId}</p>
            {status?.walletAddress && (
              <p>
                <strong>Server Wallet:</strong> 
                <span style={{ 
                  color: '#00ff88', 
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  marginLeft: '10px'
                }}>
                  {status.walletAddress.slice(0, 6)}...{status.walletAddress.slice(-4)}
                </span>
              </p>
            )}
            {status?.blockExplorer && (
              <p style={{ marginTop: '10px' }}>
                <a 
                  href={status.blockExplorer} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  style={{ color: '#00d4ff', textDecoration: 'none' }}
                >
                  View on Block Explorer →
                </a>
              </p>
            )}
          </div>
        ) : (
          <div>
            <p style={{ color: '#ff4444' }}>⚠️ Backend blockchain not connected</p>
            <p style={{ color: '#888', fontSize: '12px', marginTop: '5px' }}>
              Configure RPC_URL and PRIVATE_KEY in .env to enable backend blockchain features
            </p>
            <p style={{ color: '#888', fontSize: '11px', marginTop: '5px', fontStyle: 'italic' }}>
              Note: Frontend wallet connection is separate from backend blockchain connection.
              Backend connection is needed for recording incidents on-chain.
            </p>
          </div>
        )}
      </div>

      {/* Overall Status Summary */}
      {frontendConnected && !backendConnected && (
        <div style={{
          marginTop: '15px',
          padding: '10px',
          background: '#2a1a1a',
          borderRadius: '5px',
          border: '1px solid #ffaa00'
        }}>
          <p style={{ color: '#ffaa00', fontSize: '12px', margin: 0 }}>
            💡 <strong>Tip:</strong> Your wallet is connected, but the backend needs RPC_URL and PRIVATE_KEY 
            configured to record incidents on the blockchain.
          </p>
        </div>
      )}
    </div>
  );
};

export default BlockchainPanel;

