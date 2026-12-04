# CampusCoin (CMP)

Repositório: https://github.com/annalwisa/campus-coin

Contrato na Sepolia: [`0xD06670ecD8beC12c8758d0F323981B92d4EE7D0a`](https://sepolia.etherscan.io/address/0xD06670ecD8beC12c8758d0F323981B92d4EE7D0a)

O relatório em PDF está em `docs/relatorio.pdf` e o vídeo da demonstração em `docs/campuscoin-demo.mp4`.

A CampusCoin é uma moeda digital pensada para circular dentro da universidade. Eventos, biblioteca e premiações hoje costumam ficar espalhados em listas e planilhas. O CMP junta isso num token ERC-20 na Ethereum: qualquer pessoa consegue conferir o saldo, o supply e o histórico das transações.

O contrato parte da implementação da OpenZeppelin e acrescenta duas funções próprias do campus. `award` cunha tokens para um aluno, com um motivo registrado na blockchain, sem ultrapassar o teto de emissão. `spend` queima tokens quando alguém usa um serviço — biblioteca, cantina, inscrição em evento — e deixa esse uso registrado.

O frontend conecta a MetaMask na rede de testes Sepolia, mostra o saldo e envia transferências.

## Como o token funciona

No deploy, a tesouraria recebe 1.000.000 CMP. Essa carteira paga eventos e custeio. Ela não vira dona do contrato só por receber os tokens.

Quem publica o contrato é o owner. Só essa carteira pode chamar `award` e cunhar CMP para alunos, até o teto de 10.000.000. A premiação é um ato da administração, por isso a emissão extra fica centralizada, limitada por esse teto.

Qualquer portador pode transferir o próprio saldo ou chamar `spend` para gastar CMP num serviço do campus. Esse gasto destrói os tokens e atualiza o quanto aquela carteira já consumiu. A transferência não cobra taxa: o valor que sai é o valor que chega.

CMP não representa participação na universidade e não promete rendimento. O uso previsto é interno: circular valor entre alunos, atléticas e serviços do campus, com as regras visíveis no contrato.

## Testes locais

```bash
npm install
npm test
npm run gas
```

## Deploy na Sepolia

1. Instale a MetaMask e mude a rede para Sepolia.
2. Pegue ETH de teste em um faucet da Sepolia, por exemplo o da [Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) ou o da [Alchemy](https://www.alchemy.com/faucets/ethereum-sepolia).
3. Copie `.env.example` para `.env` e preencha `PRIVATE_KEY` com a chave da carteira que será o owner.
4. Se a tesouraria for outra carteira, preencha também `TREASURY_ADDRESS`.
5. Publique o contrato:

```bash
npm install
npm run deploy:sepolia
```

O script imprime o endereço, o hash e os links do Etherscan, e grava `frontend/src/deployment.json`.

Para publicar o código-fonte no explorer, com `ETHERSCAN_API_KEY` no `.env`:

```bash
npx hardhat verify --network sepolia ENDERECO_DO_CONTRATO ENDERECO_DA_TESOURARIA
```

O último argumento é o endereço passado ao construtor.

## Frontend

```bash
npm --prefix frontend install
npm run frontend
```

Abra `http://localhost:5173`, conecte a MetaMask na Sepolia e use o saldo para transferir CMP ou queimar tokens em um serviço do campus. O formulário de premiação só aparece para a carteira do owner.
