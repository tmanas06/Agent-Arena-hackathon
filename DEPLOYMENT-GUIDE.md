# Smart Contract Deployment Guide

## Prerequisites

1. **Get Sepolia Testnet ETH**
   - Your deployment account needs ETH to pay for gas fees
   - Visit one of these faucets:
     - [Sepolia Faucet](https://sepoliafaucet.com/)
     - [QuickNode Faucet](https://faucet.quicknode.com/ethereum/sepolia)
     - [Alchemy Faucet](https://sepoliafaucet.com/)
   - Enter your wallet address (shown in deployment output)
   - Request 0.5-1 ETH (enough for multiple deployments)

2. **Configure Environment Variables**
   - Make sure your `.env` file has:
     ```env
     RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
     PRIVATE_KEY=0xYOUR_PRIVATE_KEY
     ETHERSCAN_API_KEY=YOUR_ETHERSCAN_API_KEY
     ```

## Deployment Steps

### 1. Compile Contracts
```bash
npx hardhat compile
```

### 2. Deploy to Sepolia
```bash
npm run deploy:sepolia
# OR
npx hardhat run scripts/deploy.js --network sepolia
```

### 3. Update .env File
After successful deployment, the script will output contract addresses. Update your `.env`:

```env
INCIDENT_REGISTRY_ADDRESS=0x...
INCIDENT_TOKEN_ADDRESS=0x...
CONTRACT_OWNER_ADDRESS=0x...  # Your deployer address
```

### 4. Verify Contracts (Optional)
```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

## Deployment Output

The script will:
- ✅ Deploy `IncidentRegistry` contract
- ✅ Deploy `IncidentToken` contract
- ✅ Configure agent addresses
- ✅ Link contracts together
- ✅ Save deployment info to `contracts-deployed.json`

## Troubleshooting

### "insufficient funds for gas"
- Get more Sepolia ETH from a faucet
- Check your account balance: `npx hardhat run scripts/check-balance.js --network sepolia`

### "nonce too high"
- Wait a few minutes and try again
- Or reset your account nonce

### "contract already deployed"
- Check `contracts-deployed.json` for existing addresses
- Or use existing addresses in `.env`

## Network Configuration

The project supports multiple networks:

- **Sepolia** (default testnet): `--network sepolia`
- **Polygon Mumbai**: `--network polygon`
- **Local Hardhat**: `--network localhost`

Update `hardhat.config.js` to add more networks.

## Next Steps After Deployment

1. ✅ Update `.env` with contract addresses
2. ✅ Restart the server: `npm start`
3. ✅ Test blockchain integration in the dashboard
4. ✅ Verify contracts on Etherscan (optional)

## Cost Estimate

- **IncidentRegistry deployment**: ~0.001-0.002 ETH
- **IncidentToken deployment**: ~0.001-0.002 ETH
- **Total**: ~0.002-0.004 ETH per deployment

One Sepolia faucet request (0.5 ETH) is enough for 100+ deployments.

