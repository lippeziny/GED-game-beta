// Gerador determinístico da árvore documental de cada nível.
// Hierarquia arquivística oficial do jogo: Empresa > Setor > Assunto > Tipo Documental.
// Nomenclatura dos arquivos: AAAA-MM-DD_TIPO_ASSUNTO_ID_VERSÃO.EXT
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

// Estrutura consolidada Setor > Assunto > Tipo Documental (inclui Almoxarifado).
export const SECTORS = [
  {
    code: '01', folder: '01. DEPARTAMENTO_PESSOAL_E_RH',
    subjects: [
      { code: '01.1', name: 'Recrutamento e Seleção', types: ['Edital_de_Processo_Seletivo', 'Ficha_de_Inscricao_e_Curriculo', 'Parecer_de_Avaliacao_de_Candidato'] },
      { code: '01.2', name: 'Admissão e Registro', types: ['Contrato_Individual_de_Trabalho', 'Ficha_de_Registro_de_Empregado', 'Atestado_de_Saude_Ocupacional_ASO'] },
      { code: '01.3', name: 'Folha de Pagamento e Encargos', types: ['Folha_Analitica_de_Pagamento', 'Recibo_de_Pagamento_de_Salario', 'Guia_de_Recolhimento_do_FGTS_e_INSS'] },
      { code: '01.4', name: 'Controle de Frequência e Férias', types: ['Cartao_ou_Espelho_de_Ponto', 'Aviso_e_Recibo_de_Ferias', 'Atestado_Medico_para_Abono'] },
      { code: '01.5', name: 'Rescisão Contratual', types: ['Aviso_Previo', 'Termo_de_Rescisao_do_Contrato_de_Trabalho_TRCT', 'Guia_de_Seguro_Desemprego'] },
    ],
  },
  {
    code: '02', folder: '02. CONTABILIDADE_E_FISCAL',
    subjects: [
      { code: '02.1', name: 'Escrituração Contábil', types: ['Livro_Diario', 'Livro_Razao', 'Balancete_de_Verificacao', 'Balanco_Patrimonial'] },
      { code: '02.2', name: 'Obrigações Fiscais e Tributárias', types: ['Nota_Fiscal_Eletronica_NFe_e_NFSe', 'Documento_de_Arrecadacao_de_Receitas_Federais_DARF', 'Guia_de_Informacao_e_Apuracao_do_ICMS_GIA'] },
    ],
  },
  {
    code: '03', folder: '03. FINANCEIRO_E_TESOURARIA',
    subjects: [
      { code: '03.1', name: 'Contas a Pagar e a Receber', types: ['Fatura_Comercial', 'Duplicata_Mercantil', 'Boleto_Bancario_e_Comprovante_de_Quitacao', 'Recibo_de_Pagamento_Autonomo_RPA'] },
      { code: '03.2', name: 'Movimentação Bancária', types: ['Extrato_de_Conta_Corrente', 'Relatorio_de_Conciliacao_Bancaria', 'Bordero_de_Pagamento'] },
    ],
  },
  {
    code: '04', folder: '04. JURÍDICO_E_SOCIETÁRIO',
    subjects: [
      { code: '04.1', name: 'Constituição e Alteração Societária', types: ['Contrato_Social_ou_Estatuto', 'Alteracao_Contratual', 'Ata_de_Assembleia_Geral', 'Procuracao_Publica_ou_Particular'] },
      { code: '04.2', name: 'Contratos e Convênios', types: ['Contrato_de_Prestacao_de_Servicos', 'Contrato_de_Compra_e_Venda', 'Termo_Aditivo_Contratual', 'Termo_de_Distrato'] },
      { code: '04.3', name: 'Licenciamento e Regularidade', types: ['Alvara_de_Funcionamento', 'Certidao_Negativa_de_Debitos_CND', 'Auto_de_Vistoria_do_Corpo_de_Bombeiros_AVCB'] },
    ],
  },
  {
    code: '05', folder: '05. COMPRAS_E_PATRIMÔNIO',
    subjects: [
      { code: '05.1', name: 'Aquisição de Bens e Serviços', types: ['Requisicao_de_Compra', 'Mapa_de_Cotacao_de_Precos', 'Ordem_de_Compra_ou_Servico'] },
      { code: '05.2', name: 'Controle Patrimonial e Bens', types: ['Termo_de_Responsabilidade_Patrimonial', 'Relatorio_de_Inventario_Fisico', 'Termo_de_Baixa_de_Bens'] },
    ],
  },
  {
    code: '06', folder: '06. ALMOXARIFADO_E_MATERIAIS',
    subjects: [
      { code: '06.1', name: 'Recebimento e Conferência', types: ['Nota_Fiscal_de_Entrada_DANFE', 'Termo_de_Recebimento_e_Conferencia', 'Relatorio_de_Nao_Conformidade_ou_Devolucao'] },
      { code: '06.2', name: 'Movimentação e Consumo Interno', types: ['Requisicao_de_Material_de_Consumo', 'Guia_de_Saida_ou_Transferencia_de_Estoque', 'Ficha_de_Controle_de_EPI'] },
      { code: '06.3', name: 'Controle e Auditoria de Estoque', types: ['Relatorio_de_Inventario_de_Estoque', 'Termo_de_Perda_Avaria_ou_Descarte'] },
    ],
  },
];

// Lista plana de todos os tipos documentais (para o sorteio do alvo por sala).
export const ALL_TYPES = SECTORS.flatMap((sector) => sector.subjects.flatMap((subject) => subject.types.map((type, ti) => ({ sector, subject, type, ti }))));

const EXTS = ['pdf', 'docx', 'xlsx', 'pptx', 'txt', 'csv'];
const KB = { pdf: [180, 980], docx: [90, 620], xlsx: [120, 1450], pptx: [350, 2600], txt: [8, 85], csv: [25, 340] };

// k: pastas de tipo documental incluídas (exatamente k, o que garante a
// dificuldade crescente); f: arquivos por pasta; x: armadilhas; m: janela de
// datas (meses). O alvo sempre está entre as pastas incluídas.
const PARAMS = [
  { k: 8, f: 4, x: 2, m: 6 },
  { k: 12, f: 4, x: 3, m: 6 },
  { k: 18, f: 5, x: 4, m: 9 },
  { k: 24, f: 5, x: 6, m: 12 },
  { k: 30, f: 6, x: 8, m: 12 },
  { k: 36, f: 7, x: 10, m: 18 },
  { k: 42, f: 8, x: 12, m: 18 },
  { k: 46, f: 10, x: 16, m: 24 },
  { k: 50, f: 12, x: 20, m: 24 },
  { k: 50, f: 14, x: 24, m: 36 },
];

export const levelParams = (level) => PARAMS[level - 1];

// ---------- Nomes e textos humanos ----------
export const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_');

const PT_WORDS = {
  DE: 'de', DO: 'do', DA: 'da', E: 'e', OU: 'ou', PARA: 'para', EM: 'em', AO: 'ao', A: 'a',
  INSCRICAO: 'Inscrição', CURRICULO: 'Currículo', AVALIACAO: 'Avaliação', SAUDE: 'Saúde',
  ANALITICA: 'Analítica', SALARIO: 'Salário', CARTAO: 'Cartão', FERIAS: 'Férias', MEDICO: 'Médico',
  PREVIO: 'Prévio', RESCISAO: 'Rescisão', DIARIO: 'Diário', RAZAO: 'Razão', VERIFICACAO: 'Verificação',
  BALANCO: 'Balanço', ELETRONICA: 'Eletrônica', ARRECADACAO: 'Arrecadação', INFORMACAO: 'Informação',
  APURACAO: 'Apuração', MOVIMENTACAO: 'Movimentação', CONCILIACAO: 'Conciliação', ALTERACAO: 'Alteração',
  PROCURACAO: 'Procuração', PRESTACAO: 'Prestação', SERVICOS: 'Serviços', ALVARA: 'Alvará',
  CERTIDAO: 'Certidão', DEBITOS: 'Débitos', REQUISICAO: 'Requisição', COTACAO: 'Cotação', PRECOS: 'Preços',
  INVENTARIO: 'Inventário', FISICO: 'Físico', CONFERENCIA: 'Conferência', NAO: 'Não', CONFORMIDADE: 'Conformidade',
  DEVOLUCAO: 'Devolução', SAIDA: 'Saída', TRANSFERENCIA: 'Transferência', QUITACAO: 'Quitação',
  BANCARIO: 'Bancário', BANCARIA: 'Bancária', TEMPORARIA: 'temporária', NFE: 'NF-e',
};

const ACRONYMS = new Set(['ASO', 'FGTS', 'INSS', 'DARF', 'GIA', 'ICMS', 'NFSE', 'CND', 'AVCB', 'RPA', 'DANFE', 'EPI', 'TRCT', 'RH']);
function humanWords(str) {
  return String(str).split(/[\s_]+/).filter(Boolean).map((w) => {
    const up = slugify(w);
    if (PT_WORDS[up]) return PT_WORDS[up];
    if (ACRONYMS.has(up)) return up === 'NFSE' ? 'NFSe' : up;
    const low = w.toLowerCase();
    return low.charAt(0).toUpperCase() + low.slice(1);
  }).join(' ');
}
export const typeHuman = (typeFolder) => humanWords(typeFolder);
export const sectorHuman = (sector) => humanWords(sector.folder.replace(/^\d+\.\s*/, ''));
export const formatDateBR = (iso = '') => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };

const pad = (n) => String(n).padStart(2, '0');

// Nome oficial do arquivo: AAAA-MM-DD_TIPO_ASSUNTO_ID_VERSÃO.EXT
export function fileNameOf({ date, tipo, assunto, id, ver, ext }) {
  return `${date}_${tipo}_${assunto}_${id}_V${pad(ver)}.${ext}`;
}
// Compatibilidade com o nome antigo do helper (outros módulos não dependem mais dele).
export const docName = (d) => fileNameOf({
  date: d.date || `${d.year}-01-01`, tipo: d.tipo, assunto: d.assunto, id: d.docId || 'DOC0000', ver: d.ver, ext: d.ext,
});

// ---------- Situação-problema e dicas ----------
const SECTOR_STORIES = {
  '01': [
    'A gestão de pessoas precisa conferir a documentação de {assunto} antes de concluir um procedimento com um colaborador.',
    'O departamento pessoal está atualizando um cadastro e precisa do documento correto de {assunto} para dar andamento ao processo.',
    'Durante uma conferência interna, surgiu uma dúvida sobre {assunto} e a equipe precisa consultar o registro oficial.',
  ],
  '02': [
    'A contabilidade está fechando o período e precisa do documento de {assunto} atualizado para concluir a escrituração.',
    'A auditoria pediu os registros de {assunto} e a equipe precisa localizar o arquivo correto antes da apresentação.',
    'Há uma divergência nos lançamentos de {assunto}; a equipe precisa conferir o documento arquivado.',
  ],
  '03': [
    'O financeiro precisa validar um lançamento de {assunto} antes de liberar pagamentos e conciliações.',
    'A tesouraria está conferindo as movimentações de {assunto} e precisa do registro atualizado.',
    'Um pagamento está aguardando conferência e depende do documento de {assunto} que comprove o valor.',
  ],
  '04': [
    'O jurídico precisa conferir um documento de {assunto} antes de responder a uma solicitação formal.',
    'Uma decisão depende da documentação de {assunto} e o departamento jurídico pediu o arquivo atualizado.',
    'A empresa está preparando uma resposta formal e precisa validar o documento de {assunto}.',
  ],
  '05': [
    'O setor de compras está analisando uma aquisição e precisa do documento de {assunto} mais atualizado.',
    'A gestão quer conferir os bens e compras registrados em {assunto} antes de autorizar a próxima etapa.',
    'Uma solicitação de compra está aguardando o documento de {assunto} para ser concluída.',
  ],
  '06': [
    'Os superiores do almoxarife da empresa estão vindo verificar como está o controle de materiais e pediram a documentação atualizada.',
    'O almoxarifado vai passar por conferência e precisa apresentar os registros de {assunto} atualizados.',
    'A equipe de materiais está fechando o período e precisa do documento de {assunto} mais recente.',
  ],
};

const DIRECTIVES = [
  'Procure pelo arquivo mais atualizado do tipo {tipo}.',
  'Localize a versão mais recente e final do documento de {tipo}.',
  'Encontre o arquivo de {tipo} com a data mais recente.',
  'A equipe precisa da versão atualizada de {tipo}: procure pelo arquivo mais recente.',
];

const HINT1_THEMES = [
  [/INVENTARIO/, 'Inventário é um controle de estoque: é a conferência dos itens armazenados.'],
  [/FOLHA.*PAGAMENTO|RECIBO_DE_PAGAMENTO/, 'Folha de pagamento reúne salários, descontos e encargos dos colaboradores.'],
  [/CONTRATO/, 'Contrato é o acordo formal que registra condições e responsabilidades entre as partes.'],
  [/TERMO/, 'Termo é o registro formal de um compromisso, entrega ou encerramento.'],
  [/RELATORIO/, 'Relatório é o documento que consolida informações de um período ou atividade.'],
  [/NOTA_FISCAL/, 'Nota fiscal é o documento da operação fiscal de compra ou entrada de mercadoria.'],
  [/CERTIDAO/, 'Certidão é a declaração formal de que uma situação está regular ou registrada.'],
  [/ATESTADO/, 'Atestado é a comprovação formal de saúde ou de um fato apresentado.'],
];

function describeTarget(info, rand) {
  const tipoH = typeHuman(info.type);
  const assuntoH = info.subject.name;
  const setorH = sectorHuman(info.sector);
  const tipoSlug = slugify(info.type);
  let story;
  if (info.sector.code === '06' && info.subject.code === '06.3' && tipoSlug.includes('INVENTARIO_DE_ESTOQUE')) {
    story = 'Os superiores do almoxarife da empresa estão vindo verificar como está o inventário semestral dos últimos 6 meses.';
  } else {
    const stories = SECTOR_STORIES[info.sector.code] || SECTOR_STORIES['01'];
    story = stories[Math.floor(rand() * stories.length)]
      .replace('{assunto}', assuntoH.toLowerCase()).replace('{tipo}', tipoH.toLowerCase());
  }
  const directive = DIRECTIVES[Math.floor(rand() * DIRECTIVES.length)].replace('{tipo}', tipoH.toLowerCase());
  const situation = `${story} ${directive}`;
  const clues = `No nome do arquivo, siga o padrão AAAA-MM-DD_TIPO_ASSUNTO_ID_VERSÃO.EXT: procure o tipo “${tipoH}”, assunto “${assuntoH}”, no setor ${setorH}, com data ${info.date} (${formatDateBR(info.date)}), versão V${pad(info.ver)} (final) e formato ${info.ext.toUpperCase()}.`;
  const theme = (HINT1_THEMES.find(([re]) => re.test(tipoSlug)) || [])[1]
    || `${tipoH} é um documento do assunto ${assuntoH}.`;
  const hints = [
    `${theme} Comece pelo caminho Setor › Assunto › Tipo Documental: ${setorH} › ${assuntoH}.`,
    `Lembre-se das versões (V1, V2, V3...): fique com a versão final mais atual — V${pad(info.ver)}, de ${formatDateBR(info.date)}.`,
  ];
  return { situation, clues, hints };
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
  const targetTipoSlug = slugify(targetType);
  const targetAssuntoSlug = slugify(targetSubject.name);
  const inventarioSemestral = targetSector.code === '06' && targetSubject.code === '06.3' && targetTipoSlug.includes('INVENTARIO_DE_ESTOQUE');
  const T = {
    date: randomDate(rand, inventarioSemestral ? 6 : P.m),
    ver: 1 + Math.floor(rand() * 5),
    ext: pick(EXTS),
    status: '',
    tipo: targetTipoSlug,
    assunto: targetAssuntoSlug,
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
  // Pastas incluídas: exatamente P.k tipos documentais (o alvo + sorteados),
  // montadas na ordem da hierarquia (setor › assunto › tipo).
  const allLeafInfos = ALL_TYPES.map((x) => ({ ...x, isTarget: x.sector === targetSector && x.subject === targetSubject && x.type === targetType }));
  const includedInfos = [allLeafInfos.find((x) => x.isTarget), ...shuffled(allLeafInfos.filter((x) => !x.isTarget), rand)]
    .slice(0, P.k)
    .sort((a, b) => a.sector.code.localeCompare(b.sector.code) || a.subject.code.localeCompare(b.subject.code) || a.type.localeCompare(b.type));
  const sectorNodes = new Map(); const subjectNodes = new Map();
  includedInfos.forEach((info) => {
    if (!sectorNodes.has(info.sector.code)) {
      const sNode = { n: info.sector.folder, c: [] };
      sectorNodes.set(info.sector.code, sNode);
      root.c.push(sNode);
    }
    const sNode = sectorNodes.get(info.sector.code);
    if (!subjectNodes.has(info.subject.code)) {
      const aNode = { n: `${info.subject.code}. ${info.subject.name}`, c: [] };
      subjectNodes.set(info.subject.code, aNode);
      sNode.c.push(aNode);
    }
    const aNode = subjectNodes.get(info.subject.code);
    const tNode = { n: info.type, c: [] };
    aNode.c.push(tNode);
    leaves.push({ sector: info.sector, subject: info.subject, type: info.type, folder: tNode, isTarget: Boolean(info.isTarget) });
  });
  const targetLeaf = leaves.find((l) => l.isTarget);

  const addFile = (leaf, spec, forcedName) => {
    const docId = spec.docId || newDocId();
    const name = forcedName || fileNameOf({ date: spec.date, tipo: spec.tipo, assunto: spec.assunto, id: docId, ver: spec.ver, ext: spec.ext });
    if (usedNames.has(name)) return false;
    usedNames.add(name);
    const [lo, hi] = KB[spec.ext];
    const kb = lo + Math.floor(rand() * (hi - lo + 1));
    const file = {
      id: newId(), n: name, e: spec.ext, s: kb * 1024,
      tp: spec.tipo, as: spec.assunto, d: leaf.sector.code, sec: sectorHuman(leaf.sector), su: leaf.subject.name,
      v: pad(spec.ver), st: spec.status, cl: leaf.subject.code, cr: spec.date, mt: `${pad(8 + Math.floor(rand() * 10))}:${pad(Math.floor(rand() * 60))}`, md: spec.date, docId,
    };
    leaf.folder.c.push(file);
    return file;
  };

  const specOf = (leaf) => ({
    tipo: slugify(leaf.type), assunto: slugify(leaf.subject.name),
  });

  // Alvo: único na árvore e o arquivo final mais atualizado da sua pasta de tipo.
  const targetSpec = { ...T };
  const targetFile = addFile(targetLeaf, targetSpec);
  if (!targetFile) throw new Error('Falha ao gerar o documento-alvo');

  // Enchimento: arquivos plausíveis em todas as pastas de tipo documental.
  leaves.forEach((leaf) => {
    let guard = 0; let added = 0;
    while (added < P.f && guard < P.f * 12 + 12) {
      guard += 1;
      const status = pick(['', '', '', '', 'RASCUNHO', 'REVISAO']);
      const spec = {
        ...specOf(leaf),
        date: randomDate(rand, P.m),
        ver: 1 + Math.floor(rand() * 5),
        status,
        ext: pick(EXTS),
      };
      if (leaf.isTarget) {
        if (spec.date === T.date && spec.ver === T.ver && spec.ext === T.ext) continue; // combinação só do alvo
        if (status === '' && (spec.date > T.date || (spec.date === T.date && spec.ver > T.ver))) continue; // alvo é o mais atual
      }
      if (addFile(leaf, spec)) added += 1;
    }
  });

  // Armadilhas: variações de um atributo do alvo (data, versão, formato, pasta, padrão).
  const base = (over = {}) => ({ tipo: T.tipo, assunto: T.assunto, date: T.date, ver: T.ver, ext: T.ext, status: '', ...over });
  const siblingLeaf = leaves.find((l) => l.sector === targetSector && l.subject === targetSubject && !l.isTarget) || targetLeaf;
  const sameTypeOtherSector = leaves.find((l) => slugify(l.type) === targetTipoSlug && l.sector !== targetSector) || null;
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
    () => ({ spec: base({ tipo: slugify(siblingLeaf.type), assunto: slugify(siblingLeaf.subject.name) }), leaf: siblingLeaf }),
    () => ({ spec: base(), leaf: targetLeaf, name: targetFile.n.replace(/_/g, '-') }),
    () => ({ spec: base(), leaf: targetLeaf, name: targetFile.n.replace(/_V(\d{2})\./, '_v$1.') }),
    () => ({ spec: base(), leaf: targetLeaf, name: targetFile.n.replace(/\.(\w+)$/, ' (cópia).$1') }),
    () => ({ spec: base({ date: shiftDate(T.date, -30), ext: pick(otherExt) }), leaf: targetLeaf }),
    () => ({ spec: base({ ver: Math.max(1, T.ver - 1), status: 'RASCUNHO', ext: pick(otherExt) }), leaf: targetLeaf }),
  ];
  const sameSectorLeaves = leaves.filter((l) => l.sector === targetSector);
  for (let i = 0; i < P.x; i += 1) {
    const v = variants[i % variants.length]();
    if (!v || !v.leaf) continue;
    const leaf = i >= variants.length ? pick(sameSectorLeaves) : v.leaf;
    addFile(leaf, v.spec, v.name);
  }

  root.c.sort((a, b) => a.n.localeCompare(b.n));
  const info = {
    sector: targetSector, subject: targetSubject, type: targetType,
    date: T.date, ver: T.ver, ext: T.ext,
  };
  const described = describeTarget(info, rand);
  return {
    root, targetId: targetFile.id, targetName: targetFile.n,
    target: { tipo: T.tipo, assunto: T.assunto, dept: targetSector.code, date: T.date, ver: T.ver, status: T.status, ext: T.ext, docId: targetFile.docId },
    situation: described.situation,
    clues: described.clues,
    hints: described.hints, // dicas 1 e 2 (a dica final é o próprio nome do arquivo)
    description: `${described.situation} ${described.clues}`,
    level,
  };
}

// Compatibilidade: descrição textual de um alvo (usada em testes/ferramentas antigas).
export function describeTargetLegacy(t, _areaName = '', rand = Math.random) {
  const sector = SECTORS.find((s) => s.code === t.dept) || SECTORS[0];
  const subject = sector.subjects.find((s) => slugify(s.name) === t.assunto) || sector.subjects[0];
  const type = subject.types.find((x) => slugify(x) === t.tipo) || subject.types[0];
  const r = describeTarget({ sector, subject, type, date: t.date || '2026-01-15', ver: t.ver || 1, ext: t.ext || 'pdf' }, rand);
  return { situation: r.situation, clues: r.clues };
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

// Nomes das pastas do caminho (ex.: ['Empresa', '06. ALMOXARIFADO_E_MATERIAIS', '06.3. Controle...', 'Relatorio...']).
export function pathNames(root, id) {
  const r = locate(root, id);
  return r ? r.folders.map((f) => f.n) : [];
}
