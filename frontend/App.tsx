import React, { useState } from 'react';
import { WalletProvider } from './contexts/WalletContext';
import Dashboard from './pages/dashboard';
import RobotView from './pages/robot-view';
import Reports from './pages/reports';
import BlockchainExplorer from './pages/blockchain-explorer';
import WalletConnector from './components/WalletConnector';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'robot' | 'reports' | 'blockchain'>('dashboard');

  return (
    <WalletProvider>
      <div style={{ minHeight: '100vh', background: '#0a0e27', color: '#e0e0e0' }}>
      <nav style={{
        background: '#1a1a2e',
        padding: '15px 30px',
        borderBottom: '2px solid #00d4ff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ margin: 0, color: '#00d4ff', fontSize: '24px' }}>
          Autonomous Field Engineer
        </h1>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <button
            onClick={() => setCurrentPage('dashboard')}
            style={{
              background: currentPage === 'dashboard' ? '#00d4ff' : 'transparent',
              color: currentPage === 'dashboard' ? '#000' : '#00d4ff',
              border: '1px solid #00d4ff',
              padding: '8px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Dashboard
          </button>
          <button
            onClick={() => setCurrentPage('robot')}
            style={{
              background: currentPage === 'robot' ? '#00d4ff' : 'transparent',
              color: currentPage === 'robot' ? '#000' : '#00d4ff',
              border: '1px solid #00d4ff',
              padding: '8px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Robot View
          </button>
          <button
            onClick={() => setCurrentPage('reports')}
            style={{
              background: currentPage === 'reports' ? '#00d4ff' : 'transparent',
              color: currentPage === 'reports' ? '#000' : '#00d4ff',
              border: '1px solid #00d4ff',
              padding: '8px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Reports
          </button>
          <button
            onClick={() => setCurrentPage('blockchain')}
            style={{
              background: currentPage === 'blockchain' ? '#00d4ff' : 'transparent',
              color: currentPage === 'blockchain' ? '#000' : '#00d4ff',
              border: '1px solid #00d4ff',
              padding: '8px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Blockchain
          </button>
          <WalletConnector />
        </div>
      </nav>

      <main style={{ padding: '20px' }}>
        {currentPage === 'dashboard' && <Dashboard />}
        {currentPage === 'robot' && <RobotView />}
        {currentPage === 'reports' && <Reports />}
        {currentPage === 'blockchain' && <BlockchainExplorer />}
      </main>
      </div>
    </WalletProvider>
  );
};

export default App;

