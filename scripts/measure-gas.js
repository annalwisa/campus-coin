const hre = require("hardhat");

async function main() {
  const [, treasury, alice] = await hre.ethers.getSigners();
  const factory = await hre.ethers.getContractFactory("CampusCoin");
  const token = await factory.deploy(treasury.address);
  const deployReceipt = await token.deploymentTransaction().wait();

  const transferTx = await token
    .connect(treasury)
    .transfer(alice.address, hre.ethers.parseEther("10"));
  const transferReceipt = await transferTx.wait();

  const transferAgainTx = await token
    .connect(treasury)
    .transfer(alice.address, hre.ethers.parseEther("1"));
  const transferAgainReceipt = await transferAgainTx.wait();

  const awardTx = await token.award(alice.address, hre.ethers.parseEther("5"), "monitoria");
  const awardReceipt = await awardTx.wait();

  const spendTx = await token.connect(alice).spend(hre.ethers.parseEther("2"), "biblioteca");
  const spendReceipt = await spendTx.wait();

  const fee = await hre.ethers.provider.getFeeData();

  console.log(
    JSON.stringify(
      {
        deploy: deployReceipt.gasUsed.toString(),
        transferFirst: transferReceipt.gasUsed.toString(),
        transferAgain: transferAgainReceipt.gasUsed.toString(),
        award: awardReceipt.gasUsed.toString(),
        spend: spendReceipt.gasUsed.toString(),
        gasPrice: fee.gasPrice ? fee.gasPrice.toString() : null,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
