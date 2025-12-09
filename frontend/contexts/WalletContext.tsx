import React, { createContext, useContext, useState, ReactNode } from 'react';

interface WalletState {
  connected: boolean;
  address: string | null;
  chainId: number | null;
  networkName: string | null;
  error: string | null;
}

interface WalletContextType {
  wallet: WalletState;
  setWallet: (wallet: WalletState | ((prev: WalletState) => WalletState)) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

interface WalletProviderProps {
  children: ReactNode;
}

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
  const [wallet, setWalletState] = useState<WalletState>({
    connected: false,
    address: null,
    chainId: null,
    networkName: null,
    error: null,
  });

  const setWallet = (value: WalletState | ((prev: WalletState) => WalletState)) => {
    if (typeof value === 'function') {
      setWalletState(value);
    } else {
      setWalletState(value);
    }
  };

  return (
    <WalletContext.Provider value={{ wallet, setWallet }}>
      {children}
    </WalletContext.Provider>
  );
};

