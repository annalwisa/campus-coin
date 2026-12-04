# CampusCoin (CMP)

Relatório técnico — token ERC-20 para o campus  
Disciplina: Blockchain, Smart Contracts e Web3  
Rede alvo: Ethereum Sepolia

Repositório: https://github.com/annalwisa/campus-coin  
Vídeo: `docs/campuscoin-demo.mp4`

## 1. Introdução

A CampusCoin (símbolo CMP) é uma moeda digital do campus. Ela serve para circular valor em atividades que hoje ficam espalhadas em listas e planilhas: inscrição em eventos, uso da biblioteca e premiação de alunos.

O token segue o padrão ERC-20 na Ethereum. O contrato usa a implementação auditada da OpenZeppelin e acrescenta duas funções próprias do campus: `award`, que cunha tokens para um aluno, e `spend`, que queima tokens quando o aluno usa um serviço. Há um teto de emissão. O frontend conecta a MetaMask, mostra o saldo e envia transferências na Sepolia.

## 2. Objetivo do token

O objetivo é dar um meio comum de troca dentro da universidade, com regras visíveis na blockchain.

- O aluno transfere CMP para outro aluno ou para uma atlética.
- A administração premia monitoria, hackathon ou participação em evento cunhando CMP.
- O aluno gasta CMP na biblioteca, na cantina ou em um evento. Esse gasto destrói os tokens e deixa um registro do serviço.

A confiança não vem de um extrato interno. Qualquer pessoa confere supply, saldo e histórico no Etherscan.

## 3. Tokenomics

| Parâmetro | Valor | Onde está |
| --- | --- | --- |
| Nome | CampusCoin | `ERC20("CampusCoin", "CMP")` |
| Símbolo | CMP | contrato |
| Casas decimais | 18 | padrão ERC-20 da OpenZeppelin |
| Supply inicial | 1.000.000 CMP | `INITIAL_SUPPLY`, cunhado no `constructor` |
| Supply máximo | 10.000.000 CMP | `MAX_SUPPLY` |
| Destino do supply inicial | carteira tesouraria | argumento do `constructor` |
| Emissão extra | só o owner, via `award` | função `onlyOwner` |
| Queima | o próprio portador, via `spend` ou `burn` | ERC-20 Burnable + uso no campus |

### Utilidade

CMP não é ação da universidade e não promete rendimento. O uso previsto é interno:

- **Eventos.** A tesouraria transfere CMP para a organização, ou a administração premia participantes.
- **Biblioteca.** O aluno chama `spend` com o serviço "Biblioteca". O saldo cai e `spentOnCampus` sobe.
- **Premiações.** O owner chama `award` com o endereço do aluno, a quantidade e o motivo. O motivo fica no evento `Awarded`.

### Distribuição

O que o contrato garante:

- 1.000.000 CMP nascem na tesouraria no deploy. Essa carteira paga eventos e custeio. Ela não vira dona do contrato só por receber os tokens.
- O owner é quem publica o contrato. Só essa carteira premia.
- A soma do supply nunca passa de 10.000.000 CMP. Cabe, portanto, cunhar mais 9.000.000 CMP ao longo do tempo.

O que é política da administração, e não uma trava separada no código:

- parte das premiações para monitoria e mérito acadêmico;
- parte para biblioteca e serviços, já sabendo que o `spend` devolve esses tokens ao "nada" (queima);
- a tesouraria inicial para eventos.

Essa separação fica no relatório de propósito. No contrato, o limite duro é o teto e o `onlyOwner`. Na defesa vale dizer isso com clareza: o mint é centralizado de propósito, porque a premiação é um ato da universidade, não uma emissão livre.

Não há taxa escondida na transferência. `transfer` move o valor inteiro.

## 4. Arquitetura

Há três peças.

1. **Smart contract** `contracts/CampusCoin.sol`, na EVM da Sepolia.
2. **Frontend** em React e Vite (`frontend/`), que fala com a MetaMask por `window.ethereum` e com o contrato pela biblioteca ethers v6.
3. **Carteira e explorer.** A MetaMask assina. O Etherscan mostra o bytecode, o supply e cada transação.

Fluxo de uma transferência:

1. O aluno conecta a carteira e, se precisar, muda para a Sepolia (chain id `11155111`, `0xaa36a7`).
2. O frontend lê `balanceOf` e `totalSupply`.
3. O aluno informa destino e quantidade. A MetaMask pede a assinatura de `transfer(address,uint256)`.
4. O nó da Sepolia executa o contrato. O saldo de origem cai e o de destino sobe.
5. O recibo volta com o hash. O mesmo hash abre no Etherscan.

O deploy grava o endereço em `frontend/src/deployment.json`. Sem esse endereço a interface abre, mas não envia transação.

Papéis:

| Papel | Chave | Pode |
| --- | --- | --- |
| Owner | carteira do deploy | `award` até o teto; transferir o próprio saldo |
| Tesouraria | `TREASURY_ADDRESS` ou a mesma do deploy | gastar os 1.000.000 CMP iniciais |
| Aluno | qualquer carteira | `transfer`, `spend` e `burn` do próprio saldo |

## 5. Smart contract

O contrato herda `ERC20`, `ERC20Burnable` e `Ownable` da OpenZeppelin Contracts 5.6.1. Com isso, a interface mínima da prova já existe: `balanceOf(address)`, `transfer(address,uint256)` e `totalSupply()`, além de `name`, `symbol` e `decimals`.

O arquivo do projeto usa, de forma explícita, o que a disciplina pede em cima dessa base:

- `constructor`, que fixa nome, símbolo, owner e o mint inicial;
- `mapping`, em `awardsReceived` e `spentOnCampus`;
- `require`, nas validações de endereço, quantidade, motivo, serviço, saldo e teto;
- funções públicas `award` e `spend`.

`award` só roda com `onlyOwner`. Ela recusa endereço zero, quantidade zero e motivo vazio. O teto é checado com `amount <= MAX_SUPPLY - totalSupply()`, para a conta não estourar o `uint256` antes da mensagem de erro. Cada premiação atualiza o mapping e emite `Awarded`.

`spend` queima CMP de quem chama. Exige quantidade positiva, nome do serviço e saldo. Atualiza `spentOnCampus` e emite `CampusSpent`. O `burn` genérico da OpenZeppelin continua disponível para uma queima sem serviço.

Decisões de segurança, no tamanho deste trabalho:

- a base ERC-20 é a da OpenZeppelin, em vez de uma reimplementação caseira de `transfer`;
- não há taxa na transferência, então o saldo que o frontend mostra é o saldo que chega;
- a chave privada fica só no `.env`, que o Git ignora;
- o mint centralizado é o poder da administração. Quem aceita CMP aceita que o owner pode cunhar até o teto. O teto limita esse poder.

Compilação: Solidity 0.8.24, otimizador ligado, 200 runs, EVM Paris.

## 6. Custos de gas

Medição em 4 de dezembro de 2026, com `npm run gas`, na rede local do Hardhat. O Hardhat executa os mesmos opcodes da EVM. O número de gas não depende do preço do ETH. O preço do gas, sim: ele foi lido na Sepolia no bloco 12.270.518 (`eth_gasPrice = 23 wei`, base fee `21 wei`).

Custo em ETH = `gasUsed × gasPrice`.

| Operação | Gas | ETH a 23 wei (Sepolia nesse bloco) | ETH se o gas estiver a 1 gwei |
| --- | ---: | ---: | ---: |
| Deploy | 983.529 | 0,0000000226 | 0,000983529 |
| `transfer` para carteira nova | 51.586 | 0,0000000012 | 0,000051586 |
| `transfer` para carteira que já tem CMP | 34.486 | 0,0000000008 | 0,000034486 |
| `award` (mint) | 62.150 | 0,0000000014 | 0,000062150 |
| `spend` (burn de uso) | 59.506 | 0,0000000014 | 0,000059506 |

A primeira transferência gasta mais porque a EVM cobra para abrir o slot de saldo de um endereço que ainda não tinha CMP. A segunda escrita nesse slot é mais barata.

`award` e `spend` passam de uma transferência simples porque gravam um mapping extra e um evento com texto (`reason` ou `service`). O texto on-chain custa gas e, em troca, deixa o motivo da premiação verificável no explorer. Para um token de campus, esse registro vale o gas a mais.

O deploy real na Sepolia, no bloco 12.270.685, gastou mais do que a estimativa local: 6.478.645 de gas, com `effectiveGasPrice` de 543.057 wei. O custo foi cerca de 0,00000352 ETH. A diferença vem do preço do gas na hora e do custo de gravar o bytecode na rede. Transferência, `award` e `spend` continuam na faixa medida localmente, porque essas funções não republicam o contrato.

Além do gas, a publicação usou ETH de teste na carteira do deploy, obtido num faucet da Sepolia.

## 7. Testes

Suíte em `test/CampusCoin.js`. Comando: `npm test`. Resultado desta versão: 7 testes passando.

| Teste | O que prova |
| --- | --- |
| Nome, símbolo, supply inicial e teto | ERC-20 identificado e tesouraria com 1.000.000 CMP |
| Tesouraria zero | `constructor` recusa `address(0)` |
| Transferência | `transfer` move saldo e emite `Transfer` |
| Premiação | aluno não cunha; owner cunha e `awardsReceived` sobe |
| Premiação inválida | sem aluno, sem valor, sem motivo, ou acima do teto |
| Uso no campus | `spend` queima, reduz o supply e preenche `spentOnCampus` |
| Uso inválido | quantidade zero, serviço vazio ou saldo insuficiente |

Evidências registradas em 4 de dezembro de 2026. A suíte local continua com 7 testes passando. Na Sepolia, a tesouraria transferiu 1 CMP para `0x1CA8E4C840Df1C3f2e522C81bF3B17f41d1768Db` e queimou 1 CMP no serviço Biblioteca. O saldo da tesouraria ficou em 999.998 CMP, e `spentOnCampus` ficou em 1 CMP.

- [x] saída de `npm test` (7 testes)
- [x] contrato no Etherscan, com nome, símbolo e supply
- [x] frontend com a carteira `0xbE526…a0bc2` na Sepolia e saldo de CMP
- [x] transferência confirmada no explorer
- [x] `spend` de 1 CMP na biblioteca

![Token CampusCoin no Etherscan](prints/etherscan-token.png)

![Deploy na Sepolia](prints/etherscan-deploy.png)

![Frontend com saldo e premiação](prints/app-conectado.png)

![Transferência de 1 CMP](prints/etherscan-transfer.png)

![Uso na biblioteca](prints/etherscan-spend.png)

### Deploy

| Campo | Valor |
| --- | --- |
| Rede | Ethereum Sepolia |
| Endereço do contrato | `0xD06670ecD8beC12c8758d0F323981B92d4EE7D0a` |
| Hash do deploy | `0x87e3209859ba67bdf7033de21d0460a4b3dbb99697bc0bbf83c8cb26a01178e7` |
| Link do contrato | https://sepolia.etherscan.io/address/0xD06670ecD8beC12c8758d0F323981B92d4EE7D0a |
| Link da transação | https://sepolia.etherscan.io/tx/0x87e3209859ba67bdf7033de21d0460a4b3dbb99697bc0bbf83c8cb26a01178e7 |
| Owner | `0xbE52624Ed5c314aA12f2AE58a03Fb87568ea0bc2` |
| Tesouraria | `0xbE52624Ed5c314aA12f2AE58a03Fb87568ea0bc2` |
| Gas usado no deploy | 6.478.645 |
| Custo | cerca de 0,00000352 ETH |
| Transferência de 1 CMP | `0x105b4de94dbad8a1201192863934c5a709843e5c019def713adc5863551533eb` |
| Uso na biblioteca | `0x70dd3c1f543a66df547bc9027828520d7f13a38fb0e7546aa250ef8933731e75` |
| Destino da transferência | `0x1CA8E4C840Df1C3f2e522C81bF3B17f41d1768Db` |
| Repositório | https://github.com/annalwisa/campus-coin |

A tesouraria e o owner são a mesma carteira. Ela recebeu 1.000.000 CMP no deploy e é a única que pode premiar.

## 8. Frontend

Página única em React. Funções obrigatórias da prova:

- conectar a MetaMask;
- mostrar o saldo de CMP;
- transferir tokens.

O painel também mostra supply contra o teto, o total já premiado e o total já gasto no campus. Se a carteira conectada for o owner, aparece o formulário de premiação. O uso no campus chama `spend` com um serviço (biblioteca, evento, cantina ou monitoria). Quantidades aceitam `10` ou `10,5`.

Fora da Sepolia, o botão pede a troca de rede. Sem o endereço do contrato, a página avisa e não dispara transação.

## 9. Vídeo

O arquivo `docs/campuscoin-demo.mp4` dura cerca de 1 minuto e 44 segundos, dentro do limite de 5 minutos. A gravação foi feita no Firefox, com a MetaMask desbloqueada na conta `0xbE52…0bc2`. Ela mostra o frontend na Sepolia com saldo de 999.998 CMP, a extensão MetaMask e, no Etherscan, o token CampusCoin (CMP): supply de 999.999, dois holders e as três transferências (emissão, transferência de 1 CMP e uso na biblioteca).

## 10. Referências

- EIP-20: Token Standard. https://eips.ethereum.org/EIPS/eip-20
- OpenZeppelin Contracts, ERC-20 e Ownable. https://docs.openzeppelin.com/contracts/5.x/erc20
- Ethereum Sepolia, chain id 11155111. https://sepolia.etherscan.io
