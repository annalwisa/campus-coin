import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserProvider, Contract, formatEther, parseEther } from "ethers";
import {
  CAMPUS_ABI,
  DEPLOYMENT,
  SEPOLIA_CHAIN_ID,
  explainError,
  explorerAddress,
  explorerTx,
  formatCmp,
  parseCmp,
  shortAddress,
} from "./contract";

const SERVICES = ["Biblioteca", "Evento do campus", "Cantina", "Monitoria"];

const EMPTY_SNAPSHOT = {
  name: "CampusCoin",
  symbol: "CMP",
  totalSupply: 0n,
  maxSupply: 0n,
  balance: 0n,
  awarded: 0n,
  spent: 0n,
  owner: "",
};

async function readSnapshot(provider, account) {
  const contract = new Contract(DEPLOYMENT.address, CAMPUS_ABI, provider);
  const [name, symbol, totalSupply, maxSupply, balance, awarded, spent, owner] =
    await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.totalSupply(),
      contract.MAX_SUPPLY(),
      account ? contract.balanceOf(account) : 0n,
      account ? contract.awardsReceived(account) : 0n,
      account ? contract.spentOnCampus(account) : 0n,
      contract.owner(),
    ]);

  return { name, symbol, totalSupply, maxSupply, balance, awarded, spent, owner };
}

export default function App() {
  const hasWallet = typeof window !== "undefined" && Boolean(window.ethereum);
  const contractReady = Boolean(DEPLOYMENT.address);
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [spendAmount, setSpendAmount] = useState("");
  const [service, setService] = useState(SERVICES[0]);
  const [awardTo, setAwardTo] = useState("");
  const [awardAmount, setAwardAmount] = useState("");
  const [awardReason, setAwardReason] = useState("");

  const onSepolia = chainId === SEPOLIA_CHAIN_ID;
  const isOwner =
    account && snapshot.owner && account.toLowerCase() === snapshot.owner.toLowerCase();

  const refresh = useCallback(async (nextAccount = account, nextChainId = chainId) => {
    if (!contractReady || !window.ethereum || nextChainId !== SEPOLIA_CHAIN_ID) return;
    const provider = new BrowserProvider(window.ethereum);
    setSnapshot(await readSnapshot(provider, nextAccount));
  }, [account, chainId, contractReady]);

  useEffect(() => {
    if (!hasWallet) return undefined;

    let cancelled = false;

    async function sync() {
      const provider = new BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      const accounts = await provider.send("eth_accounts", []);
      if (cancelled) return;
      setChainId(network.chainId);
      setAccount(accounts[0] || "");
      if (accounts[0] && network.chainId === SEPOLIA_CHAIN_ID && contractReady) {
        setSnapshot(await readSnapshot(provider, accounts[0]));
      }
    }

    sync().catch((error) => setStatus(explainError(error)));

    const onAccounts = (accounts) => {
      const next = accounts[0] || "";
      setAccount(next);
      refresh(next, chainId).catch((error) => setStatus(explainError(error)));
    };
    const onChain = (hexId) => {
      const nextChain = BigInt(hexId);
      setChainId(nextChain);
      refresh(account, nextChain).catch((error) => setStatus(explainError(error)));
    };

    window.ethereum.on("accountsChanged", onAccounts);
    window.ethereum.on("chainChanged", onChain);
    return () => {
      cancelled = true;
      window.ethereum.removeListener("accountsChanged", onAccounts);
      window.ethereum.removeListener("chainChanged", onChain);
    };
  }, [account, chainId, contractReady, hasWallet, refresh]);

  async function connect() {
    setStatus("");
    const provider = new BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_requestAccounts", []);
    const network = await provider.getNetwork();
    setAccount(accounts[0] || "");
    setChainId(network.chainId);
    if (network.chainId === SEPOLIA_CHAIN_ID) {
      setSnapshot(await readSnapshot(provider, accounts[0]));
    }
  }

  async function switchToSepolia() {
    setStatus("");
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0xaa36a7" }],
    });
  }

  async function send(label, run) {
    if (!contractReady) {
      setStatus("Publique o contrato na Sepolia antes de enviar transações.");
      return;
    }
    setBusy(true);
    setStatus(label);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new Contract(DEPLOYMENT.address, CAMPUS_ABI, signer);
      const tx = await run(contract);
      setStatus("Aguardando confirmação na Sepolia…");
      const receipt = await tx.wait();
      await refresh(account, chainId);
      setStatus(`Confirmado. Hash ${shortAddress(receipt.hash)}.`);
    } catch (error) {
      setStatus(explainError(error));
    } finally {
      setBusy(false);
    }
  }

  function amountOrStatus(raw) {
    try {
      return parseEther(parseCmp(raw));
    } catch (error) {
      setStatus(error.message);
      return null;
    }
  }

  function onTransfer(event) {
    event.preventDefault();
    const amount = amountOrStatus(transferAmount);
    if (amount === null) return;
    send("Enviando transferência…", (contract) => contract.transfer(transferTo.trim(), amount));
  }

  function onSpend(event) {
    event.preventDefault();
    const amount = amountOrStatus(spendAmount);
    if (amount === null) return;
    send("Registrando uso no campus…", (contract) => contract.spend(amount, service));
  }

  function onAward(event) {
    event.preventDefault();
    const amount = amountOrStatus(awardAmount);
    if (amount === null) return;
    send("Premiando aluno…", (contract) =>
      contract.award(awardTo.trim(), amount, awardReason.trim())
    );
  }

  const supplyLabel = useMemo(() => {
    if (!snapshot.maxSupply) return "Aguardando deploy";
    return `${formatCmp(formatEther(snapshot.totalSupply))} / ${formatCmp(formatEther(snapshot.maxSupply))} ${snapshot.symbol}`;
  }, [snapshot]);

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="seal">CMP</span>
          <div>
            <p className="eyebrow">Token universitário · Sepolia</p>
            <h1>CampusCoin</h1>
          </div>
        </div>
        <WalletButton
          hasWallet={hasWallet}
          account={account}
          onSepolia={onSepolia}
          onConnect={connect}
          onSwitch={switchToSepolia}
        />
      </header>

      <main>
        <section className="intro">
          <p>
            Moeda do campus para eventos, empréstimos da biblioteca e premiações.
            O saldo se transfere como qualquer ERC-20. Gastar em um serviço queima
            os tokens. Premiar um aluno só a administração consegue.
          </p>
        </section>

        {!contractReady && (
          <p className="banner">
            Contrato ainda sem endereço. Depois do deploy na Sepolia, o script grava
            o endereço em <code>frontend/src/deployment.json</code>.
          </p>
        )}

        <section className="metrics">
          <article>
            <h2>Seu saldo</h2>
            <strong>{account && onSepolia ? formatCmp(formatEther(snapshot.balance)) : "—"}</strong>
            <span>{snapshot.symbol}</span>
          </article>
          <article>
            <h2>Supply</h2>
            <strong className="compact">{supplyLabel}</strong>
            <span>emitido / teto</span>
          </article>
          <article>
            <h2>No campus</h2>
            <strong>{account && onSepolia ? formatCmp(formatEther(snapshot.awarded)) : "—"}</strong>
            <span>
              premiados
              {account && onSepolia
                ? ` · ${formatCmp(formatEther(snapshot.spent))} gastos`
                : ""}
            </span>
          </article>
        </section>

        <section className="forms">
          <form onSubmit={onTransfer}>
            <h2>Transferir</h2>
            <label>
              Destino
              <input
                value={transferTo}
                onChange={(event) => setTransferTo(event.target.value)}
                placeholder="0x..."
                required
              />
            </label>
            <label>
              Quantidade (CMP)
              <input
                value={transferAmount}
                onChange={(event) => setTransferAmount(event.target.value)}
                inputMode="decimal"
                placeholder="10"
                required
              />
            </label>
            <button type="submit" disabled={busy || !account || !onSepolia}>
              Enviar CMP
            </button>
          </form>

          <form onSubmit={onSpend}>
            <h2>Usar no campus</h2>
            <label>
              Serviço
              <select value={service} onChange={(event) => setService(event.target.value)}>
                {SERVICES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Quantidade (CMP)
              <input
                value={spendAmount}
                onChange={(event) => setSpendAmount(event.target.value)}
                inputMode="decimal"
                placeholder="2"
                required
              />
            </label>
            <button type="submit" disabled={busy || !account || !onSepolia}>
              Queimar e registrar
            </button>
          </form>

          {isOwner && (
            <form onSubmit={onAward}>
              <h2>Premiar aluno</h2>
              <label>
                Aluno
                <input
                  value={awardTo}
                  onChange={(event) => setAwardTo(event.target.value)}
                  placeholder="0x..."
                  required
                />
              </label>
              <label>
                Quantidade (CMP)
                <input
                  value={awardAmount}
                  onChange={(event) => setAwardAmount(event.target.value)}
                  inputMode="decimal"
                  placeholder="25"
                  required
                />
              </label>
              <label>
                Motivo
                <input
                  value={awardReason}
                  onChange={(event) => setAwardReason(event.target.value)}
                  placeholder="Hackathon do campus"
                  required
                />
              </label>
              <button type="submit" disabled={busy || !onSepolia}>
                Cunhar premiação
              </button>
            </form>
          )}
        </section>

        {status && <p className="status">{status}</p>}

        <footer>
          <div>
            <span>Contrato</span>
            {contractReady ? (
              <a href={explorerAddress(DEPLOYMENT.address)} target="_blank" rel="noreferrer">
                {shortAddress(DEPLOYMENT.address)}
              </a>
            ) : (
              <span>pendente</span>
            )}
          </div>
          {DEPLOYMENT.deployHash && (
            <div>
              <span>Deploy</span>
              <a href={explorerTx(DEPLOYMENT.deployHash)} target="_blank" rel="noreferrer">
                {shortAddress(DEPLOYMENT.deployHash)}
              </a>
            </div>
          )}
          <div>
            <span>Owner</span>
            <span>{snapshot.owner ? shortAddress(snapshot.owner) : "—"}</span>
          </div>
        </footer>
      </main>
    </div>
  );
}

function WalletButton({ hasWallet, account, onSepolia, onConnect, onSwitch }) {
  if (!hasWallet) {
    return (
      <a className="wallet" href="https://metamask.io/download/" target="_blank" rel="noreferrer">
        Instalar MetaMask
      </a>
    );
  }
  if (!account) {
    return (
      <button className="wallet" type="button" onClick={onConnect}>
        Conectar MetaMask
      </button>
    );
  }
  if (!onSepolia) {
    return (
      <button className="wallet warn" type="button" onClick={onSwitch}>
        Mudar para Sepolia
      </button>
    );
  }
  return <p className="wallet connected">{shortAddress(account)}</p>;
}
