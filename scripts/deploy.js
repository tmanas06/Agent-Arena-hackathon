// Hardhat deployment script for IncidentRegistry and IncidentToken

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("\n🚀 Deploying Smart Contracts to", hre.network.name, "...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH\n");

  if (balance < hre.ethers.parseEther("0.01")) {
    console.warn("⚠️  Warning: Low balance. You may need more ETH for deployment.\n");
    console.log("💡 To get Sepolia testnet ETH:");
    console.log("   1. Visit: https://sepoliafaucet.com/");
    console.log("   2. Or: https://faucet.quicknode.com/ethereum/sepolia");
    console.log("   3. Enter your address:", deployer.address);
    console.log("   4. Request testnet ETH (usually 0.5-1 ETH)\n");
  }

  // Deploy IncidentRegistry
  console.log("📦 Deploying IncidentRegistry...");
  const IncidentRegistry = await hre.ethers.getContractFactory("IncidentRegistry");
  const incidentRegistry = await IncidentRegistry.deploy();
  await incidentRegistry.waitForDeployment();
  const registryAddress = await incidentRegistry.getAddress();
  console.log("✅ IncidentRegistry deployed to:", registryAddress);

  // Deploy IncidentToken
  console.log("\n📦 Deploying IncidentToken...");
  const IncidentToken = await hre.ethers.getContractFactory("IncidentToken");
  const incidentToken = await IncidentToken.deploy();
  await incidentToken.waitForDeployment();
  const tokenAddress = await incidentToken.getAddress();
  console.log("✅ IncidentToken deployed to:", tokenAddress);

  // Set agent address on both contracts
  console.log("\n🔧 Configuring contracts...");
  await incidentRegistry.setAgentAddress(deployer.address);
  console.log("   ✅ Set agent address on IncidentRegistry");

  await incidentToken.setAgentAddress(deployer.address);
  console.log("   ✅ Set agent address on IncidentToken");

  await incidentToken.setIncidentRegistry(registryAddress);
  console.log("   ✅ Set registry address on IncidentToken");

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    contracts: {
      incidentRegistry: registryAddress,
      incidentToken: tokenAddress
    }
  };

  const deploymentPath = path.join(__dirname, "..", "contracts-deployed.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

  console.log("\n📄 Deployment info saved to:", deploymentPath);
  console.log("\n" + "=".repeat(60));
  console.log("✅ Deployment Complete!\n");
  console.log("📋 Contract Addresses:");
  console.log("   IncidentRegistry:", registryAddress);
  console.log("   IncidentToken:", tokenAddress);
  console.log("\n📝 Next Steps:");
  console.log("   1. Update .env file with these addresses:");
  console.log("      INCIDENT_REGISTRY_ADDRESS=" + registryAddress);
  console.log("      INCIDENT_TOKEN_ADDRESS=" + tokenAddress);
  console.log("\n   2. Restart the server: npm start");
  console.log("\n   3. Verify contracts on block explorer (optional)");
  console.log("=".repeat(60) + "\n");

  // If on testnet, provide verification instructions
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("🔍 To verify contracts on block explorer:");
    console.log("   npx hardhat verify --network", hre.network.name, registryAddress);
    console.log("   npx hardhat verify --network", hre.network.name, tokenAddress);
    console.log("");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

