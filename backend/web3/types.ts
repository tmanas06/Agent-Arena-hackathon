// Web3 types and interfaces

export interface IncidentBlockchainData {
  incidentId: string;
  incidentType: string;
  location: string;
  rootCause: string;
  actionsTaken: string;
  confidenceScore: number; // 0-10000
  reportHash: string;
  timestamp: number;
}

export interface BlockchainTransaction {
  hash: string;
  blockNumber?: number;
  confirmations: number;
  status: 'pending' | 'confirmed' | 'failed';
  gasUsed?: number;
  gasPrice?: string;
}

export interface AgentReputation {
  address: string;
  totalIncidents: number;
  successfulResolutions: number;
  totalRewards: string;
  reputationScore: number;
}

export interface NetworkConfig {
  name: string;
  chainId: number;
  rpcUrl: string;
  blockExplorer: string;
}

export interface ContractAddresses {
  incidentRegistry: string;
  incidentToken: string;
}

