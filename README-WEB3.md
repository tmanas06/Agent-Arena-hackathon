# Web3 Blockchain Integration Guide

## Overview

The Autonomous Field Engineer now includes full Web3 blockchain integration, making it a **decentralized infrastructure automation system** with immutable incident records and on-chain verification.

## Features

✅ **Smart Contracts**
- IncidentRegistry: Immutable incident storage
- IncidentToken: ERC20 rewards for successful resolutions

✅ **Backend Integration**
- Automatic blockchain recording after incident resolution
- Transaction monitoring and confirmation
- Gas estimation and optimization
- Graceful fallback if blockchain unavailable

✅ **Frontend Dashboard**
- Real-time blockchain status
- Transaction hash display
- Block explorer links
- Blockchain explorer page

✅ **Security**
- Access control on smart contracts
- Report hash verification
- Immutable audit trail

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

This installs:
- `ethers` v6 - Web3 library
- `@openzeppelin/contracts` - Token standards
- `hardhat` - Smart contract development
- `@nomicfoundation/hardhat-toolbox` - Hardhat plugins

### 2. Configure Environment

Create `.env` file from `.env.example`:

```bash
# Blockchain Configuration
BLOCKCHAIN_NETWORK=sepolia
RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE
CONTRACT_OWNER_ADDRESS=0xYOUR_ADDRESS_HERE

# Contract Addresses (set after deployment)
INCIDENT_REGISTRY_ADDRESS=0x...
INCIDENT_TOKEN_ADDRESS=0x...
```

### 3. Deploy Smart Contracts

#### Option A: Using Hardhat (Recommended)

```bash
# Compile contracts
npx hardhat compile

# Deploy to Sepolia testnet
npx hardhat run scripts/deploy.js --network sepolia
```

#### Option B: Using Remix IDE

1. Go to https://remix.ethereum.org
2. Create new files: `IncidentRegistry.sol` and `IncidentToken.sol`
3. Copy contract code from `contracts/` directory
4. Compile contracts
5. Deploy to Sepolia testnet
6. Copy contract addresses to `.env`

### 4. Update Contract Addresses

After deployment, update `.env`:

```env
INCIDENT_REGISTRY_ADDRESS=0xDeployedAddress...
INCIDENT_TOKEN_ADDRESS=0xDeployedAddress...
```

### 5. Set Agent Address

After deployment, call on IncidentRegistry contract:
```solidity
setAgentAddress(0xYourAgentWalletAddress)
```

And on IncidentToken contract:
```solidity
setAgentAddress(0xYourAgentWalletAddress)
setIncidentRegistry(0xIncidentRegistryAddress)
```

### 6. Build and Run

```bash
npm run build
npm start
```

## Usage

### Automatic Blockchain Recording

When an incident is successfully resolved:

1. Agent completes investigation
2. System generates report
3. Report is hashed (Keccak256)
4. Incident is recorded on blockchain
5. Transaction hash is stored in database
6. Reward tokens are minted (if confidence >= 70%)

### View Blockchain Records

1. Open dashboard: http://localhost:3001
2. Click "Blockchain" tab
3. View all incidents on blockchain
4. Search by incident ID
5. Click transaction hash to view on block explorer

### API Endpoints

**Blockchain Status**
```
GET /api/blockchain/status
```

**Get Incident from Blockchain**
```
GET /api/incidents/blockchain/:id
```

**List All Blockchain Incidents**
```
GET /api/incidents/blockchain
```

**Verify Incident Hash**
```
POST /api/incidents/verify
Body: { incidentId, hash }
```

**Get Agent Reputation**
```
GET /api/blockchain/reputation?address=0x...
```

**Get Leaderboard**
```
GET /api/blockchain/leaderboard?topN=10
```

## Smart Contract Details

### IncidentRegistry

**Functions:**
- `recordIncident()` - Record incident on-chain
- `getIncident()` - Retrieve incident data
- `getAllIncidentIds()` - Get all incident IDs
- `verifyIncidentHash()` - Verify report integrity

**Events:**
- `IncidentRecorded` - Emitted when incident is recorded

### IncidentToken

**Functions:**
- `mintReward()` - Mint tokens for successful resolution
- `getReputation()` - Get agent reputation
- `getLeaderboard()` - Get top agents

**Events:**
- `RewardMinted` - Emitted when reward is minted
- `ReputationUpdated` - Emitted when reputation changes

## Testing

Run Web3 tests:

```bash
npm test -- web3.test.ts
```

## Network Support

- **Sepolia Testnet** (Recommended for testing)
- **Polygon Mumbai** (Lower gas costs)
- **Localhost** (For development with Hardhat node)

## Gas Optimization

- Contracts use optimized Solidity 0.8.20
- Gas estimation with 20% buffer
- Batch operations where possible
- Efficient data structures

## Security Considerations

1. **Private Key Security**
   - Never commit `.env` to git
   - Use environment variables in production
   - Consider hardware wallets for mainnet

2. **Access Control**
   - Only authorized agent can record incidents
   - Owner can update agent address
   - Contracts are upgradeable (if needed)

3. **Input Validation**
   - Confidence scores clamped to 0-10000
   - Incident IDs must be unique
   - Report hashes verified on-chain

## Troubleshooting

### Blockchain Not Connected

**Error:** "Blockchain not connected"

**Solution:**
1. Check `RPC_URL` in `.env`
2. Verify network connectivity
3. Ensure testnet RPC endpoint is accessible

### Transaction Fails

**Error:** "Transaction failed"

**Possible Causes:**
1. Insufficient gas
2. Low ETH balance
3. Network congestion
4. Invalid contract address

**Solution:**
1. Check wallet balance
2. Increase gas limit
3. Retry transaction
4. Verify contract addresses

### Contract Not Found

**Error:** "Contract not found"

**Solution:**
1. Verify contract addresses in `.env`
2. Ensure contracts are deployed
3. Check network matches deployment network

## Demo Flow

1. Trigger incident (e.g., Overheating Alert)
2. Agent investigates and resolves
3. Dashboard shows "Recording on blockchain..."
4. Transaction hash appears
5. Wait for confirmation
6. See "✅ Recorded on blockchain" with block number
7. Click transaction hash to view on block explorer
8. Verify incident integrity using hash

## Next Steps

- Add more networks (Arbitrum, Optimism)
- Implement multi-signature for critical incidents
- Add governance token for DAO
- Create NFT badges for achievements
- Integrate with DeFi protocols

## Support

For issues or questions:
1. Check logs in console
2. Verify `.env` configuration
3. Test blockchain connection
4. Review smart contract events

---

**🎉 Your infrastructure automation is now decentralized and verifiable on-chain!**

