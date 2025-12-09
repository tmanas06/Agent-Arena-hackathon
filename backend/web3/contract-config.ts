// Smart contract ABIs and configuration

import { ContractAddresses } from './types';

// IncidentRegistry ABI (minimal for TypeScript)
export const INCIDENT_REGISTRY_ABI = [
  "function recordIncident(string memory _incidentId, string memory _incidentType, string memory _location, string memory _rootCause, string memory _actionsTaken, uint256 _confidenceScore, bytes32 _reportHash) public",
  "function getIncident(string memory _incidentId) public view returns (tuple(string incidentId, string incidentType, string location, string rootCause, string actionsTaken, uint256 confidenceScore, uint256 timestamp, bytes32 reportHash, bool exists))",
  "function getAllIncidentIds() public view returns (string[] memory)",
  "function verifyIncidentHash(string memory _incidentId, bytes32 _hash) public view returns (bool)",
  "function getIncidentCount() public view returns (uint256)",
  "function setAgentAddress(address _agentAddress) public",
  "event IncidentRecorded(string indexed incidentId, string incidentType, string location, bytes32 reportHash, uint256 timestamp, address indexed recordedBy)"
];

// IncidentToken ABI
export const INCIDENT_TOKEN_ABI = [
  "function mintReward(address _agent, string memory _incidentId, uint256 _confidenceScore) public",
  "function getReputation(address _agent) public view returns (tuple(uint256 totalIncidents, uint256 successfulResolutions, uint256 totalRewards, uint256 reputationScore))",
  "function getAllAgents() public view returns (address[] memory)",
  "function getLeaderboard(uint256 _topN) public view returns (address[] memory, uint256[] memory)",
  "function balanceOf(address account) public view returns (uint256)",
  "function totalSupply() public view returns (uint256)",
  "event RewardMinted(address indexed agent, uint256 amount, string indexed incidentId, uint256 reputationScore)"
];

// Network configurations
export const NETWORKS = {
  sepolia: {
    name: 'Sepolia Testnet',
    chainId: 11155111,
    rpcUrl: process.env.RPC_URL || 'https://sepolia.infura.io/v3/YOUR_PROJECT_ID',
    blockExplorer: 'https://sepolia.etherscan.io'
  },
  polygon: {
    name: 'Polygon Mumbai',
    chainId: 80001,
    rpcUrl: process.env.RPC_URL || 'https://polygon-mumbai.infura.io/v3/YOUR_PROJECT_ID',
    blockExplorer: 'https://mumbai.polygonscan.com'
  },
  localhost: {
    name: 'Localhost',
    chainId: 31337,
    rpcUrl: 'http://127.0.0.1:8545',
    blockExplorer: 'http://localhost:8545'
  }
};

// Get contract addresses from environment or return defaults
export function getContractAddresses(): ContractAddresses {
  return {
    incidentRegistry: process.env.INCIDENT_REGISTRY_ADDRESS || '',
    incidentToken: process.env.INCIDENT_TOKEN_ADDRESS || ''
  };
}

// Get current network
export function getCurrentNetwork() {
  const networkName = (process.env.BLOCKCHAIN_NETWORK || 'sepolia').toLowerCase();
  return NETWORKS[networkName as keyof typeof NETWORKS] || NETWORKS.sepolia;
}

