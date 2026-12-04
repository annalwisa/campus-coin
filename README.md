# CampusCoin (CMP)

Token ERC-20 do campus para eventos, biblioteca e premiações. O contrato usa OpenZeppelin, com duas funções extras adaptadas ao uso universitário: `award` (mint com teto) e `spend` (burn ligado a um serviço). O frontend conecta a MetaMask na Sepolia, mostra saldo e envia transferências.

## O que a prova pede

| Entrega | Onde está |
| --- | --- |
| Smart contract ERC-20 | `contracts/CampusCoin.sol` |
| Extras: mint e burn | `award` e `spend` |
| Deploy na Sepolia | `npm run deploy:sepolia` |
| Frontend Web3 | `frontend/` |
| Relatório | `docs/relatorio.md` |

Funções padrão do ERC-20 (`name`, `symbol`, `totalSupply`, `balanceOf`, `transfer`) vêm do OpenZeppelin. O contrato do projeto acrescenta `constructor`, `mapping`, `require` e as funções públicas do campus.

## Papéis

- **Owner** (carteira que faz o deploy): pode chamar `award` e cunhar CMP até o teto de 10.000.000.
- **Tesouraria**: recebe 1.000.000 CMP no deploy. Pode transferir e gastar, mas não premia, a menos que seja a mesma carteira do owner.

## Testes locais

```bash
npm install
npm test
npm run gas
```

## Deploy na Sepolia

1. Instale a MetaMask e mude a rede para Sepolia.
2. Pegue ETH de teste em um faucet da Sepolia (por exemplo [Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) ou [Alchemy](https://www.alchemy.com/faucets/ethereum-sepolia)).
3. Copie `.env.example` para `.env` e preencha `PRIVATE_KEY` com a chave da carteira que será owner.
4. Opcional: `TREASURY_ADDRESS` se a tesouraria for outra carteira.
5. Publique:

```bash
npm install
npm run deploy:sepolia
```

O script imprime o endereço, o hash e os links do Etherscan, e grava `frontend/src/deployment.json`.

Para verificar o código no explorer, com `ETHERSCAN_API_KEY` no `.env`:

```bash
npx hardhat verify --network sepolia ENDERECO_DO_CONTRATO ENDERECO_DA_TESOURARIA
```

O último argumento é o endereço passado ao `constructor`.

## Frontend

```bash
npm --prefix frontend install
npm run frontend
```

Abra `http://localhost:5173`. Conecte a MetaMask na Sepolia. Dá para ver o saldo, transferir CMP e queimar tokens em um serviço do campus. O formulário de premiação só aparece para o owner.

## Vídeo

Grave até 5 minutos, nesta ordem: contrato no Etherscan, conexão da MetaMask, saldo, uma transferência confirmada e, se quiser, um `spend` ou um `award`.
