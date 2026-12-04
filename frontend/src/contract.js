import deployment from "./deployment.json";

export const DEPLOYMENT = deployment;

export const SEPOLIA_CHAIN_ID = 11155111n;

export const CAMPUS_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function MAX_SUPPLY() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function awardsReceived(address) view returns (uint256)",
  "function spentOnCampus(address) view returns (uint256)",
  "function owner() view returns (address)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function award(address student, uint256 amount, string reason)",
  "function spend(uint256 amount, string service)",
];

export function explorerAddress(address) {
  if (!address) return "";
  return `https://sepolia.etherscan.io/address/${address}`;
}

export function explorerTx(hash) {
  if (!hash) return "";
  return `https://sepolia.etherscan.io/tx/${hash}`;
}

export function shortAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function formatCmp(value) {
  if (value === undefined || value === null) return "—";
  const [whole, fraction = ""] = value.toString().split(".");
  const digits = whole.replace("-", "");
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const signed = whole.startsWith("-") ? `-${grouped}` : grouped;
  const cents = fraction.slice(0, 2).replace(/0+$/, "");
  return cents ? `${signed},${cents}` : signed;
}

export function parseCmp(value) {
  let raw = value.trim().replace(/\s/g, "");
  if (raw.includes(",") && raw.includes(".")) {
    raw = raw.replace(/\./g, "").replace(",", ".");
  } else if (raw.includes(",")) {
    raw = raw.replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$/.test(raw)) {
    throw new Error("Quantidade inválida. Use 10 ou 10,5.");
  }
  return raw;
}

export function explainError(error) {
  const raw = error?.shortMessage || error?.reason || error?.message || "Falha na operação.";
  if (/user rejected|user denied|ACTION_REJECTED/i.test(raw)) {
    return "Transação cancelada na MetaMask.";
  }
  if (/insufficient funds/i.test(raw)) {
    return "ETH insuficiente na Sepolia para pagar o gas.";
  }
  const match = raw.match(/reason="([^"]+)"/);
  return match ? match[1] : raw;
}
