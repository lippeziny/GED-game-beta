# Testes manuais — Drive Hunt GED

## Deploy / diagnóstico
- [ ] A raiz do repositório contém `package.json`, `render.yaml`, `index.html`, `src/` e `server/`.
- [ ] O serviço é do tipo Web Service (não Static Site).
- [ ] `npm install && npm run build` termina sem erros.
- [ ] `npm start` inicia o servidor na porta recebida por `PORT`.
- [ ] `/health` responde `ok: true` e `buildReady: true`.
- [ ] `/` abre a tela inicial do jogo, não uma página 404.

## Salas e convite
- [ ] Criar uma sala gera um código de seis caracteres.
- [ ] O link compartilhado contém `#/sala/CODIGO` e abre a tela de entrada.
- [ ] O botão **QR em tela cheia** abre um QR que pode ser lido pelo celular.
- [ ] Em computador, a apresentação ocupa a tela inteira e fecha por Esc ou pelo botão Fechar.
- [ ] Em celular, o QR e os controles cabem na tela sem rolagem horizontal.
- [ ] Pelo menos duas pessoas conseguem entrar e marcar Pronto.
- [ ] A contagem de 3 segundos é sincronizada.

## Partida
- [ ] A navegação de pastas funciona por toque e clique.
- [ ] Não existe campo ou botão de pesquisa de documentos.
- [ ] Ordenar por nome, tamanho e extensão funciona nos dois sentidos.
- [ ] Abrir um documento incorreto exibe seu conteúdo fictício e não registra conclusão.
- [ ] Abrir o documento correto registra tempo e posição e atualiza o ranking em tempo real.
- [ ] Os dez níveis funcionam e a sala avança quando todos terminam.

## Acessibilidade e dispositivos
- [ ] Aumentar/diminuir texto funciona.
- [ ] Alto contraste, redução de animações e botões maiores funcionam.
- [ ] A interface é utilizável em tela de celular e computador.

## Modo teste (sandbox)
- [ ] Na tela inicial, **Modo teste (com bots)** abre as opções; **Criar sala de teste** leva à tela do professor com o painel “Modo teste”.
- [ ] Os bots aparecem no lobby com o ícone de robô; **Iniciar partida** funciona normalmente.
- [ ] No painel, cada bot mostra situação, erros e a pasta onde está, atualizando durante a rodada.
- [ ] Velocidade 0,5×/1×/2×/4×/8× muda o ritmo dos bots na hora; **+1 bot**, **+5 bots** e **Remover bots** funcionam.
- [ ] **Avançar de nível sozinho** passa de nível alguns segundos depois do fim da rodada, até o pódio.
- [ ] **Ver como jogador** mostra a tela do celular dentro do painel; **Jogar em outra aba** abre uma sessão separada que joga junto com os bots.
- [ ] **Relatório de simulação** lista os 10 níveis com tempos e barras, sem travar; mudar bots/sorteio/perfil recalcula.
- [ ] Na tela final, **Baixar resultados (CSV)** gera um arquivo que abre no Excel com acentos corretos.
- [ ] Depois de cada rodada, o cartão do documento mostra “Onde estava: …”.
- [ ] Remover um jogador que ainda não achou, quando todos os outros já acharam, encerra a rodada.
