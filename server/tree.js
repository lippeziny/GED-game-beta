// Gerador determinístico da árvore documental de cada nível.
// Hierarquia: Empresa > Setor > Assunto > Tipo Documental (todos numerados).
// Nomenclatura dos arquivos: [SETOR]_[TIPO]_[IDENTIFICADOR]_[REFERENCIA]_[DATA]_[STATUS].[ext]
// O alvo é conhecido apenas pelo servidor (a árvore enviada ao cliente não o marca).
import { TOTAL_LEVELS } from '../shared/constants.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Estrutura consolidada: Setor > Assunto > Tipo Documental.
// Setores com nomes do dia a dia; assuntos e tipos curtos para caber na tela.
// Cada tipo é [nome exibido, token usado no nome do arquivo].
export const SECTORS = [
  {
    code: '01', sigla: 'rh', name: 'Recursos Humanos',
    subjects: [
      { code: '01.1', name: 'Recrutamento', token: 'Recrutamento', types: [['Edital Seletivo', 'Edital'], ['Currículo', 'Curriculo'], ['Parecer de Candidato', 'Parecer']] },
      { code: '01.2', name: 'Admissão', token: 'Admissao', types: [['Contrato de Trabalho', 'Contrato'], ['Ficha de Registro', 'Ficha'], ['Exame Admissional', 'ASO']] },
      { code: '01.3', name: 'Folha de Pagamento', token: 'Folha', types: [['Folha de Pagamento', 'Folha'], ['Recibo de Salário', 'Recibo'], ['Guia FGTS e INSS', 'Guia']] },
      { code: '01.4', name: 'Ponto e Férias', token: 'Ponto', types: [['Cartão de Ponto', 'Ponto'], ['Aviso de Férias', 'Ferias'], ['Atestado Médico', 'Atestado']] },
      { code: '01.5', name: 'Rescisão', token: 'Rescisao', types: [['Aviso Prévio', 'Aviso'], ['Rescisão TRCT', 'TRCT'], ['Seguro Desemprego', 'Seguro']] },
    ],
  },
  {
    code: '02', sigla: 'trib', name: 'Tributário',
    subjects: [
      { code: '02.1', name: 'Contabilidade', token: 'Contabilidade', types: [['Livro Diário', 'Diario'], ['Livro Razão', 'Razao'], ['Balancete', 'Balancete'], ['Balanço', 'Balanco']] },
      { code: '02.2', name: 'Obrigações', token: 'Obrigacoes', types: [['Guia DARF', 'DARF'], ['Guia ICMS', 'GIA'], ['Declaração IRPJ', 'IRPJ']] },
      { code: '02.3', name: 'Notas Fiscais', token: 'Notas', types: [['NF-e', 'NFe'], ['NFS-e', 'NFSe'], ['Cancelamento de NF', 'Cancelamento']] },
    ],
  },
  {
    code: '03', sigla: 'fin', name: 'Financeiro',
    subjects: [
      { code: '03.1', name: 'Contas', token: 'Contas', types: [['Fatura', 'Fatura'], ['Duplicata', 'Duplicata'], ['Boleto', 'Boleto'], ['Recibo RPA', 'RPA']] },
      { code: '03.2', name: 'Banco', token: 'Banco', types: [['Extrato', 'Extrato'], ['Conciliação', 'Conciliacao'], ['Borderô', 'Bordero']] },
      { code: '03.3', name: 'Caixa', token: 'Caixa', types: [['Fechamento de Caixa', 'Fechamento'], ['Sangria', 'Sangria'], ['Comprovante de Depósito', 'Deposito']] },
    ],
  },
  {
    code: '04', sigla: 'jur', name: 'Jurídico',
    subjects: [
      { code: '04.1', name: 'Societário', token: 'Societario', types: [['Contrato Social', 'Contrato_Social'], ['Alteração Contratual', 'Alteracao'], ['Ata de Assembleia', 'Ata'], ['Procuração', 'Procuracao']] },
      { code: '04.2', name: 'Contratos', token: 'Contratos', types: [['Contrato de Serviço', 'Servico'], ['Contrato de Compra', 'Compra'], ['Termo Aditivo', 'Aditivo'], ['Distrato', 'Distrato']] },
      { code: '04.3', name: 'Licenças', token: 'Licencas', types: [['Alvará', 'Alvara'], ['Certidão Negativa', 'CND'], ['AVCB', 'AVCB']] },
    ],
  },
  {
    code: '05', sigla: 'com', name: 'Compras',
    subjects: [
      { code: '05.1', name: 'Aquisições', token: 'Aquisicoes', types: [['Requisição de Compra', 'Requisicao'], ['Mapa de Cotação', 'Cotacao'], ['Ordem de Compra', 'Ordem']] },
      { code: '05.2', name: 'Patrimônio', token: 'Patrimonio', types: [['Termo Patrimonial', 'Termo'], ['Inventário Físico', 'Inventario'], ['Baixa de Bens', 'Baixa']] },
      { code: '05.3', name: 'Fornecedores', token: 'Fornecedores', types: [['Cadastro de Fornecedor', 'Cadastro'], ['Certidão de Fornecedor', 'Certidao'], ['Contrato de Fornecimento', 'Fornecimento']] },
    ],
  },
  {
    code: '06', sigla: 'log', name: 'Logística',
    subjects: [
      { code: '06.1', name: 'Recebimento', token: 'Recebimento', types: [['Nota de Entrada', 'DANFE'], ['Termo de Recebimento', 'Recebimento'], ['Não Conformidade', 'Nao_Conformidade']] },
      { code: '06.2', name: 'Consumo', token: 'Consumo', types: [['Requisição de Material', 'Material'], ['Transferência de Estoque', 'Transferencia'], ['Ficha de EPI', 'EPI']] },
      { code: '06.3', name: 'Estoque', token: 'Estoque', types: [['Inventário de Estoque', 'Inventario'], ['Perda e Descarte', 'Perda'], ['Curva ABC', 'Curva_ABC']] },
    ],
  },
];

const EXTS = ['pdf', 'docx', 'xlsx', 'pptx', 'txt', 'csv'];
const KB = { pdf: [180, 980], docx: [90, 620], xlsx: [120, 1450], pptx: [350, 2600], txt: [8, 85], csv: [25, 340] };

// A empresa sempre tem os 6 setores (a estrutura existe toda rodada); a
// dificuldade cresce pelo total de assuntos, de pastas de tipo documental,
// arquivos por pasta, armadilhas e janela de datas (meses).
// Regra: nunca uma pasta com um único filho (todo setor tem 2+ assuntos e
// todo assunto 2+ tipos).
const PARAMS = [
  { subjects: 12, types: 24, f: 2, x: 2, m: 6 },
  { subjects: 12, types: 26, f: 3, x: 3, m: 6 },
  { subjects: 13, types: 30, f: 4, x: 4, m: 9 },
  { subjects: 13, types: 34, f: 5, x: 6, m: 12 },
  { subjects: 14, types: 37, f: 6, x: 8, m: 12 },
  { subjects: 14, types: 40, f: 7, x: 10, m: 18 },
  { subjects: 15, types: 43, f: 8, x: 12, m: 18 },
  { subjects: 15, types: 46, f: 10, x: 16, m: 24 },
  { subjects: 16, types: 48, f: 12, x: 20, m: 24 },
  { subjects: 16, types: 50, f: 14, x: 24, m: 36 },
];

export const levelParams = (level) => PARAMS[level - 1];

// Tipos documentais ("achatados") para o sorteio do alvo por sala.
export const ALL_TYPES = SECTORS.flatMap((sector) => sector.subjects.flatMap((subject) => subject.types.map((type, ti) => ({ sector, subject, type: { n: type[0], k: type[1] }, ti }))));

// ---------- Textos e nomes ----------
export const slugify = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_');
// Token do nome do arquivo: minúsculas, como no padrão da empresa (sem caixa alta).
export const tokenize = (s) => slugify(s).toLowerCase();

export const formatDateBR = (iso = '') => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const pad = (n) => String(n).padStart(2, '0');
export const sectorFolder = (s) => `${s.code}. ${s.name}`;
export const subjectFolder = (s) => `${s.code}. ${s.name}`;
export const typeFolder = (subject, ti, type) => `${subject.code}.${ti + 1}. ${type.n}`;

// Nome oficial do arquivo, na fórmula genérica do GED:
// [SETOR]_[TIPO]_[IDENTIFICADOR]_[REFERENCIA]_[DATA]_[STATUS].[ext]
// Ex.: log_inventario_de_estoque_doc3452_estoque_2025-02-08_v05.xlsx
// O TIPO vai por extenso (sem abreviação) e tudo em minúsculas.
export function statusToken(status, ver) {
  const v = `v${pad(ver)}`;
  if (status === 'RASCUNHO') return `rascunho_${v}`;
  if (status === 'REVISAO') return `revisao_${v}`;
  return v;
}
export function fileNameOf({ date, setor, tipo, id, referencia, status = '', ver, ext }) {
  return `${setor}_${tipo}_${String(id).toLowerCase()}_${referencia}_${date}_${statusToken(status, ver)}.${String(ext).toLowerCase()}`;
}

// ---------- Situação-problema e dicas ----------
const SECTOR_STORIES = {
  '01': [
    'Um colaborador está com o processo em aberto no RH e a equipe precisa conferir a documentação antes de concluir.',
    'O departamento pessoal está atualizando o cadastro de um funcionário e precisa do registro correto para dar andamento.',
    'Durante uma conferência interna surgiu uma dúvida sobre um funcionário e o RH vai consultar o documento oficial.',
  ],
  '02': [
    'A contabilidade está fechando o período e precisa do documento atualizado para concluir a escrituração.',
    'A auditoria pediu os registros fiscais e a equipe precisa localizar o arquivo correto antes da apresentação.',
    'Há uma divergência nos lançamentos; a equipe vai conferir o documento arquivado antes de corrigir.',
  ],
  '03': [
    'O financeiro precisa validar um lançamento antes de liberar pagamentos e conciliações.',
    'A tesouraria está conferindo as movimentações e precisa do registro atualizado do período.',
    'Um pagamento está aguardando conferência e depende do documento que comprove o valor.',
  ],
  '04': [
    'O jurídico precisa conferir um documento antes de responder a uma solicitação formal.',
    'Uma decisão da empresa depende dessa documentação e o departamento jurídico pediu o arquivo atualizado.',
    'A empresa está preparando uma resposta formal e precisa validar o documento arquivado.',
  ],
  '05': [
    'O setor de compras está analisando uma aquisição e precisa do documento mais atualizado.',
    'A gestão quer conferir os bens e compras registrados antes de autorizar a próxima etapa.',
    'Uma solicitação de compra está aguardando o documento correto para ser concluída.',
  ],
  '06': [
    'O almoxarifado vai passar por conferência e precisa apresentar os registros atualizados.',
    'A equipe de materiais está fechando o período e precisa do documento mais recente.',
    'Chegou uma verificação surpresa no depósito e os responsáveis pediram a documentação do estoque.',
  ],
};

const HINT1_THEMES = [
  [/Inventario/, 'Inventário é um controle de estoque: é a conferência dos itens armazenados.'],
  [/Folha|Recibo/, 'Folha de pagamento reúne salários, descontos e encargos dos colaboradores.'],
  [/Contrato/, 'Contrato é o acordo formal que registra condições e responsabilidades entre as partes.'],
  [/Termo/, 'Termo é o registro formal de um compromisso, entrega ou encerramento.'],
  [/Certidao|CND/, 'Certidão é a declaração formal de que uma situação está regular ou registrada.'],
  [/Atestado/, 'Atestado é a comprovação formal de saúde ou de um fato apresentado.'],
  [/Extrato|Conciliacao|Bordero/, 'Documentos bancários mostram o que entrou e saiu da conta da empresa.'],
  [/DANFE|NFe|NFSe|Fatura|Duplicata|Boleto/, 'Documentos fiscais e financeiros registram compras, vendas e cobranças.'],
];

function describeTarget(info, rand, level = 1) {
  const { sector, subject, type } = info;
  const setor = sector.name;
  const assunto = subject.name;
  const tipo = type.n;
  const isInventory = sector.code === '06' && subject.code === '06.3' && type.k === 'Inventario';
  const story = isInventory
    ? 'Os superiores do almoxarife da empresa estão vindo verificar como está o inventário semestral dos últimos 6 meses.'
    : (SECTOR_STORIES[sector.code] || SECTOR_STORIES['01'])[Math.floor(rand() * 3)];
  // A pista do enunciado fica menos óbvia conforme o nível: nas primeiras
  // rodadas cita setor + tipo; depois só o tipo; nas últimas, só o assunto.
  const directive = level <= 3
    ? `Procure, no setor ${setor}, pelo arquivo de ${tipo.toLowerCase()} mais atualizado.`
    : level <= 6
      ? `Procure pelo arquivo de ${tipo.toLowerCase()} mais atualizado (versão final e data mais recente).`
      : `Localize, no setor ${setor}, o registro de ${assunto.toLowerCase()} mais atualizado (versão final).`;
  const situation = `${story} ${directive}`;
  const theme = (HINT1_THEMES.find(([re]) => re.test(type.k)) || [])[1]
    || `${tipo} é um documento do assunto ${assunto}.`;
  const hints = [
    `${theme} Siga o caminho Setor › Assunto › Tipo Documental: ${setor} › ${assunto} › ${tipo}.`,
    `Lembre-se das versões (V1, V2, V3...): fique com a versão final mais atual — v${pad(info.ver)}, de ${formatDateBR(info.date)}.`,
  ];
  return { situation, hints };
}

// ---------- Datas ----------
const END_MS = Date.UTC(2026, 11, 31);
const fmtISODate = (ms) => new Date(ms).toISOString().slice(0, 10);
function randomDate(rand, months) {
  const days = Math.floor(rand() * Math.max(1, months * 30));
  return fmtISODate(END_MS - days * 86400000);
}
function shiftDate(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return fmtISODate(Date.UTC(y, m - 1, d) + days * 86400000);
}

// ---------- Construção do nível ----------
function shuffled(arr, rand) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function targetDeck(seed) {
  const deck = [...ALL_TYPES];
  const random = rng((Math.imul(seed >>> 0, 2654435761) + 0x51ed270b) >>> 0);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function buildLevel(level, seed = 1) {
  if (level < 1 || level > TOTAL_LEVELS) throw new Error('Nível inválido');
  const P = PARAMS[level - 1];
  const rand = rng(seed * 7919 + level * 104729);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  const targetChoice = targetDeck(seed)[level - 1];
  const targetSector = targetChoice.sector;
  const targetSubject = targetChoice.subject;
  const targetType = targetChoice.type;
  const isInventory = targetSector.code === '06' && targetSubject.code === '06.3' && targetType.k === 'Inventario';
  const T = {
    date: randomDate(rand, isInventory ? 6 : P.m),
    ver: 1 + Math.floor(rand() * 5),
    ext: pick(EXTS),
    status: '',
    tipo: tokenize(targetType.n),
    assunto: tokenize(targetSubject.name),
  };

  let nextId = 1;
  const newId = () => `f${(nextId++).toString(36)}${Math.floor(rand() * 1296).toString(36)}`;
  const usedNames = new Set();
  const usedDocIds = new Set();
  const newDocId = () => {
    let id;
    do { id = `DOC${1000 + Math.floor(rand() * 9000)}`; } while (usedDocIds.has(id));
    usedDocIds.add(id);
    return id;
  };

  const root = { n: 'Empresa', c: [] };
  const leaves = []; // { sector, subject, type, folder, isTarget }
  // Todos os 6 setores entram em toda rodada; contagens exatas por nível,
  // garantindo 2+ assuntos por setor e 2+ tipos por assunto (nenhuma pasta com 1 filho).
  const sectorOrder = [targetSector, ...shuffled(SECTORS.filter((s) => s !== targetSector), rand)];
  const subjectsOf = new Map(sectorOrder.map((s) => [s, []]));
  // 1) cada setor recebe o alvo (no setor-alvo) e 2 assuntos no mínimo.
  subjectsOf.get(targetSector).push(targetSubject);
  for (const sector of sectorOrder) {
    const need = 2 - subjectsOf.get(sector).length;
    subjectsOf.get(sector).push(...shuffled(sector.subjects.filter((s) => !subjectsOf.get(sector).includes(s)), rand).slice(0, Math.max(0, need)));
  }
  // 2) distribui os assuntos restantes (até a capacidade de cada setor).
  let placed = [...subjectsOf.values()].reduce((n, list) => n + list.length, 0);
  const sectorsCycle = shuffled([...sectorOrder, ...sectorOrder], rand);
  for (let guard = 0; placed < P.subjects && guard < 200; guard += 1) {
    const sector = sectorsCycle[guard % sectorsCycle.length];
    const list = subjectsOf.get(sector);
    if (list.length >= sector.subjects.length) continue;
    const next = shuffled(sector.subjects.filter((s) => !list.includes(s)), rand)[0];
    if (next) { list.push(next); placed += 1; }
  }
  // 3) pastas de tipo: 2 por assunto e o resto distribuído entre os assuntos.
  const typesOf = new Map(); // subject -> type[] (com índice original)
  for (const sector of sectorOrder) {
    for (const subject of subjectsOf.get(sector)) {
      const all = subject.types.map((t, ti) => ({ n: t[0], k: t[1], ti }));
      const first = subject === targetSubject ? [all.find((t) => t.k === targetType.k)] : [];
      const rest = shuffled(all.filter((t) => !first.includes(t)), rand);
      typesOf.set(subject, [...first, ...rest].slice(0, 2));
    }
  }
  let typeCount = [...typesOf.values()].reduce((n, list) => n + list.length, 0);
  const subjectsCycle = shuffled([...typesOf.keys(), ...typesOf.keys()], rand);
  for (let guard = 0; typeCount < P.types && guard < 400; guard += 1) {
    const subject = subjectsCycle[guard % subjectsCycle.length];
    const list = typesOf.get(subject);
    if (list.length >= Math.min(4, subject.types.length)) continue;
    const next = subject.types.map((t, ti) => ({ n: t[0], k: t[1], ti })).find((t) => !list.some((x) => x.k === t.k));
    if (next) { list.push(next); typeCount += 1; }
  }
  // 4) materializa Setor > Assunto > Tipo e embaralha a ordem dos tipos.
  for (const sector of sectorOrder) {
    const sNode = { n: sectorFolder(sector), c: [] };
    root.c.push(sNode);
    for (const subject of subjectsOf.get(sector)) {
      const aNode = { n: subjectFolder(subject), c: [] };
      sNode.c.push(aNode);
      const list = typesOf.get(subject);
      const ordered = subject === targetSubject
        ? [list.find((t) => t.k === targetType.k), ...shuffled(list.filter((t) => t.k !== targetType.k), rand)]
        : shuffled(list, rand);
      for (const type of ordered) {
        const tNode = { n: typeFolder(subject, type.ti, type), c: [] };
        aNode.c.push(tNode);
        leaves.push({ sector, subject, type, folder: tNode, isTarget: sector === targetSector && subject === targetSubject && type.k === targetType.k });
      }
    }
  }
  const targetLeaf = leaves.find((l) => l.isTarget);

  const addFile = (leaf, spec, forcedName) => {
    const docId = spec.docId || newDocId();
    const name = forcedName || fileNameOf({ date: spec.date, setor: leaf.sector.sigla, tipo: spec.tipo, id: docId, referencia: tokenize(leaf.subject.name), status: spec.status, ver: spec.ver, ext: spec.ext });
    if (usedNames.has(name)) return false;
    usedNames.add(name);
    const [lo, hi] = KB[spec.ext];
    const kb = lo + Math.floor(rand() * (hi - lo + 1));
    const file = {
      id: newId(), n: name, e: spec.ext, s: kb * 1024,
      tp: spec.tpName, as: spec.asName, d: leaf.sector.code, sec: leaf.sector.name, su: leaf.subject.name,
      v: pad(spec.ver), st: spec.status, cl: leaf.subject.code, cr: spec.date, mt: `${pad(8 + Math.floor(rand() * 10))}:${pad(Math.floor(rand() * 60))}`, md: spec.date, docId,
    };
    leaf.folder.c.push(file);
    return file;
  };

  // Nomes completos (sem abreviar), em minúsculas, como no padrão da empresa.
  const specOf = (leaf) => ({ tipo: tokenize(leaf.type.n), assunto: tokenize(leaf.subject.name), tpName: leaf.type.n, asName: leaf.subject.name });

  // Alvo: único na árvore e o arquivo final mais atualizado da sua pasta de tipo.
  const targetFile = addFile(targetLeaf, { ...T, tpName: targetType.n, asName: targetSubject.name });
  if (!targetFile) throw new Error('Falha ao gerar o documento-alvo');

  // Enchimento: arquivos plausíveis em todas as pastas de tipo documental.
  // Dentro de cada pasta a maioria dos arquivos é do próprio tipo, mas parte
  // vem de tipos vizinhos do mesmo assunto (ex.: em “Inventário de Estoque”
  // aparecem também “Inventário Físico” e “Perda e Descarte”): o jogador caça
  // de verdade em vez de só ordenar clones do mesmo nome por data/versão.
  const MIX_NEIGHBOR = 0.4;
  const neighborsOf = (leaf) => leaf.subject.types
    .map((t, ti) => ({ n: t[0], k: t[1], ti }))
    .filter((t) => t.k !== leaf.type.k);
  leaves.forEach((leaf) => {
    let guard = 0; let added = 0;
    const neighbors = neighborsOf(leaf);
    while (added < P.f && guard < P.f * 12 + 12) {
      guard += 1;
      const status = pick(['', '', '', '', 'RASCUNHO', 'REVISAO']);
      const neighbor = neighbors.length && rand() < MIX_NEIGHBOR ? pick(neighbors) : null;
      const spec = {
        tipo: neighbor ? tokenize(neighbor.n) : tokenize(leaf.type.n),
        assunto: tokenize(leaf.subject.name),
        tpName: neighbor ? neighbor.n : leaf.type.n,
        asName: leaf.subject.name,
        date: randomDate(rand, P.m),
        ver: 1 + Math.floor(rand() * 5),
        status,
        ext: pick(EXTS),
      };
      // O alvo é sempre o arquivo final mais atualizado do seu tipo (em qualquer pasta).
      const sameAsTargetType = spec.tipo === T.tipo && spec.assunto === T.assunto;
      if (!leaf.isTarget && sameAsTargetType && status === '' && (spec.date > T.date || (spec.date === T.date && spec.ver > T.ver))) continue;
      if (leaf.isTarget) {
        if (spec.date === T.date && spec.ver === T.ver && spec.ext === T.ext && spec.tipo === T.tipo) continue; // combinação só do alvo
        if (sameAsTargetType && status === '' && (spec.date > T.date || (spec.date === T.date && spec.ver > T.ver))) continue; // alvo é o mais atual
      }
      if (addFile(leaf, spec)) added += 1;
    }
  });

  // Armadilhas: variações de um atributo do alvo (data, versão, formato, pasta, padrão).
  const base = (over = {}) => ({ tipo: T.tipo, assunto: T.assunto, tpName: targetType.n, asName: targetSubject.name, date: T.date, ver: T.ver, ext: T.ext, status: '', ...over });
  const siblingLeaf = leaves.find((l) => l.sector === targetSector && l.subject === targetSubject && !l.isTarget) || targetLeaf;
  const sameTypeOtherSector = leaves.find((l) => l.type.k === targetType.k && l.sector !== targetSector) || null;
  const otherExt = EXTS.filter((e) => e !== T.ext);
  const variants = [
    () => ({ spec: base({ ver: T.ver > 1 ? T.ver - 1 : T.ver + 1, date: shiftDate(T.date, -90) }), leaf: targetLeaf }),
    () => ({ spec: base({ status: 'RASCUNHO' }), leaf: targetLeaf }),
    () => ({ spec: base({ ext: pick(otherExt) }), leaf: targetLeaf }),
    () => ({ spec: base({ date: shiftDate(T.date, -60) }), leaf: targetLeaf }),
    () => sameTypeOtherSector
      ? { spec: base(), leaf: sameTypeOtherSector }
      : { spec: base({ date: shiftDate(T.date, -120) }), leaf: siblingLeaf },
    () => ({ spec: base({ ver: Math.min(9, T.ver + 1), status: 'REVISAO' }), leaf: targetLeaf }),
    () => ({ spec: { ...specOf(siblingLeaf), date: T.date, ver: T.ver, ext: T.ext, status: '' }, leaf: siblingLeaf }),
    () => ({ spec: base(), leaf: targetLeaf, name: targetFile.n.replace(/_/g, '-') }),
    () => ({ spec: base(), leaf: targetLeaf, name: targetFile.n.replace(/_v(\d{2})\./, '_V$1.') }),
    () => ({ spec: base(), leaf: targetLeaf, name: targetFile.n.replace(/\.(\w+)$/, ' (cópia).$1') }),
    () => ({ spec: base({ date: shiftDate(T.date, -30), ext: pick(otherExt) }), leaf: targetLeaf }),
    () => ({ spec: base({ ver: Math.max(1, T.ver - 1), status: 'RASCUNHO', ext: pick(otherExt) }), leaf: targetLeaf }),
  ];
  for (let i = 0; i < P.x; i += 1) {
    const v = variants[i % variants.length]();
    if (!v || !v.leaf) continue;
    addFile(v.leaf, v.spec, v.name);
  }

  root.c.sort((a, b) => a.n.localeCompare(b.n, 'pt-BR'));
  const described = describeTarget({ sector: targetSector, subject: targetSubject, type: targetType, date: T.date, ver: T.ver, ext: T.ext }, rand, level);
  return {
    root, targetId: targetFile.id, targetName: targetFile.n,
    target: { tipo: T.tipo, assunto: T.assunto, dept: targetSector.code, date: T.date, ver: T.ver, status: T.status, ext: T.ext, docId: targetFile.docId },
    situation: described.situation,
    hints: described.hints, // dicas 1 e 2 (a dica final é o próprio nome do arquivo)
    description: described.situation,
    level,
  };
}

export function countNodes(node) {
  let files = 0; let folders = 0; let depth = 0;
  const walk = (n, dpt) => {
    depth = Math.max(depth, dpt);
    (n.c || []).forEach((ch) => { if (ch.id) files += 1; else { folders += 1; walk(ch, dpt + 1); } });
  };
  walk(node, 0);
  return { files, folders, depth };
}

export function findById(node, id) {
  for (const ch of node.c || []) {
    if (ch.id === id) return ch;
    if (!ch.id) { const r = findById(ch, id); if (r) return r; }
  }
  return null;
}

// Caminho até um arquivo: pastas (da raiz até a pasta final) e o próprio arquivo.
export function locate(node, id, trail = []) {
  const here = [...trail, node];
  for (const ch of node.c || []) {
    if (ch.id === id) return { folders: here, file: ch };
    if (!ch.id) { const r = locate(ch, id, here); if (r) return r; }
  }
  return null;
}

// Nomes das pastas do caminho (ex.: ['Empresa', '06. Logística', '06.3. Estoque', '06.3.1. Inventário de Estoque']).
export function pathNames(root, id) {
  const r = locate(root, id);
  return r ? r.folders.map((f) => f.n) : [];
}
