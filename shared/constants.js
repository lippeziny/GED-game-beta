// Constantes compartilhadas entre servidor e cliente.
export const TOTAL_LEVELS = 10;
export const COUNTDOWN_MS = 3000;
export const MAX_PLAYERS = 60;
export const NICK_MIN = 2;
export const NICK_MAX = 20;
// Ícones genéricos fixos (personagens desenhados no cliente, sem imagens externas).
// O jogador pode trocar por uma foto, mas nunca fica sem ícone: quem entra sem
// escolher recebe um destes automaticamente. Valor salvo: "icon:<id>".
export const GENERIC_ICON_IDS = ['raposa', 'gato', 'panda', 'robo', 'astronauta', 'pinguim', 'sapo', 'coruja', 'urso', 'dino', 'unicornio', 'estrela'];
export const parseGenericIcon = (v) => {
  if (typeof v !== 'string' || !v.startsWith('icon:')) return null;
  const id = v.slice(5);
  return GENERIC_ICON_IDS.includes(id) ? id : null;
};
// Pontuação por colocação (configurável: PONTOS_POR_COLOCACAO no ambiente, ex. "1000,900,800").
export const DEFAULT_POINTS = [1000, 900, 800, 700, 600];
export const MIN_POINTS = 100; // piso para colocações além da tabela
export const POINTS_STEP = 50; // decréscimo por colocação após a tabela
export const ERROR_PENALTY = 50; // pontos descontados por documento errado aberto (configurável)
// Dicas pedidas durante a busca: Dica 1, Dica 2 e Dica final (revela o nome do
// arquivo, por isso desconta bem mais). O desconto é aplicado sobre a
// pontuação da rodada, nunca sobre o total já conquistado.
export const HINT_COSTS = [50, 100, 300];
export const hintPenaltyForStage = (stage, costs = HINT_COSTS) => costs.slice(0, Math.max(0, Math.min(3, stage | 0))).reduce((a, b) => a + b, 0);

export const LEVEL_META = [
  { level: 1, title: 'Introdução', difficulty: 'Muito fácil', color: 'easy' },
  { level: 2, title: 'Organização básica', difficulty: 'Fácil', color: 'easy' },
  { level: 3, title: 'Classificação documental', difficulty: 'Fácil +', color: 'easy' },
  { level: 4, title: 'Estrutura intermediária', difficulty: 'Intermediário', color: 'mid' },
  { level: 5, title: 'Controle de versões', difficulty: 'Intermediário +', color: 'mid' },
  { level: 6, title: 'Busca por contexto', difficulty: 'Difícil', color: 'hard' },
  { level: 7, title: 'Complexidade avançada', difficulty: 'Difícil +', color: 'hard' },
  { level: 8, title: 'Gestão documental avançada', difficulty: 'Avançado', color: 'hard' },
  { level: 9, title: 'Desafio especializado', difficulty: 'Especialista', color: 'expert' },
  { level: 10, title: 'Desafio final', difficulty: 'Final', color: 'expert' },
];

export function pointsForPlace(place, table = DEFAULT_POINTS) {
  if (place < 1) return 0;
  if (place <= table.length) return table[place - 1];
  const last = table[table.length - 1];
  return Math.max(MIN_POINTS, last - (place - table.length) * POINTS_STEP);
}

// Pontos da rodada: colocação (tempo) menos penalidades por erros e por dicas
// reveladas, com piso para quem concluiu.
export function scoreFor(place, errors, table = DEFAULT_POINTS, penalty = ERROR_PENALTY, hintPenalty = 0) {
  return Math.max(MIN_POINTS, pointsForPlace(place, table) - Math.max(0, errors) * penalty - Math.max(0, hintPenalty));
}

export function formatMs(ms = 0) {
  const s = Math.max(0, ms) / 1000;
  return `${s.toFixed(2).replace('.', ',')} s`;
}

// Tempo limite por rodada (segundos), crescente com a dificuldade.
export const ROUND_SECONDS = [90, 120, 150, 180, 210, 240, 270, 300, 330, 360];

// Dicas educativas exibidas após cada rodada (feedback de GED).
export const TIPS = [
  'Hierarquia de pastas: o caminho Setor › Assunto › Tipo Documental já diz muito sobre o conteúdo antes de abrir o arquivo.',
  'Organização por setor: cada documento pertence a um setor responsável, indicado na pasta e no nome.',
  'Classificação documental: o tipo e o assunto compõem o nome do arquivo — use os dois para filtrar as pastas.',
  'Padronização: SETOR_TIPO_IDENTIFICADOR_REFERENCIA_DATA_STATUS.EXT. Seguir o padrão permite localizar e ordenar sem depender de busca.',
  'Controle de versões: V01, V02, V03… Quase sempre a versão mais alta e final é a vigente, mas confirme o que foi pedido.',
  'Rascunho não é versão final: documentos em revisão/rascunho indicam materiais ainda em elaboração.',
  'Nomes fora do padrão (hífens, “v1”, “(cópia)”) são sinais de duplicatas e dificultam a gestão documental.',
  'Mesmo tipo, setores diferentes: a pasta do setor evita confundir documentos parecidos.',
  'Extensão importa: o mesmo documento pode existir em PDF (leitura/assinatura) e DOCX (edição) com finalidades distintas.',
  'Boas práticas: padronizar nomes, versionar, separar vigente de arquivo e definir responsáveis reduz erros e retrabalho.',
];
