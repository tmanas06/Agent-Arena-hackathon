// VALIDATE: Blockchain service for recording incidents on-chain
// Handles contract interactions, transaction management, and event listening

import { ethers } from 'ethers';
import { 
  IncidentBlockchainData, 
  BlockchainTransaction, 
  AgentReputation,
  NetworkConfig 
} from './types';
import { 
  INCIDENT_REGISTRY_ABI, 
  INCIDENT_TOKEN_ABI, 
  getContractAddresses,
  getCurrentNetwork 
} from './contract-config';
import { 
  hashIncidentReport, 
  encodeIncidentData,
  estimateGas,
  waitForConfirmation,
  formatBlockchainError,
  getBlockExplorerUrl
} from './web3-utils';

export class BlockchainService {
  private provider?: ethers.JsonRpcProvider;
  private wallet?: ethers.Wallet;
  private incidentRegistry?: ethers.Contract;
  private incidentToken?: ethers.Contract;
  private network: NetworkConfig;
  private isConnected: boolean = false;

  constructor() {
    this.network = getCurrentNetwork();
    
    // Initialize provider
    if (!process.env.RPC_URL) {
      console.warn('⚠️  RPC_URL not set - blockchain features disabled');
      this.isConnected = false;
      return;
    }

    try {
      this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
      this.isConnected = true;
    } catch (error) {
      console.error('Failed to initialize blockchain provider:', error);
      this.isConnected = false;
      return;
    }

    // Initialize wallet
    if (!process.env.PRIVATE_KEY) {
      console.warn('⚠️  PRIVATE_KEY not set - blockchain features disabled');
      this.isConnected = false;
      return;
    }

    try {
      this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
      console.log(`🔗 Connected to blockchain: ${this.network.name}`);
      console.log(`📝 Agent wallet: ${this.wallet.address}`);
    } catch (error) {
      console.error('Failed to initialize wallet:', error);
      this.isConnected = false;
      return;
    }

    // Initialize contracts
    const addresses = getContractAddresses();
    
    if (addresses.incidentRegistry) {
      this.incidentRegistry = new ethers.Contract(
        addresses.incidentRegistry,
        INCIDENT_REGISTRY_ABI,
        this.wallet
      );
    }

    if (addresses.incidentToken) {
      this.incidentToken = new ethers.Contract(
        addresses.incidentToken,
        INCIDENT_TOKEN_ABI,
        this.wallet
      );
    }
  }

  /**
   * Check if blockchain is connected
   */
  isBlockchainConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Get network information
   */
  getNetworkInfo(): NetworkConfig {
    return this.network;
  }

  /**
   * Get wallet address
   */
  getWalletAddress(): string {
    return this.wallet ? this.wallet.address : '';
  }

  /**
   * Record incident on blockchain
   */
  async recordIncident(
    incidentData: IncidentBlockchainData,
    reportContent: string
  ): Promise<BlockchainTransaction> {
    if (!this.isConnected || !this.incidentRegistry) {
      throw new Error('Blockchain not connected');
    }

    try {
      // Hash the report
      const reportHash = hashIncidentReport(reportContent);
      
      // Encode data
      const encoded = encodeIncidentData({
        ...incidentData,
        reportHash
      });

      // Estimate gas
      const gasEstimate = await estimateGas(
        this.incidentRegistry!,
        'recordIncident',
        encoded.incidentId,
        encoded.incidentType,
        encoded.location,
        encoded.rootCause,
        encoded.actionsTaken,
        encoded.confidenceScore,
        encoded.reportHash
      );

      // Send transaction
      const tx = await this.incidentRegistry!.recordIncident(
        encoded.incidentId,
        encoded.incidentType,
        encoded.location,
        encoded.rootCause,
        encoded.actionsTaken,
        encoded.confidenceScore,
        encoded.reportHash,
        {
          gasLimit: gasEstimate * BigInt(120) / BigInt(100) // Add 20% buffer
        }
      );

      console.log(`📝 Recording incident on blockchain: ${tx.hash}`);

      // Wait for confirmation
      const receipt = await waitForConfirmation(tx, 1);

      // Mint reward token if confidence is high enough
      if (encoded.confidenceScore >= BigInt(7000) && this.incidentToken && this.wallet) {
        try {
          await this.mintReward(encoded.incidentId, Number(encoded.confidenceScore));
        } catch (error) {
          console.warn('Failed to mint reward token:', error);
          // Don't fail the whole operation if reward minting fails
        }
      }

      if (!receipt) {
        throw new Error('Transaction receipt is null');
      }

      // Get confirmations - in ethers v6, it's a property
      const confirmations = typeof receipt.confirmations === 'number' 
        ? receipt.confirmations 
        : 1;

      return {
        hash: receipt.hash,
        blockNumber: receipt.blockNumber,
        confirmations: Number(confirmations),
        status: 'confirmed' as const,
        gasUsed: receipt.gasUsed ? Number(receipt.gasUsed) : undefined,
        gasPrice: receipt.gasPrice?.toString()
      };
    } catch (error) {
      console.error('Failed to record incident on blockchain:', error);
      throw new Error(`Blockchain recording failed: ${formatBlockchainError(error)}`);
    }
  }

  /**
   * Mint reward token for successful resolution
   */
  async mintReward(incidentId: string, confidenceScore: number): Promise<string> {
    if (!this.isConnected || !this.incidentToken) {
      return '';
    }

    try {
      if (!this.wallet) {
        throw new Error('Wallet not initialized');
      }
      const tx = await this.incidentToken!.mintReward(
        this.wallet.address,
        incidentId,
        confidenceScore
      );
      await waitForConfirmation(tx, 1);
      return tx.hash;
    } catch (error) {
      console.error('Failed to mint reward:', error);
      throw error;
    }
  }

  /**
   * Get incident from blockchain
   */
  async getIncident(incidentId: string): Promise<any> {
    if (!this.isConnected || !this.incidentRegistry) {
      throw new Error('Blockchain not connected');
    }

    try {
      const incident = await this.incidentRegistry.getIncident(incidentId);
      return {
        incidentId: incident.incidentId,
        incidentType: incident.incidentType,
        location: incident.location,
        rootCause: incident.rootCause,
        actionsTaken: incident.actionsTaken,
        confidenceScore: Number(incident.confidenceScore) / 10000,
        timestamp: Number(incident.timestamp),
        reportHash: incident.reportHash,
        exists: incident.exists
      };
    } catch (error) {
      throw new Error(`Failed to get incident: ${formatBlockchainError(error)}`);
    }
  }

  /**
   * Get all incident IDs from blockchain
   */
  async getAllIncidentIds(): Promise<string[]> {
    if (!this.isConnected || !this.incidentRegistry) {
      return [];
    }

    try {
      return await this.incidentRegistry.getAllIncidentIds();
    } catch (error) {
      console.error('Failed to get incident IDs:', error);
      return [];
    }
  }

  /**
   * Verify incident hash
   */
  async verifyIncidentHash(incidentId: string, hash: string): Promise<boolean> {
    if (!this.isConnected || !this.incidentRegistry) {
      return false;
    }

    try {
      return await this.incidentRegistry.verifyIncidentHash(incidentId, hash);
    } catch (error) {
      console.error('Failed to verify hash:', error);
      return false;
    }
  }

  /**
   * Get agent reputation
   */
  async getAgentReputation(agentAddress?: string): Promise<AgentReputation | null> {
    if (!this.isConnected || !this.incidentToken || !this.wallet) {
      return null;
    }

    try {
      const address = agentAddress || this.wallet.address;
      const reputation = await this.incidentToken.getReputation(address);
      
      return {
        address,
        totalIncidents: Number(reputation.totalIncidents),
        successfulResolutions: Number(reputation.successfulResolutions),
        totalRewards: reputation.totalRewards.toString(),
        reputationScore: Number(reputation.reputationScore) / 10000
      };
    } catch (error) {
      console.error('Failed to get reputation:', error);
      return null;
    }
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard(topN: number = 10): Promise<Array<{ address: string; score: number }>> {
    if (!this.isConnected || !this.incidentToken) {
      return [];
    }

    try {
      const [addresses, scores] = await this.incidentToken!.getLeaderboard(topN);
      return addresses.map((addr: string, i: number) => ({
        address: addr,
        score: Number(scores[i]) / 10000
      }));
    } catch (error) {
      console.error('Failed to get leaderboard:', error);
      return [];
    }
  }

  /**
   * Get block explorer URL for transaction
   */
  getTransactionUrl(txHash: string): string {
    return getBlockExplorerUrl(txHash, this.network.name);
  }

  /**
   * Get current gas price
   */
  async getGasPrice(): Promise<string> {
    if (!this.isConnected || !this.provider) {
      return '0';
    }

    try {
      const feeData = await this.provider.getFeeData();
      return feeData.gasPrice?.toString() || '0';
    } catch (error) {
      console.error('Failed to get gas price:', error);
      return '0';
    }
  }
}

// Singleton instance
let blockchainServiceInstance: BlockchainService | null = null;

export function getBlockchainService(): BlockchainService {
  if (!blockchainServiceInstance) {
    blockchainServiceInstance = new BlockchainService();
  }
  return blockchainServiceInstance;
}

