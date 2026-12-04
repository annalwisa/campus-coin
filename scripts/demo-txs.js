const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const TOKEN = "0xD06670ecD8beC12c8758d0F323981B92d4EE7D0a";

async function main() {
  const [signer] = await hre.ethers.getSigners();
  const token = await hre.ethers.getContractAt("CampusCoin", TOKEN, signer);
  const demo = hre.ethers.Wallet.createRandom();
  const amount = hre.ethers.parseEther("1");

  const transferTx = await token.transfer(demo.address, amount);
  const transferReceipt = await transferTx.wait();

  const spendTx = await token.spend(amount, "Biblioteca");
  const spendReceipt = await spendTx.wait();

  const balance = await token.balanceOf(signer.address);
  const evidence = {
    token: TOKEN,
    from: signer.address,
    demoAddress: demo.address,
    transferHash: transferReceipt.hash,
    spendHash: spendReceipt.hash,
    balanceCmp: hre.ethers.formatEther(balance),
    spentOnCampus: hre.ethers.formatEther(await token.spentOnCampus(signer.address)),
  };

  const out = path.join(__dirname, "..", "docs", "evidencias.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(evidence, null, 2)}\n`);

  const envPath = path.join(__dirname, "..", ".env");
  const env = fs.readFileSync(envPath, "utf8");
  const line = `DEMO_PRIVATE_KEY=${demo.privateKey}`;
  if (!env.includes("DEMO_PRIVATE_KEY=")) {
    fs.appendFileSync(envPath, `${env.endsWith("\n") ? "" : "\n"}${line}\n`);
  }

  console.log(JSON.stringify(evidence, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
