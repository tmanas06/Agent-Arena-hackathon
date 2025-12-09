// Quick script to check account balance on Sepolia

const hre = require("hardhat");
require("dotenv").config();

async function main() {
  const [account] = await hre.ethers.getSigners();
  const balance = await hre.ethers.provider.getBalance(account.address);
  const network = await hre.ethers.provider.getNetwork();
  
  console.log("\n" + "=".repeat(60));
  console.log("💰 Account Balance Check");
  console.log("=".repeat(60));
  console.log("Network:", network.name, "(Chain ID:", network.chainId + ")");
  console.log("Address:", account.address);
  console.log("Balance:", hre.ethers.formatEther(balance), "ETH");
  console.log("=".repeat(60));
  
  const minRequired = hre.ethers.parseEther("0.01");
  if (balance < minRequired) {
    console.log("\n⚠️  Low balance! You need at least 0.01 ETH for deployment.");
    console.log("\n💡 Get Sepolia testnet ETH from:");
    console.log("   https://sepoliafaucet.com/");
    console.log("   https://faucet.quicknode.com/ethereum/sepolia");
  } else {
    console.log("\n✅ Sufficient balance for deployment!");
  }
  console.log("");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

