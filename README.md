# CampusCoin (CMP)

A CampusCoin é uma moeda digital pensada para circular dentro da universidade. Eventos, biblioteca e premiações hoje costumam ficar espalhados em listas e planilhas. O CMP junta isso num token ERC-20: o saldo, o supply e o histórico das transferências ficam registrados no contrato.

O contrato parte da implementação da OpenZeppelin e acrescenta duas funções próprias do campus. `award` cunha tokens para um aluno, com um motivo registrado, sem ultrapassar o teto de emissão. `spend` queima tokens quando alguém usa um serviço — biblioteca, cantina, inscrição em evento — e deixa esse uso registrado.

O frontend conecta a MetaMask, mostra o saldo e envia transferências.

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

## Frontend

```bash
npm --prefix frontend install
npm run frontend
```

Abra `http://localhost:5173` e conecte a MetaMask. Dá para ver o saldo, transferir CMP e queimar tokens em um serviço do campus. O formulário de premiação só aparece para a carteira do owner.

O endereço do contrato fica em `frontend/src/deployment.json`. Sem esse endereço a interface abre, mas não envia transação. O script de deploy preenche o arquivo na máquina local.
