const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  const network = await hre.ethers.provider.getNetwork();

  const factory = await hre.ethers.getContractFactory("CampusCoin");
  const token = await factory.deploy(treasury);
  await token.waitForDeployment();

  const address = await token.getAddress();
  const deployTx = token.deploymentTransaction();
  const receipt = await deployTx.wait();

  const deployment = {
    address,
    network: hre.network.name,
    chainId: Number(network.chainId),
    deployHash: deployTx.hash,
    treasury,
    deployer: deployer.address,
    gasUsed: receipt.gasUsed.toString(),
  };

  const outFile = path.join(__dirname, "..", "frontend", "src", "deployment.json");
  fs.writeFileSync(outFile, `${JSON.stringify(deployment, null, 2)}\n`);

  const explorer =
    hre.network.name === "sepolia" ? "https://sepolia.etherscan.io" : "";

  console.log("CampusCoin:", address);
  console.log("Deployer (owner):", deployer.address);
  console.log("Tesouraria:", treasury);
  console.log("Hash do deploy:", deployTx.hash);
  console.log("Gas do deploy:", receipt.gasUsed.toString());
  if (explorer) {
    console.log("Contrato:", `${explorer}/address/${address}`);
    console.log("Transacao:", `${explorer}/tx/${deployTx.hash}`);
  }
  console.log("Frontend atualizado em frontend/src/deployment.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
