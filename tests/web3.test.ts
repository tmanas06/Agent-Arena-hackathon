// VALIDATE: Web3 and blockchain integration tests

import { getBlockchainService } from '../backend/web3/blockchain-service';
import { hashIncidentReport, formatConfidenceScore } from '../backend/web3/web3-utils';

describe('Web3 Integration', () => {
  let blockchainService: ReturnType<typeof getBlockchainService>;

  beforeAll(() => {
    blockchainService = getBlockchainService();
  });

  test('should initialize blockchain service', () => {
    expect(blockchainService).toBeDefined();
  });

  test('should check blockchain connection status', () => {
    const isConnected = blockchainService.isBlockchainConnected();
    expect(typeof isConnected).toBe('boolean');
  });

  test('should get network information', () => {
    const network = blockchainService.getNetworkInfo();
    expect(network).toBeDefined();
    expect(network.name).toBeDefined();
    expect(network.chainId).toBeDefined();
  });

  test('should hash incident report', () => {
    const report = 'Test incident report';
    const hash = hashIncidentReport(report);
    expect(hash).toBeDefined();
    expect(hash.length).toBeGreaterThan(0);
    expect(hash.startsWith('0x')).toBe(true);
  });

  test('should format confidence score', () => {
    const score1 = formatConfidenceScore(0.95);
    expect(Number(score1)).toBe(9500);

    const score2 = formatConfidenceScore(0.5);
    expect(Number(score2)).toBe(5000);

    const score3 = formatConfidenceScore(1.0);
    expect(Number(score3)).toBe(10000);
  });

  test('should handle blockchain not connected gracefully', async () => {
    if (!blockchainService.isBlockchainConnected()) {
      // If not connected, these should handle gracefully
      const incidentIds = await blockchainService.getAllIncidentIds();
      expect(Array.isArray(incidentIds)).toBe(true);
    }
  });

  test('should get wallet address', () => {
    const address = blockchainService.getWalletAddress();
    if (blockchainService.isBlockchainConnected()) {
      expect(address).toBeDefined();
      expect(address.length).toBeGreaterThan(0);
    }
  });

  test('should get transaction URL', () => {
    const txHash = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    const url = blockchainService.getTransactionUrl(txHash);
    expect(url).toBeDefined();
    expect(url).toContain(txHash);
  });
});

describe('Web3 Utils', () => {
  test('should hash different reports differently', () => {
    const report1 = 'Report 1';
    const report2 = 'Report 2';
    const hash1 = hashIncidentReport(report1);
    const hash2 = hashIncidentReport(report2);
    expect(hash1).not.toBe(hash2);
  });

  test('should hash same report consistently', () => {
    const report = 'Same report';
    const hash1 = hashIncidentReport(report);
    const hash2 = hashIncidentReport(report);
    expect(hash1).toBe(hash2);
  });

  test('should clamp confidence score', () => {
    const score1 = formatConfidenceScore(1.5); // Should clamp to 1.0
    expect(Number(score1)).toBe(10000);

    const score2 = formatConfidenceScore(-0.5); // Should clamp to 0.0
    expect(Number(score2)).toBe(0);
  });
});

