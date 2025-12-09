// VALIDATE: Blockchain API endpoints

import { Router, Request, Response } from 'express';
import { getBlockchainService } from '../web3/blockchain-service';

export function createBlockchainRouter(): Router {
  const router = Router();

  // Get blockchain status
  router.get('/status', async (_req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      const isConnected = blockchainService.isBlockchainConnected();
      const network = blockchainService.getNetworkInfo();
      const walletAddress = blockchainService.getWalletAddress();

      res.json({
        connected: isConnected,
        network: network.name,
        chainId: network.chainId,
        walletAddress,
        blockExplorer: network.blockExplorer
      });
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get agent reputation
  router.get('/reputation', async (req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      if (!blockchainService.isBlockchainConnected()) {
        return res.status(503).json({ error: 'Blockchain not connected' });
      }

      const agentAddress = req.query.address as string | undefined;
      const reputation = await blockchainService.getAgentReputation(agentAddress);

      if (!reputation) {
        return res.status(404).json({ error: 'Reputation not found' });
      }

      res.json(reputation);
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get leaderboard
  router.get('/leaderboard', async (req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      if (!blockchainService.isBlockchainConnected()) {
        return res.status(503).json({ error: 'Blockchain not connected' });
      }

      const topN = parseInt(req.query.topN as string) || 10;
      const leaderboard = await blockchainService.getLeaderboard(topN);

      res.json(leaderboard);
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get gas price
  router.get('/gas-price', async (_req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      if (!blockchainService.isBlockchainConnected()) {
        return res.status(503).json({ error: 'Blockchain not connected' });
      }

      const gasPrice = await blockchainService.getGasPrice();
      res.json({ gasPrice, unit: 'wei' });
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  // Get transaction URL
  router.get('/transaction/:hash', async (req: Request, res: Response) => {
    try {
      const blockchainService = getBlockchainService();
      const url = blockchainService.getTransactionUrl(req.params.hash);
      res.json({ hash: req.params.hash, url });
      return;
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
      return;
    }
  });

  return router;
}

