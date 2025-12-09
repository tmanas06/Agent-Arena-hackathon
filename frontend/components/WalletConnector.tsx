import React, { useState, useEffect } from 'react';
import { useWallet } from '../contexts/WalletContext';

interface WalletState {
  connected: boolean;
  address: string | null;
  chainId: number | null;
  networkName: string | null;
  error: string | null;
}

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      request: (args: { method: string; params?: any[] }) => Promise<any>;
      on: (event: string, handler: (...args: any[]) => void) => void;
      removeListener: (event: string, handler: (...args: any[]) => void) => void;
      selectedAddress: string | null;
      chainId: string | null;
    };
  }
}

const SEPOLIA_CHAIN_ID = '0xaa36a7'; // 11155111 in hex
const SEPOLIA_NETWORK = {
  chainId: SEPOLIA_CHAIN_ID,
  chainName: 'Sepolia',
  nativeCurrency: {
    name: 'Ether',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['https://sepolia.infura.io/v3/'],
  blockExplorerUrls: ['https://sepolia.etherscan.io/'],
};

const WalletConnector: React.FC = () => {
  const { wallet, setWallet } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  // Check if MetaMask is installed
  const isMetaMaskInstalled = (): boolean => {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask === true;
  };

  // Get network name from chain ID
  const getNetworkName = (chainId: number | null): string => {
    if (!chainId) return 'Unknown';
    switch (chainId) {
      case 1:
        return 'Ethereum Mainnet';
      case 11155111:
        return 'Sepolia';
      case 5:
        return 'Goerli';
      case 137:
        return 'Polygon';
      case 80001:
        return 'Mumbai';
      default:
        return `Chain ${chainId}`;
    }
  };

  // Check connection status on mount
  useEffect(() => {
    if (!isMetaMaskInstalled()) {
      return;
    }

    const checkConnection = async () => {
      try {
        const accounts = await window.ethereum!.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
          const chainId = await window.ethereum!.request({ method: 'eth_chainId' });
          const chainIdNum = parseInt(chainId, 16);
          setWallet({
            connected: true,
            address: accounts[0],
            chainId: chainIdNum,
            networkName: getNetworkName(chainIdNum),
            error: null,
          });
        }
      } catch (error) {
        console.error('Error checking wallet connection:', error);
      }
    };

    checkConnection();

    // Listen for account changes
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        setWallet({
          connected: false,
          address: null,
          chainId: null,
          networkName: null,
          error: null,
        });
      } else {
        setWallet((prev: WalletState) => ({
          ...prev,
          address: accounts[0],
        }));
      }
    };

    // Listen for chain changes
    const handleChainChanged = (chainId: string) => {
      const chainIdNum = parseInt(chainId, 16);
      setWallet((prev: WalletState) => ({
        ...prev,
        chainId: chainIdNum,
        networkName: getNetworkName(chainIdNum),
      }));
    };

    window.ethereum!.on('accountsChanged', handleAccountsChanged);
    window.ethereum!.on('chainChanged', handleChainChanged);

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  // Connect wallet
  const connectWallet = async () => {
    if (!isMetaMaskInstalled()) {
      setWallet((prev: WalletState) => ({
        ...prev,
        error: 'MetaMask is not installed. Please install MetaMask to connect your wallet.',
      }));
      return;
    }

    setIsConnecting(true);
    setWallet((prev: WalletState) => ({ ...prev, error: null }));

    try {
      // Request account access
      const accounts = await window.ethereum!.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length === 0) {
        throw new Error('No accounts found');
      }

      // Get chain ID
      const chainId = await window.ethereum!.request({ method: 'eth_chainId' });
      const chainIdNum = parseInt(chainId, 16);
      setWallet({
        connected: true,
        address: accounts[0],
        chainId: chainIdNum,
        networkName: getNetworkName(chainIdNum),
        error: null,
      });

      // Check if on Sepolia, if not, prompt to switch
      if (chainIdNum !== 11155111) {
        const switchToSepolia = window.confirm(
          'You are not on Sepolia testnet. Would you like to switch to Sepolia?'
        );
        if (switchToSepolia) {
          await switchToSepoliaNetwork();
        }
      }
    } catch (error: any) {
      console.error('Error connecting wallet:', error);
      setWallet((prev: WalletState) => ({
        ...prev,
        error: error.message || 'Failed to connect wallet',
      }));
    } finally {
      setIsConnecting(false);
    }
  };

  // Switch to Sepolia network
  const switchToSepoliaNetwork = async () => {
    if (!isMetaMaskInstalled()) {
      return;
    }

    try {
      await window.ethereum!.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      });
    } catch (switchError: any) {
      // This error code indicates that the chain has not been added to MetaMask
      if (switchError.code === 4902) {
        try {
          await window.ethereum!.request({
            method: 'wallet_addEthereumChain',
            params: [SEPOLIA_NETWORK],
          });
        } catch (addError) {
          console.error('Error adding Sepolia network:', addError);
          setWallet((prev: WalletState) => ({
            ...prev,
            error: 'Failed to add Sepolia network to MetaMask',
          }));
        }
      } else {
        console.error('Error switching to Sepolia:', switchError);
        setWallet((prev: WalletState) => ({
          ...prev,
          error: 'Failed to switch to Sepolia network',
        }));
      }
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setWallet({
      connected: false,
      address: null,
      chainId: null,
      networkName: null,
      error: null,
    });
  };

  // Format address for display
  const formatAddress = (address: string | null): string => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (!isMetaMaskInstalled()) {
    return (
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => window.open('https://metamask.io/download/', '_blank')}
          style={{
            background: '#ff6b6b',
            color: '#fff',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '5px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
          title="Install MetaMask"
        >
          <span>🦊</span>
          <span>Install MetaMask</span>
        </button>
      </div>
    );
  }

  if (wallet.connected) {
    return (
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div
          style={{
            background: '#1a1a2e',
            padding: '6px 12px',
            borderRadius: '5px',
            border: '1px solid #00ff88',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: wallet.chainId === 11155111 ? '#00ff88' : '#ffaa00',
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: '12px', color: '#00ff88', fontFamily: 'monospace' }}>
            {formatAddress(wallet.address)}
          </span>
          {wallet.chainId !== 11155111 && (
            <button
              onClick={switchToSepoliaNetwork}
              style={{
                background: 'transparent',
                color: '#ffaa00',
                border: '1px solid #ffaa00',
                padding: '2px 8px',
                borderRadius: '3px',
                cursor: 'pointer',
                fontSize: '10px',
                marginLeft: '5px',
              }}
              title="Switch to Sepolia"
            >
              Switch to Sepolia
            </button>
          )}
        </div>
        <button
          onClick={disconnectWallet}
          style={{
            background: 'transparent',
            color: '#ff4444',
            border: '1px solid #ff4444',
            padding: '8px 16px',
            borderRadius: '5px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '14px',
          }}
          title="Disconnect Wallet"
        >
          Disconnect
        </button>
        {wallet.error && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: '5px',
              background: '#ff4444',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: '5px',
              fontSize: '12px',
              whiteSpace: 'nowrap',
              zIndex: 1000,
            }}
          >
            {wallet.error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={connectWallet}
        disabled={isConnecting}
        style={{
          background: isConnecting ? '#666' : '#00d4ff',
          color: '#000',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '5px',
          cursor: isConnecting ? 'not-allowed' : 'pointer',
          fontWeight: 'bold',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
        title="Connect MetaMask Wallet"
      >
        <span>🦊</span>
        <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
      </button>
      {wallet.error && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '5px',
            background: '#ff4444',
            color: '#fff',
            padding: '8px 12px',
            borderRadius: '5px',
            fontSize: '12px',
            whiteSpace: 'nowrap',
            zIndex: 1000,
          }}
        >
          {wallet.error}
        </div>
      )}
    </div>
  );
};

export default WalletConnector;

