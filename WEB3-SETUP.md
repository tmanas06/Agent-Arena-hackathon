# Quick Web3 Setup Guide

## Prerequisites

1. **Ethereum Wallet**
   - Install MetaMask or use a hardware wallet
   - Get testnet ETH from Sepolia faucet: https://sepoliafaucet.com/

2. **RPC Provider**
   - Sign up for free RPC: https://infura.io/ or https://alchemy.com/
   - Get your project ID/API key

## Quick Start (5 minutes)

### 1. Configure Environment

Create `.env` file:

```env
BLOCKCHAIN_NETWORK=sepolia
RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
PRIVATE_KEY=0xYOUR_PRIVATE_KEY
INCIDENT_REGISTRY_ADDRESS=
INCIDENT_TOKEN_ADDRESS=
```

### 2. Deploy Contracts (Option A: Remix IDE - Easiest)

1. Go to https://remix.ethereum.org
2. Create `IncidentRegistry.sol` and `IncidentToken.sol`
3. Copy code from `contracts/` folder
4. Compile contracts (Solidity 0.8.20)
5. Deploy to Sepolia testnet
6. Copy addresses to `.env`

### 3. Set Agent Address

After deployment, call on contracts:
- `setAgentAddress(YOUR_WALLET_ADDRESS)` on both contracts
- `setIncidentRegistry(REGISTRY_ADDRESS)` on token contract

### 4. Run System

```bash
npm install
npm run build
npm start
```

## Testing Without Blockchain

The system works **without blockchain** too! If blockchain is not configured:
- All features work normally
- Incidents are stored in database
- Blockchain features are gracefully disabled
- No errors or failures

## Verify It's Working

1. Open dashboard: http://localhost:3001
2. Check "Blockchain" panel - should show connection status
3. Trigger an incident
4. After resolution, check for "Recording on blockchain..." message
5. View transaction hash and block explorer link

## Troubleshooting

**"Blockchain not connected"**
- Check RPC_URL is correct
- Verify network is accessible
- Check PRIVATE_KEY format (must start with 0x)

**"Contract not found"**
- Verify contract addresses in .env
- Ensure contracts are deployed to same network
- Check agent address is set correctly

**Transaction fails**
- Check wallet has testnet ETH
- Verify gas price is reasonable
- Check network congestion

---

For detailed setup, see [README-WEB3.md](README-WEB3.md)

