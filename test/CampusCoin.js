const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CampusCoin", function () {
  const INITIAL = ethers.parseEther("1000000");
  const MAX = ethers.parseEther("10000000");

  async function deploy() {
    const [owner, treasury, alice, bob] = await ethers.getSigners();
    const factory = await ethers.getContractFactory("CampusCoin");
    const token = await factory.deploy(treasury.address);
    await token.waitForDeployment();
    return { token, owner, treasury, alice, bob, factory };
  }

  it("define nome, simbolo, supply inicial e teto", async function () {
    const { token, treasury, owner } = await deploy();

    expect(await token.name()).to.equal("CampusCoin");
    expect(await token.symbol()).to.equal("CMP");
    expect(await token.decimals()).to.equal(18);
    expect(await token.totalSupply()).to.equal(INITIAL);
    expect(await token.balanceOf(treasury.address)).to.equal(INITIAL);
    expect(await token.MAX_SUPPLY()).to.equal(MAX);
    expect(await token.owner()).to.equal(owner.address);
  });

  it("recusa tesouraria zero", async function () {
    const factory = await ethers.getContractFactory("CampusCoin");
    await expect(factory.deploy(ethers.ZeroAddress)).to.be.revertedWith("tesouraria invalida");
  });

  it("transfere CMP entre carteiras", async function () {
    const { token, treasury, alice } = await deploy();
    const amount = ethers.parseEther("25");

    await expect(token.connect(treasury).transfer(alice.address, amount))
      .to.emit(token, "Transfer")
      .withArgs(treasury.address, alice.address, amount);

    expect(await token.balanceOf(alice.address)).to.equal(amount);
    expect(await token.balanceOf(treasury.address)).to.equal(INITIAL - amount);
  });

  it("premia apenas pelo owner e registra o mapping", async function () {
    const { token, owner, alice } = await deploy();
    const amount = ethers.parseEther("10");

    await expect(
      token.connect(alice).award(alice.address, amount, "hackathon")
    ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");

    await expect(token.connect(owner).award(alice.address, amount, "hackathon"))
      .to.emit(token, "Awarded")
      .withArgs(alice.address, amount, "hackathon");

    expect(await token.awardsReceived(alice.address)).to.equal(amount);
    expect(await token.balanceOf(alice.address)).to.equal(amount);
    expect(await token.totalSupply()).to.equal(INITIAL + amount);
  });

  it("recusa premiacao sem motivo, sem valor ou acima do teto", async function () {
    const { token, alice } = await deploy();

    await expect(token.award(ethers.ZeroAddress, 1n, "monitoria")).to.be.revertedWith(
      "aluno invalido"
    );
    await expect(token.award(alice.address, 0n, "monitoria")).to.be.revertedWith(
      "quantidade invalida"
    );
    await expect(token.award(alice.address, 1n, "")).to.be.revertedWith("motivo obrigatorio");
    await expect(
      token.award(alice.address, ethers.parseEther("9000001"), "excesso")
    ).to.be.revertedWith("acima do supply maximo");
  });

  it("gasta CMP no campus queimando saldo e registrando o servico", async function () {
    const { token, treasury, alice } = await deploy();
    const received = ethers.parseEther("40");
    const spent = ethers.parseEther("15");

    await token.connect(treasury).transfer(alice.address, received);

    await expect(token.connect(alice).spend(spent, "biblioteca"))
      .to.emit(token, "CampusSpent")
      .withArgs(alice.address, spent, "biblioteca");

    expect(await token.spentOnCampus(alice.address)).to.equal(spent);
    expect(await token.balanceOf(alice.address)).to.equal(received - spent);
    expect(await token.totalSupply()).to.equal(INITIAL - spent);
  });

  it("recusa gasto vazio ou acima do saldo", async function () {
    const { token, alice } = await deploy();

    await expect(token.connect(alice).spend(0n, "biblioteca")).to.be.revertedWith(
      "quantidade invalida"
    );
    await expect(token.connect(alice).spend(1n, "")).to.be.revertedWith("servico obrigatorio");
    await expect(token.connect(alice).spend(1n, "evento")).to.be.revertedWith(
      "saldo insuficiente"
    );
  });
});
