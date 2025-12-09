// Web3 utility functions

import { ethers } from 'ethers';
import { IncidentBlockchainData } from './types';

/**
 * Hash incident report using Keccak256
 * @param reportData Report data to hash
 * @returns Keccak256 hash as hex string
 */
export function hashIncidentReport(reportData: string): string {
  return ethers.keccak256(ethers.toUtf8Bytes(reportData));
}

/**
 * Convert bytes32 hash to string
 */
export function bytes32ToString(hash: string): string {
  return hash;
}

/**
 * Convert string to bytes32
 */
export function stringToBytes32(str: string): string {
  return ethers.zeroPadValue(ethers.toUtf8Bytes(str), 32);
}

/**
 * Format confidence score (0-1) to contract format (0-10000)
 */
export function formatConfidenceScore(confidence: number): bigint {
  // Clamp between 0 and 1
  const clamped = Math.max(0, Math.min(1, confidence));
  // Convert to 0-10000 range
  return BigInt(Math.floor(clamped * 10000));
}

/**
 * Parse confidence score from contract (0-10000) to 0-1
 */
export function parseConfidenceScore(score: bigint): number {
  return Number(score) / 10000;
}

/**
 * Encode incident data for contract call
 */
export function encodeIncidentData(data: IncidentBlockchainData): {
  incidentId: string;
  incidentType: string;
  location: string;
  rootCause: string;
  actionsTaken: string;
  confidenceScore: bigint;
  reportHash: string;
} {
  return {
    incidentId: data.incidentId,
    incidentType: data.incidentType,
    location: data.location,
    rootCause: data.rootCause,
    actionsTaken: data.actionsTaken,
    confidenceScore: formatConfidenceScore(data.confidenceScore),
    reportHash: data.reportHash
  };
}

/**
 * Estimate gas for transaction
 */
export async function estimateGas(
  contract: ethers.Contract,
  method: string,
  ...args: any[]
): Promise<bigint> {
  try {
    return await contract[method].estimateGas(...args);
  } catch (error) {
    console.error('Gas estimation failed:', error);
    throw error;
  }
}

/**
 * Wait for transaction confirmation
 */
export async function waitForConfirmation(
  tx: ethers.ContractTransactionResponse,
  confirmations: number = 1
): Promise<ethers.ContractTransactionReceipt> {
  const receipt = await tx.wait(confirmations);
  if (!receipt) {
    throw new Error('Transaction receipt is null');
  }
  return receipt;
}

/**
 * Format error message from blockchain transaction
 */
export function formatBlockchainError(error: any): string {
  if (error.reason) {
    return error.reason;
  }
  if (error.message) {
    return error.message;
  }
  return 'Unknown blockchain error';
}

/**
 * Get block explorer URL for transaction
 */
export function getBlockExplorerUrl(txHash: string, network: string): string {
  const explorers: Record<string, string> = {
    sepolia: `https://sepolia.etherscan.io/tx/${txHash}`,
    polygon: `https://mumbai.polygonscan.com/tx/${txHash}`,
    localhost: `http://localhost:8545/tx/${txHash}`
  };
  return explorers[network.toLowerCase()] || `https://etherscan.io/tx/${txHash}`;
}

