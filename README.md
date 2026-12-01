# Drive Hunt GED — v1.5

Jogo educacional multiplayer de Gestão Eletrônica de Documentos. O professor cria a partida (PIN + link + QR Code), os alunos entram pelo celular e disputam **10 níveis** na mesma sessão, localizando um documento-alvo **navegando manualmente** pelas pastas de uma empresa fictícia (não existe busca).

## Como funciona
- **Professor (apresentador):** não pontua nem aparece no ranking. Controla: iniciar, pausar/retomar, encerrar rodada, exibir ranking parcial, avançar de nível, bloquear entradas, permitir entrada tardia, remover participante, encerrar sessão.
- **Jogadores:** entram por PIN, link ou QR Code com um apelido (único na sala, sem acento/caixa).
- **Rodada:** contagem de 3 s → cronômetro único do servidor → o jogador abre o documento → o servidor valida, registra tempo, colocação e pontos. A rodada termina quando todos acham, o tempo limite acaba (90 s no nível 1 até 360 s no nível 10) ou o professor encerra.
- **Pontuação (tempo + erros):** a colocação da rodada vem do tempo (1000/900/800/700/600, depois −50 por colocação, mínimo 100) e cada documento errado aberto desconta 50 pontos (piso de 100 para quem concluiu). Reabrir o mesmo arquivo errado não conta de novo. Classificação final: mais pontos → menos erros → menor tempo total → ordem de entrada. Quem não conclui não pontua. Configurável em `PONTOS_POR_COLOCACAO` e `PENALIDADE_POR_ERRO`.
- **Níveis:** cada um gera sua própria árvore (de ~36 arquivos/2 setores no nível 1 a ~2.500 arquivos/10 setores/5 níveis de pasta no nível 10, ~500 KB enviados por rodada) com armadilhas: versões antigas, rascunhos, extensões diferentes, mesmo documento em outro setor e nomes fora do padrão. Segue padrões de GED: códigos do plano de classificação nas pastas (`01 - Recursos Humanos` › `01.1 - Admissões`), áreas comuns (Correspondências, Relatórios e Atas, Modelos e Formulários, Controle e Registros), fases do ciclo de vida (Corrente/Intermediária/Permanente), pastas por ano e nomes `TIPO_ASSUNTO_SETOR_ANO_Vnn[_STATUS].ext`. O alvo é único (verificado por teste).
- **Tela de jogo minimalista:** cabeçalho sem barra (tema · PIN · conexão/menu); cartão do documento-alvo com selo colorido do tipo (PDF vermelho, DOC azul, XLS verde, PPT laranja), data/hora/tamanho e **descrição** (o nome do arquivo só aparece depois da rodada) e chips de tempo restante, tempo de procura e erros; lista em cartões arredondados com ícones de arquivo e pasta (amarela) sem fundo; classificar por nome/tamanho/extensão (crescente/decrescente), lista ou grade, árvore lateral em telas largas e **painel de visualização** (folha inferior no celular) que não cobre a lista.
- **Depois da rodada** o cartão mostra o caminho do documento (“Onde estava: 05 - Comercial › 05.2 - Propostas › 2025”), reforçando como achar pela estrutura.
- **Pódio final** inspirado no croqui do projeto: três quadros com a foto de cada jogador (1º ao centro, mais alto), apelido, pontos, níveis concluídos, erros e tempo total.
- **Foto do jogador (opcional):** na tela inicial o jogador busca uma imagem na web (Openverse, licenças Creative Commons, sem chave de API) ou envia/tira uma foto, e **recorta** em tela (arrastar, pinça/roda/controle de zoom, girar 90°, setas e +/− no teclado). A busca e as miniaturas passam pelo nosso servidor (`/api/imagens`, `/api/imagem`), o que permite o recorte no navegador e mantém a lista de hosts fixa. A foto vai com 256×256 px (JPEG, até ~45 KB) e é validada no servidor; só um selo viaja nas atualizações da sala e a imagem é servida em `/api/avatar/:sala/:jogador`.
- **Resultados em CSV:** na tela final o professor baixa a planilha (posição, pontos, erros, tempo e pontos/tempo/erros de cada nível; abre direto no Excel).
- **Temas:** Lavanda, Oceano, Menta, Pôr do sol e Noite (botão de acessibilidade no topo), com visual suave e vidro fosco na barra; funciona junto com alto contraste e tamanho de texto.
- **Servidor é a autoridade:** tempo, validação do alvo, pontos e ranking. O cliente nunca recebe qual arquivo é o alvo; só envia o id do arquivo aberto.

## Modo teste (sandbox com bots)
Na tela inicial, **Modo teste (com bots)** cria uma sala de teste já com jogadores simulados. Você é o professor e vê tudo acontecendo, sem precisar de ninguém de verdade.
- **Bots com perfis** (Especialista, Atento, Mediano, Iniciante, Apressado, Distraído): leem a descrição, entram em pastas (às vezes erradas), abrem cópias e versões parecidas e, no fim, acham o documento. Os "Distraídos" às vezes desistem, o que testa o tempo limite da rodada.
- **Painel do modo teste** (embaixo da tela do professor): situação e pasta atual de cada bot em tempo real, velocidade (0,5× a 8×), adicionar/remover bots, avanço automático de nível e **Ver como jogador** (tela do celular embutida) ou **Jogar em outra aba** para você jogar contra os bots.
- Pessoas de verdade também podem entrar na sala de teste pelo PIN.
- **Relatório de simulação:** roda os 10 níveis inteiros em segundos (relógio virtual) e mostra, por nível, tamanho da árvore, quantos acharam, tempo médio/mais lento, erros e a barra tempo × limite; mais o desempenho por perfil. Também no terminal: `npm run simular -- 20 7 turma` (bots, sorteio, mistura).
- Desligar em produção: `SANDBOX=off`. Salas de teste sem ninguém de verdade expiram em 1 h.

## Executar localmente
```bash
npm install
cp .env.example .env     # opcional
npm run dev              # front em http://localhost:5173, servidor em :3000
# produção local:
npm run build && npm start   # tudo em http://localhost:3000
npm test                 # testes do motor, sockets, bots e simulação
npm run simular          # simulação de uma partida completa com bots, no terminal
```
Para testar com celulares na mesma rede, abra `http://IP-DO-COMPUTADOR:3000` (o QR Code usa o endereço aberto pelo professor).

## Estrutura
```
server/  engine.js (regras, rodadas, pontos) · tree.js (árvores por nível) · bots.js (bots do sandbox) · simulate.js (simulação) · sockets.js (Socket.IO, autenticação, limites) · store.js (persistência) · index.js
shared/  constants.js (níveis, pontuação, dicas educativas) · csv.js (exportação)
src/     App.jsx · pages/ (Home, Host, Player, Sandbox) · components/ · hooks/useGame.js · services/socket.js
tests/   engine.test.mjs · sockets.test.mjs · bots.test.mjs · images.test.mjs
scripts/ simular.mjs
```

## Hospedagem (Render / qualquer Node com WebSocket)
- Build: `npm install --include=dev && npm run build` · Start: `npm start` · Health: `/health`.
- Variáveis: veja `.env.example`. Não há segredos no código; as credenciais de professor/jogador são geradas por sala.
- **Persistência:** as sessões são gravadas em `DATA_DIR/rooms.json` (escrita atômica). Após reinício, as salas voltam, a rodada em andamento fica **pausada** e o tempo da queda não é descontado; jogadores e professor reconectam sozinhos.
- **Limitações do plano free do Render:** o serviço dorme após ~15 min sem tráfego e o disco é efêmero (as sessões se perdem ao dormir/redeploy). Para aulas, abra o site alguns minutos antes; para persistência real use plano pago com disco montado em `DATA_DIR`. Banco externo (Postgres/Redis) **não** está implementado: o `store.js` é o ponto de troca.
- Instância única: o estado vive em um processo. Para escalar horizontalmente seria necessário Redis adapter + banco.
- Front em outro domínio: defina `CLIENT_ORIGIN` e aponte o cliente ao servidor (hoje ele usa a mesma origem).

## Novidades da v1.5
- Modo teste com bots, painel e relatório de simulação (acima).
- **Correção:** remover um participante no meio da rodada deixava a rodada esperando por ele até o tempo acabar; agora ela encerra normalmente quando os demais acham.
- Caminho do documento revelado após a rodada; resultados em CSV; ícone de bot nas listas.
- `X-Frame-Options` passou de DENY para SAMEORIGIN (a tela do jogador é exibida dentro do painel do teste, na mesma origem).

## Hospedagem no Northflank (via Dockerfile)
O `Dockerfile` já está pronto (build em 2 estágios, porta 3000, `/health`).
1. No Northflank: **Create new → Service → Combined service** (build + deploy) e conecte o repositório do GitHub.
2. **Build type: Dockerfile**, caminho `/Dockerfile`, contexto `/`.
3. **Networking:** porta `3000`, protocolo **HTTP**, marque **Publicly expose**. WebSocket funciona no HTTP padrão.
4. **Health check** (opcional): HTTP, caminho `/health`, porta 3000.
5. **Replicas: 1** (o estado das salas vive em um processo).
6. **Persistência (opcional):** crie um volume e monte em `/data`; sem ele, as salas se perdem ao reiniciar ou fazer novo deploy.
7. **Variáveis de ambiente** (todas opcionais): veja `.env.example` (`SANDBOX=off`, `PENALIDADE_POR_ERRO`, ...). `PORT` e `NODE_ENV` já vêm definidos na imagem.
8. Salve e aguarde o build; o endereço público aparece no topo do serviço. O QR Code usa o endereço aberto pelo professor.

## Segurança implementada
Identidade vinculada ao socket (token do professor/jogador nunca vem do payload após a autenticação), comparação de tokens em tempo constante, validação de tipo/tamanho de todo evento, limite de eventos por socket, limite de tentativas inválidas de PIN/retomada e de criação de salas por IP, isolamento por sala, uma conclusão por jogador por nível, bloqueio de pontos retroativos.

## O que foi testado
`npm test` (36 testes, incluindo bots, simulação completa reproduzível, eventos do sandbox, CSV e a correção do jogador removido; os anteriores: incluindo erros/penalidade/desempate, busca de imagens com provedor simulado, proxy e validação de foto): sessões/PIN, apelidos, permissões, cronômetro/pausa, pontuação, empate, 10 níveis com 7 jogadores simulados, entrada tardia/bloqueio, reconexão, persistência, árvores (alvo único em várias sementes), adaptador de sockets (fluxo completo, reconexão, limites). Também foi executado um teste ponta a ponta no Chromium (professor + 4 jogadores, 10 níveis, pausa, ranking, entrada tardia, bloqueio, reconexão por recarga, pódio e encerramento).
**Ainda não verificado (v1.5):** as telas novas do sandbox (Sandbox.jsx e ajustes de CSS) tiveram a sintaxe validada, mas não foram abertas num navegador nem compiladas com o Vite; rode `npm install && npm run build` e confira. **Ainda não verificado:** a busca real no Openverse (o ambiente de teste não tem internet; o código foi testado com respostas simuladas e os endpoints de miniatura/Wikimedia seguem a documentação pública dos provedores, que pode mudar ou limitar requisições); execução com o pacote real `socket.io` e o build Vite (ambiente sem acesso à internet; use `npm install`, `npm test` e `npm run build` no seu ambiente), visual dos ícones reais e de QR Code legível por câmera, publicação na internet.
