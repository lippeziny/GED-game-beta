// Gerador determinístico da árvore documental de cada nível.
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

export const DEPTS = [
  { code: 'RH', folder: 'Recursos Humanos', areas: ['Admissões', 'Contratos', 'Treinamentos'], docs: [['CONTRATO', 'TRABALHO'], ['FICHA', 'CADASTRAL'], ['FOLHA', 'PAGAMENTO'], ['CERTIFICADO', 'TREINAMENTO'], ['ASO', 'ADMISSIONAL']] },
  { code: 'FIN', folder: 'Financeiro', areas: ['Contas a pagar', 'Contas a receber', 'Relatórios'], docs: [['RELATORIO', 'FINANCEIRO'], ['NOTA', 'FISCAL'], ['BALANCETE', 'MENSAL'], ['ORCAMENTO', 'ANUAL'], ['CONCILIACAO', 'BANCARIA']] },
  { code: 'JUR', folder: 'Jurídico', areas: ['Contratos', 'Processos', 'Pareceres'], docs: [['CONTRATO', 'PRESTACAO_SERVICOS'], ['PARECER', 'JURIDICO'], ['PROCURACAO', 'GERAL'], ['NOTIFICACAO', 'EXTRAJUDICIAL'], ['ACORDO', 'CONFIDENCIALIDADE']] },
  { code: 'TI', folder: 'Tecnologia da Informação', areas: ['Infraestrutura', 'Segurança da Informação', 'Sistemas'], docs: [['PROCEDIMENTO', 'BACKUP'], ['POLITICA', 'SENHAS'], ['RELATORIO', 'INCIDENTE'], ['INVENTARIO', 'ATIVOS'], ['PLANO', 'CONTINUIDADE']] },
  { code: 'COM', folder: 'Comercial', areas: ['Clientes', 'Propostas', 'Vendas'], docs: [['PROPOSTA', 'COMERCIAL'], ['CONTRATO', 'VENDA'], ['RELATORIO', 'VENDAS'], ['TABELA', 'PRECOS'], ['ATA', 'NEGOCIACAO']] },
  { code: 'OPS', folder: 'Operações', areas: ['Procedimentos', 'Relatórios operacionais', 'Auditorias'], docs: [['POP', 'EXPEDICAO'], ['RELATORIO', 'PRODUCAO'], ['CHECKLIST', 'AUDITORIA'], ['INSTRUCAO', 'TRABALHO'], ['LAUDO', 'INSPECAO']] },
  { code: 'DIR', folder: 'Diretoria', areas: ['Reuniões', 'Atas', 'Comunicados'], docs: [['ATA', 'REUNIAO'], ['COMUNICADO', 'INTERNO'], ['PAUTA', 'REUNIAO'], ['RESOLUCAO', 'DIRETORIA'], ['PLANO', 'ESTRATEGICO']] },
  { code: 'SUP', folder: 'Suprimentos', areas: ['Compras', 'Fornecedores', 'Estoque'], docs: [['PEDIDO', 'COMPRA'], ['COTACAO', 'FORNECEDOR'], ['INVENTARIO', 'ESTOQUE'], ['CONTRATO', 'FORNECIMENTO'], ['AVALIACAO', 'FORNECEDOR']] },
  { code: 'MKT', folder: 'Marketing', areas: ['Campanhas', 'Identidade visual', 'Redes sociais'], docs: [['BRIEFING', 'CAMPANHA'], ['RELATORIO', 'MIDIA'], ['MANUAL', 'MARCA'], ['CALENDARIO', 'EDITORIAL'], ['PROPOSTA', 'AGENCIA']] },
  { code: 'GOV', folder: 'Governança e Compliance', areas: ['Políticas', 'Auditorias', 'Comitês'], docs: [['POLITICA', 'COMPLIANCE'], ['RELATORIO', 'AUDITORIA'], ['ATA', 'COMITE'], ['CODIGO', 'CONDUTA'], ['MATRIZ', 'RISCOS']] },
];

const EXTS = ['pdf', 'docx', 'xlsx', 'pptx', 'txt', 'csv'];
const KB = { pdf: [180, 980], docx: [90, 620], xlsx: [120, 1450], pptx: [350, 2600], txt: [8, 85], csv: [25, 340] };
// Níveis intermediários inspirados no ciclo de vida documental (arquivo corrente, intermediário e permanente).
const TIERS = [['Fase Corrente', 'Fase Intermediária', 'Fase Permanente'], ['Originais', 'Cópias', 'Anexos'], ['Interno', 'Externo']];
// Áreas comuns a todos os setores (plano de classificação).
const COMMON = [
  { name: 'Correspondências', docs: [['OFICIO', 'EXPEDIDO'], ['CIRCULAR', 'INTERNA'], ['MEMORANDO', 'INTERNO']] },
  { name: 'Relatórios e Atas', docs: [['RELATORIO', 'GERENCIAL'], ['ATA', 'REUNIAO'], ['LISTA', 'PRESENCA']] },
  { name: 'Modelos e Formulários', docs: [['FORMULARIO', 'PADRAO'], ['MODELO', 'DOCUMENTO'], ['CHECKLIST', 'PADRAO']] },
  { name: 'Controle e Registros', docs: [['REGISTRO', 'CONTROLE'], ['PROTOCOLO', 'RECEBIMENTO'], ['TERMO', 'RESPONSABILIDADE']] },
];

// d: setores; a: áreas próprias (até 3); c: áreas comuns (até 4); t: níveis intermediários; b: ramificação;
// y: anos; f: arquivos por pasta final; x: armadilhas
const PARAMS = [
  { d: 2, a: 2, c: 0, t: 0, b: 2, y: 2, f: 4, x: 3 },
  { d: 3, a: 3, c: 0, t: 1, b: 2, y: 2, f: 3, x: 4 },
  { d: 4, a: 3, c: 1, t: 1, b: 2, y: 3, f: 3, x: 6 },
  { d: 5, a: 3, c: 1, t: 1, b: 3, y: 3, f: 3, x: 8 },
  { d: 6, a: 3, c: 2, t: 1, b: 3, y: 3, f: 3, x: 10 },
  { d: 6, a: 3, c: 2, t: 2, b: 2, y: 3, f: 3, x: 12 },
  { d: 7, a: 3, c: 3, t: 2, b: 2, y: 3, f: 3, x: 14 },
  { d: 8, a: 3, c: 3, t: 2, b: 2, y: 3, f: 3, x: 16 },
  { d: 9, a: 3, c: 4, t: 2, b: 2, y: 3, f: 3, x: 18 },
  { d: 10, a: 3, c: 4, t: 2, b: 2, y: 3, f: 3, x: 22 },
];

// Situações-problema vinculadas à ordem dos documentos de cada departamento.
// Os textos são escolhidos com a mesma semente da árvore, portanto todos na sala
// recebem a mesma ocorrência, enquanto uma nova sala recebe outro caso.
const CASE_STORIES = {
  RH: [
    [
      'Uma nova contratação foi aprovada, mas o cadastro do colaborador não pode ser concluído até que as condições do vínculo sejam conferidas.',
      'A equipe de pessoal precisa comprovar formalmente as condições acordadas com um colaborador antes de finalizar uma atualização cadastral.',
      'Durante uma conferência interna, surgiu uma divergência sobre as condições de trabalho registradas para um integrante da equipe.'
    ],
    [
      'O RH encontrou divergências nos dados de um colaborador e precisa consultar o registro cadastral usado como referência oficial.',
      'Uma atualização de cadastro foi solicitada, mas a equipe precisa comparar os dados atuais com o documento já arquivado.',
      'Antes de liberar uma solicitação de benefício, o setor de pessoal precisa confirmar os dados cadastrais do colaborador.'
    ],
    [
      'Um colaborador questionou os valores de pagamento e a equipe precisa conferir o demonstrativo usado no fechamento da folha.',
      'A conferência mensal identificou uma diferença nos lançamentos de remuneração; o RH precisa revisar o registro correspondente.',
      'A contabilidade solicitou ao RH o documento que detalha os valores de pagamento para concluir uma verificação.'
    ],
    [
      'Uma auditoria de capacitação pediu a comprovação de que um colaborador concluiu uma atividade de treinamento.',
      'A equipe está atualizando o histórico de desenvolvimento profissional e precisa validar a conclusão de uma capacitação.',
      'Um processo interno exige comprovação formal da participação de um funcionário em uma atividade de treinamento.'
    ],
    [
      'O processo de admissão está pendente porque a equipe precisa confirmar o registro do exame ocupacional correspondente.',
      'Durante a conferência dos documentos admissionais, foi solicitada a comprovação do exame de saúde ocupacional.',
      'O responsável pela integração de um novo colaborador precisa validar a documentação de saúde exigida na admissão.'
    ]
  ],
  FIN: [
    [
      'A diretoria solicitou uma análise dos resultados financeiros antes de aprovar o fechamento das contas do período.',
      'Uma reunião de planejamento precisa de um panorama das receitas e despesas para avaliar a situação financeira da empresa.',
      'A equipe está preparando uma prestação de contas e precisa recuperar o relatório usado na análise financeira.'
    ],
    [
      'Há um pagamento a fornecedor aguardando conferência, e o financeiro precisa validar o documento fiscal antes de liberar a operação.',
      'Uma divergência no lançamento de uma compra exige a consulta ao comprovante fiscal arquivado pela empresa.',
      'O setor de contas a pagar recebeu uma cobrança e precisa conferir o registro fiscal correspondente antes do vencimento.'
    ],
    [
      'Antes de apresentar o fechamento mensal, a equipe precisa conferir o demonstrativo que consolida os saldos contábeis.',
      'A auditoria solicitou a posição resumida das contas para verificar se os lançamentos do período foram conciliados.',
      'A gerência identificou uma diferença nos saldos e pediu o demonstrativo contábil utilizado no fechamento.'
    ],
    [
      'A diretoria está definindo os recursos do próximo ciclo e precisa consultar a previsão financeira aprovada para o exercício.',
      'Uma área solicitou revisão dos gastos previstos, então o financeiro precisa recuperar o planejamento de receitas e despesas.',
      'O planejamento anual está em revisão e a equipe precisa localizar o documento que registra a previsão orçamentária.'
    ],
    [
      'O extrato bancário não coincide com os lançamentos internos; a equipe precisa conferir o registro usado para comparar os valores.',
      'Durante o fechamento, foram identificadas movimentações sem correspondência e o financeiro precisa revisar a conferência bancária.',
      'A auditoria pediu evidências de que os saldos bancários foram comparados com os registros da empresa.'
    ]
  ],
  JUR: [
    [
      'Um serviço prestado à empresa será renovado, mas o jurídico precisa conferir as condições formalizadas antes de autorizar a continuidade.',
      'A área responsável por uma contratação solicitou ao jurídico a versão correta do instrumento que estabelece as obrigações entre as partes.',
      'Uma revisão contratual foi aberta para verificar prazos, responsabilidades e condições de prestação de serviços.'
    ],
    [
      'A diretoria recebeu uma dúvida sobre a interpretação de uma norma e solicitou o posicionamento técnico do departamento jurídico.',
      'Um processo interno depende de uma análise legal para orientar a decisão da gestão.',
      'Antes de responder a uma solicitação externa, a empresa precisa recuperar a manifestação jurídica emitida sobre o assunto.'
    ],
    [
      'Um representante precisará agir em nome da empresa, e o jurídico deve confirmar os poderes formalmente concedidos.',
      'A preparação de um procedimento externo depende da comprovação de quem está autorizado a representar a organização.',
      'A equipe identificou a necessidade de validar o instrumento que concede poderes de representação.'
    ],
    [
      'Um fornecedor não cumpriu uma obrigação contratual e o jurídico precisa recuperar a comunicação formal enviada para registrar a cobrança.',
      'A empresa precisa comprovar que notificou oficialmente uma parte sobre o descumprimento de uma obrigação.',
      'Um processo de cobrança exige a consulta ao documento usado para comunicar formalmente uma exigência à outra parte.'
    ],
    [
      'Duas partes vão compartilhar informações estratégicas e o jurídico precisa conferir as regras de sigilo acordadas.',
      'Uma parceria está prestes a começar, mas a liberação depende da validação do compromisso de confidencialidade.',
      'A área de negócios pediu o instrumento que define como as informações compartilhadas devem ser protegidas.'
    ]
  ],
  TI: [
    [
      'A equipe de tecnologia precisa comprovar que existe uma rotina definida para recuperar os dados caso ocorra uma falha.',
      'Uma verificação de continuidade identificou a necessidade de consultar as instruções oficiais para cópias de segurança.',
      'Antes de uma manutenção, o responsável precisa seguir o procedimento aprovado para proteger e recuperar os dados.'
    ],
    [
      'Uma revisão de segurança identificou dúvidas sobre os requisitos que os usuários devem seguir ao criar e proteger credenciais.',
      'A empresa está reforçando o controle de acesso e a equipe precisa consultar as regras oficiais para uso de senhas.',
      'Durante uma auditoria, foi solicitada a norma que orienta a criação, o armazenamento e a troca de credenciais.'
    ],
    [
      'Um serviço corporativo apresentou comportamento inesperado e a equipe precisa consultar o registro formal da ocorrência.',
      'A gestão de tecnologia está investigando uma interrupção e precisa recuperar o documento que registra o evento e seus impactos.',
      'Uma análise pós-incidente foi aberta para identificar causa, impacto e providências adotadas em um sistema.'
    ],
    [
      'A equipe está preparando uma manutenção e precisa conferir quais equipamentos e recursos tecnológicos estão registrados.',
      'Uma divergência na identificação de computadores exige a consulta à relação oficial dos bens de tecnologia.',
      'O planejamento de substituição de equipamentos depende da conferência dos ativos atualmente cadastrados.'
    ],
    [
      'A direção solicitou um plano para manter os serviços essenciais disponíveis caso ocorra uma interrupção grave.',
      'Uma avaliação de riscos apontou a necessidade de confirmar como a área de tecnologia deve manter as operações críticas.',
      'A empresa está revisando sua preparação para falhas e precisa consultar as orientações de continuidade dos serviços.'
    ]
  ],
  COM: [
    [
      'Um cliente pediu condições para contratar uma solução, e a equipe comercial precisa recuperar a proposta encaminhada para análise.',
      'A negociação está em fase de aprovação e o responsável precisa conferir os serviços, valores e condições apresentados ao cliente.',
      'A equipe vai retomar uma negociação e precisa consultar o documento que formaliza a oferta comercial enviada.'
    ],
    [
      'Uma venda está aguardando validação porque é necessário confirmar as condições aceitas pelo cliente.',
      'O atendimento solicitou a comprovação das condições acordadas em uma negociação concluída.',
      'Antes de liberar o pedido, a equipe precisa conferir o instrumento que registra a compra e as obrigações da venda.'
    ],
    [
      'A gerência quer entender a evolução dos resultados comerciais e solicitou os dados consolidados das vendas.',
      'Uma reunião de desempenho precisa comparar os resultados obtidos pela equipe ao longo do período.',
      'A direção pediu uma análise das vendas para identificar tendências e orientar as próximas metas.'
    ],
    [
      'Um atendente encontrou valores divergentes durante uma negociação e precisa conferir a referência oficial de preços.',
      'A equipe comercial está atualizando ofertas e precisa validar os valores que devem ser apresentados aos clientes.',
      'Antes de enviar novas propostas, o setor precisa consultar o registro que reúne os preços praticados.'
    ],
    [
      'Uma negociação importante foi concluída e a equipe precisa recuperar o registro das decisões e condições discutidas.',
      'A gestão solicitou a memória formal de uma reunião em que foram definidos os próximos passos de uma negociação.',
      'Há divergência sobre o que foi combinado com um cliente; o comercial precisa consultar o registro da reunião.'
    ]
  ],
  OPS: [
    [
      'Uma encomenda será preparada para envio e a equipe precisa seguir o procedimento padronizado da expedição.',
      'Uma falha no despacho levou a coordenação a conferir o fluxo oficial de separação, conferência e envio de produtos.',
      'Um novo integrante da operação precisa executar uma expedição seguindo as etapas formalmente estabelecidas.'
    ],
    [
      'A coordenação identificou uma queda no volume produzido e precisa comparar os resultados registrados pela operação.',
      'A reunião de produção depende dos dados consolidados sobre o desempenho da unidade no período.',
      'Uma divergência nos indicadores operacionais exige a consulta ao documento que reúne os resultados da produção.'
    ],
    [
      'Uma inspeção interna precisa verificar se os controles obrigatórios foram cumpridos e registrados corretamente.',
      'A equipe de qualidade vai realizar uma verificação e precisa seguir a lista de conferência prevista para a auditoria.',
      'Após uma não conformidade, a coordenação solicitou o instrumento usado para conferir os requisitos da auditoria.'
    ],
    [
      'Uma tarefa será executada por uma equipe recém-designada e precisa seguir instruções operacionais uniformes.',
      'A coordenação identificou diferenças na execução de uma atividade e quer consultar a orientação oficial de trabalho.',
      'Antes de iniciar uma atividade, os operadores precisam confirmar a sequência correta de execução e os cuidados necessários.'
    ],
    [
      'Um equipamento apresentou um resultado fora do esperado e a coordenação precisa consultar a avaliação técnica da inspeção.',
      'A manutenção está aguardando a conclusão da análise técnica que registra as condições encontradas em uma inspeção.',
      'Uma decisão operacional depende da comprovação técnica das condições verificadas durante a inspeção.'
    ]
  ],
  DIR: [
    [
      'A diretoria precisa confirmar quais decisões foram tomadas no último encontro antes de encaminhar as providências às áreas.',
      'Há dúvidas sobre as responsabilidades definidas em uma reunião de gestão e é necessário consultar o registro oficial das decisões.',
      'A secretaria executiva está acompanhando os encaminhamentos e precisa recuperar o registro formal da reunião.'
    ],
    [
      'Uma orientação precisa ser comunicada a todas as áreas e a diretoria quer conferir o texto oficial antes da divulgação.',
      'Os setores receberam informações diferentes sobre uma mudança interna; é necessário validar a comunicação institucional.',
      'A equipe administrativa precisa recuperar a mensagem formal emitida pela direção para orientar os colaboradores.'
    ],
    [
      'A próxima reunião executiva está sendo preparada e os participantes precisam saber quais assuntos serão deliberados.',
      'A secretaria recebeu pedidos de inclusão de temas e precisa conferir a relação oficial de assuntos prevista para o encontro.',
      'Antes de convocar os gestores, a diretoria quer validar os tópicos que deverão orientar a reunião.'
    ],
    [
      'Uma decisão de gestão precisa ser comprovada formalmente para orientar a execução pelas demais áreas.',
      'Um setor solicitou a confirmação de uma determinação aprovada pela direção e precisa consultar o ato correspondente.',
      'A empresa está revisando suas decisões institucionais e precisa recuperar o documento que formaliza uma deliberação da diretoria.'
    ],
    [
      'A empresa está definindo suas prioridades de longo prazo e a diretoria precisa consultar o planejamento aprovado.',
      'Uma nova iniciativa depende da conferência dos objetivos estratégicos e das diretrizes definidas pela alta gestão.',
      'Durante a revisão das metas corporativas, foi solicitado o documento que orienta o rumo da organização.'
    ]
  ],
  SUP: [
    [
      'Uma área solicitou materiais para uma nova atividade e o setor precisa conferir a solicitação formal antes de iniciar a compra.',
      'O almoxarifado recebeu uma demanda de reposição e precisa validar os itens e as quantidades requisitadas.',
      'Uma aquisição está aguardando autorização; a equipe precisa recuperar o registro que detalha o que foi solicitado.'
    ],
    [
      'A equipe precisa comparar condições comerciais antes de escolher um fornecedor para atender a uma demanda.',
      'Uma compra está em fase de análise e a gestão solicitou a consulta aos valores e prazos oferecidos por um fornecedor.',
      'O setor recebeu propostas de fornecimento e precisa recuperar a cotação usada na avaliação da compra.'
    ],
    [
      'A contagem física apontou diferenças em relação ao sistema e o setor precisa conferir a posição registrada dos materiais.',
      'Antes do fechamento do almoxarifado, a equipe precisa validar a relação de itens e quantidades armazenadas.',
      'A gestão solicitou uma conferência dos materiais disponíveis para identificar faltas e excessos no estoque.'
    ],
    [
      'A empresa está renovando o fornecimento de materiais e precisa conferir as obrigações acordadas com o fornecedor.',
      'Uma divergência na entrega exige a consulta às condições formalizadas para o abastecimento da organização.',
      'Antes de autorizar novas entregas, o setor precisa validar o instrumento que estabelece as condições de fornecimento.'
    ],
    [
      'A gestão quer reavaliar um parceiro comercial e precisa consultar o resultado da análise realizada sobre seu desempenho.',
      'Uma nova contratação depende da conferência dos critérios usados para avaliar a qualidade do fornecedor.',
      'O setor está atualizando seu cadastro de parceiros e precisa recuperar o registro de avaliação de um fornecedor.'
    ]
  ],
  MKT: [
    [
      'Uma campanha foi solicitada pela área comercial, mas a criação só pode começar depois que os objetivos e o público estiverem definidos.',
      'A equipe de criação recebeu uma demanda e precisa conferir o documento que reúne o briefing e as orientações da campanha.',
      'Antes de contratar a produção de peças, o marketing precisa alinhar objetivos, público e entregas da ação.'
    ],
    [
      'A direção quer avaliar o alcance das últimas ações e solicitou os indicadores das publicações e anúncios.',
      'Uma campanha terminou e a equipe precisa apresentar os resultados obtidos nos canais de divulgação.',
      'O planejamento do próximo ciclo depende de uma análise do desempenho das ações de mídia realizadas.'
    ],
    [
      'Uma agência parceira vai produzir novas peças e precisa consultar as regras oficiais de aplicação da identidade da empresa.',
      'Foram identificadas aplicações diferentes da marca, então o marketing precisa orientar os fornecedores com a referência oficial.',
      'A equipe está revisando materiais institucionais e precisa recuperar as diretrizes de uso da identidade visual.'
    ],
    [
      'A equipe está organizando as próximas publicações e precisa consultar a programação editorial aprovada.',
      'Uma mudança no calendário de campanhas exige a conferência das datas e dos conteúdos planejados para os canais.',
      'A coordenação quer evitar publicações duplicadas e precisa validar a programação de conteúdo do período.'
    ],
    [
      'A empresa pretende contratar uma agência e precisa conferir a oferta de serviços recebida para avaliar a parceria.',
      'Uma contratação de comunicação está em análise e o marketing precisa recuperar as condições apresentadas pela agência.',
      'A direção solicitou a comparação das entregas e condições comerciais propostas por uma agência de publicidade.'
    ]
  ],
  GOV: [
    [
      'Uma verificação interna identificou dúvidas sobre as regras de integridade que devem orientar as decisões dos colaboradores.',
      'A empresa está reforçando seus controles e precisa consultar as diretrizes oficiais de conformidade.',
      'Antes de aprovar um novo procedimento, a gestão precisa confirmar as regras institucionais de compliance.'
    ],
    [
      'A diretoria recebeu apontamentos de uma avaliação e precisa conferir os resultados registrados pela auditoria.',
      'Um plano de correção depende da consulta às constatações e recomendações emitidas em uma auditoria.',
      'A equipe de governança está acompanhando pendências e precisa recuperar o documento que consolida a auditoria.'
    ],
    [
      'O comitê precisa comprovar as deliberações tomadas antes de encaminhar as ações aos responsáveis.',
      'Há divergência sobre uma decisão do grupo de governança e é necessário consultar o registro formal do encontro.',
      'A secretaria do comitê está acompanhando os encaminhamentos e precisa recuperar a memória oficial da reunião.'
    ],
    [
      'Uma integração de novos colaboradores exige a confirmação das condutas esperadas no ambiente corporativo.',
      'A área de integridade recebeu uma dúvida sobre comportamento profissional e precisa consultar as diretrizes institucionais.',
      'A empresa está atualizando suas orientações de ética e precisa recuperar o documento que reúne os padrões de conduta.'
    ],
    [
      'A gestão está revisando os controles internos e precisa identificar os riscos que podem afetar os objetivos da empresa.',
      'Uma decisão estratégica depende da consulta ao levantamento de riscos e das respectivas medidas de tratamento.',
      'A auditoria solicitou a visão consolidada dos riscos corporativos para avaliar a efetividade dos controles.'
    ]
  ]
};

const PT_WORDS = {
  RELATORIO: 'relatório', CONCILIACAO: 'conciliação', BANCARIA: 'bancária', ORCAMENTO: 'orçamento',
  JURIDICO: 'jurídico', PROCURACAO: 'procuração', NOTIFICACAO: 'notificação', PRESTACAO: 'prestação',
  SERVICOS: 'serviços', POLITICA: 'política', INVENTARIO: 'inventário', EXPEDICAO: 'expedição',
  INSTRUCAO: 'instrução', INSPECAO: 'inspeção', COTACAO: 'cotação', AVALIACAO: 'avaliação',
  MIDIA: 'mídia', CALENDARIO: 'calendário', CODIGO: 'código', PRESENCA: 'presença', OFICIO: 'ofício',
  REUNIAO: 'reunião', REUNIOES: 'reuniões', ESTRATEGICO: 'estratégico', NEGOCIACAO: 'negociação',
  PRECOS: 'preços', PRODUCAO: 'produção', INTERNO: 'interno', INTERNA: 'interna',
  DIRETORIA: 'diretoria', FORNECIMENTO: 'fornecimento', FORNECEDOR: 'fornecedor',
  CAMPANHA: 'campanha', EDITORIAL: 'editorial', AGENCIA: 'agência', RISCOS: 'riscos',
  CONDUTA: 'conduta', CONTINUIDADE: 'continuidade', ADMISSIONAL: 'admissional',
  TREINAMENTO: 'treinamento', CADASTRAL: 'cadastral', PAGAMENTO: 'pagamento',
  FINANCEIRO: 'financeiro', FISCAL: 'fiscal', MENSAL: 'mensal', ANUAL: 'anual',
  TRABALHO: 'trabalho', GERAL: 'geral', EXTRAJUDICIAL: 'extrajudicial', CONFIDENCIALIDADE: 'confidencialidade',
  BACKUP: 'backup', SENHAS: 'senhas', INCIDENTE: 'incidente', ATIVOS: 'ativos',
  COMERCIAL: 'comercial', VENDA: 'venda', VENDAS: 'vendas', AUDITORIA: 'auditoria',
  INSPECAO: 'inspeção', COMPRA: 'compra', ESTOQUE: 'estoque', MARCA: 'marca',
  RECEBIMENTO: 'recebimento', RESPONSABILIDADE: 'responsabilidade'
};

const pad = (n) => String(n).padStart(2, '0');
export function docName(d) {
  return `${d.tipo}_${d.assunto}_${d.dept}_${d.year}_V${pad(d.ver)}${d.status ? `_${d.status}` : ''}.${d.ext}`;
}
const STATUS_LABEL = { '': 'versão final', RASCUNHO: 'rascunho', REVISAO: 'em revisão' };
const PT_PHRASES = {
  PRESTACAO_SERVICOS: 'prestação de serviços', CONCILIACAO_BANCARIA: 'conciliação bancária',
  ORCAMENTO_ANUAL: 'orçamento anual', FOLHA_PAGAMENTO: 'folha de pagamento',
  POLITICA_SENHAS: 'política de senhas', PLANO_CONTINUIDADE: 'plano de continuidade',
  CONTRATO_TRABALHO: 'contrato de trabalho', TABELA_PRECOS: 'tabela de preços',
  ATA_REUNIAO: 'ata de reunião', MATRIZ_RISCOS: 'matriz de riscos',
};
const human = (s) => PT_PHRASES[s] || String(s).split('_').map((word) => PT_WORDS[word] || word.toLowerCase()).join(' ');

export function describeTarget(t, areaName = '', rand = Math.random) {
  const dept = DEPTS.find((x) => x.code === t.dept);
  const docIndex = dept ? dept.docs.findIndex(([tipo, assunto]) => tipo === t.tipo && assunto === t.assunto) : -1;
  const stories = CASE_STORIES[t.dept]?.[docIndex] || [
    'Uma solicitação interna está pendente e a equipe responsável precisa recuperar o registro documental usado como referência para dar continuidade ao processo.'
  ];
  const situation = stories[Math.floor(rand() * stories.length)];
  const areaClue = areaName ? ` A classificação foi registrada na área ${areaName}.` : '';
  const clueStyles = [
    ` Para localizar o registro, observe no nome do arquivo o tipo “${human(t.tipo)}” e o assunto “${human(t.assunto)}”. Ele pertence ao setor ${dept?.folder || t.dept} (${t.dept}), tem referência em ${t.year}, está na versão ${pad(t.ver)} (${STATUS_LABEL[t.status]}) e foi salvo em ${t.ext.toUpperCase()}.`,
    ` A identificação documental combina o tipo “${human(t.tipo)}” com o assunto “${human(t.assunto)}”. O setor responsável é ${dept?.folder || t.dept} (${t.dept}); procure a referência de ${t.year}, versão ${pad(t.ver)}, com situação ${STATUS_LABEL[t.status]} e extensão ${t.ext.toUpperCase()}.`,
    ` A pista de nomenclatura é: tipo “${human(t.tipo)}”, assunto “${human(t.assunto)}” e setor ${dept?.folder || t.dept} (${t.dept}). O documento corresponde ao ano ${t.year}, à versão ${pad(t.ver)} (${STATUS_LABEL[t.status]}) e ao formato ${t.ext.toUpperCase()}.`
  ];
  const clues = clueStyles[Math.floor(rand() * clueStyles.length)];
  return { situation, clues: `${clues}${areaClue}` };
}

export function levelParams(level) { return PARAMS[level - 1]; }

function targetDeck(seed) {
  const deck = DEPTS.flatMap((dept) => dept.docs.map((doc, docIndex) => ({ dept: dept.code, doc: docIndex })));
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
  // O alvo também é sorteado por sala e nível; não há mais uma sequência fixa
  // de dez documentos que se repete em todas as partidas.
  const targetChoice = targetDeck(seed)[level - 1];
  const targetDept = DEPTS.find((x) => x.code === targetChoice.dept);
  const targetDocIndex = targetChoice.doc;
  const targetYear = 2026 - Math.floor(rand() * P.y);
  const T = {
    dept: targetDept.code,
    doc: targetDocIndex,
    year: targetYear,
    ver: 1 + Math.floor(rand() * 5),
    status: pick(['', '', '', 'RASCUNHO', 'REVISAO']),
    ext: pick(EXTS),
  };
  let nextId = 1;
  const newId = () => `f${(nextId++).toString(36)}${Math.floor(rand() * 1296).toString(36)}`;

  const deptList = [targetDept, ...DEPTS.filter((x) => x !== targetDept)].slice(0, P.d);
  const years = Array.from({ length: P.y }, (_, i) => 2026 - i);
  if (!years.includes(T.year)) years[years.length - 1] = T.year;
  years.sort((a, b) => b - a);

  const root = { n: 'Empresa', c: [] };
  const leaves = []; // { dept, areaIdx, year, folder, tiers }
  const tgtTypes = targetDept.docs[T.doc];
  const target = { tipo: tgtTypes[0], assunto: tgtTypes[1], dept: T.dept, year: T.year, ver: T.ver, status: T.status, ext: T.ext };
  const targetName = docName(target);
  const targetTiers = TIERS.slice(0, P.t).map((tier) => Math.floor(rand() * Math.min(P.b, tier.length)));
  const targetAreaIdx = Math.floor(rand() * P.a);
  const pad2 = (n) => String(n).padStart(2, '0');

  deptList.forEach((dept) => {
    const di = DEPTS.indexOf(dept);
    const dNode = { n: `${pad2(di + 1)} - ${dept.folder}`, c: [] };
    root.c.push(dNode);
    const areaList = [...dept.areas.slice(0, P.a).map((name) => ({ name, docs: dept.docs })), ...COMMON.slice(0, P.c)];
    areaList.forEach((area, areaIdx) => {
      const aNode = { n: `${pad2(di + 1)}.${areaIdx + 1} - ${area.name}`, c: [] };
      dNode.c.push(aNode);
      let level0 = [{ node: aNode, tiers: [] }];
      for (let ti = 0; ti < P.t; ti += 1) {
        const next = [];
        level0.forEach(({ node, tiers }) => {
          TIERS[ti].slice(0, P.b).forEach((label, idx) => {
            const child = { n: label, c: [] };
            node.c.push(child);
            next.push({ node: child, tiers: [...tiers, idx] });
          });
        });
        level0 = next;
      }
      level0.forEach(({ node, tiers }) => {
        years.forEach((year) => {
          const yNode = { n: String(year), c: [] };
          node.c.push(yNode);
          leaves.push({ dept, areaIdx, year, folder: yNode, tiers, docs: area.docs, cl: `${pad2(di + 1)}.${areaIdx + 1}` });
        });
      });
    });
  });

  const used = new Map(); // folder -> Set de nomes
  const addFile = (folder, d, forcedName, cl = '') => {
    const name = forcedName || docName(d);
    const set = used.get(folder) || new Set();
    if (set.has(name)) return false;
    set.add(name); used.set(folder, set);
    const [lo, hi] = KB[d.ext];
    const kb = lo + Math.floor(rand() * (hi - lo + 1));
    const created = `${d.year}-${pad(1 + Math.floor(rand() * 12))}-${pad(1 + Math.floor(rand() * 28))}`;
    folder.c.push({
      id: newId(), n: name, e: d.ext, s: kb * 1024, tp: d.tipo, as: d.assunto, d: d.dept,
      v: pad(d.ver), st: d.status, cl, cr: created, mt: `${pad(8 + Math.floor(rand() * 10))}:${pad(Math.floor(rand() * 60))}`, md: `${d.year + (d.ver > 2 ? 1 : 0) > 2026 ? 2026 : d.year + (d.ver > 2 ? 1 : 0)}-${pad(1 + Math.floor(rand() * 12))}-${pad(1 + Math.floor(rand() * 28))}`,
    });
    return true;
  };

  // Localização válida única do alvo
  const targetLeaf = leaves.find((l) => l.dept.code === T.dept && l.areaIdx === targetAreaIdx && l.year === T.year && l.tiers.every((v, i) => v === targetTiers[i]));
  let targetId = null;
  addFile(targetLeaf.folder, target, undefined, targetLeaf.cl);
  targetId = targetLeaf.folder.c[targetLeaf.folder.c.length - 1].id;

  // Enchimento regular: documentos plausíveis em todas as pastas finais
  leaves.forEach((leaf) => {
    let guard = 0; let added = 0;
    while (added < P.f && guard < 30) {
      guard += 1;
      const [tipo, assunto] = pick(leaf.docs);
      const d = { tipo, assunto, dept: leaf.dept.code, year: leaf.year, ver: 1 + Math.floor(rand() * 4), status: pick(['', '', 'RASCUNHO', 'REVISAO']), ext: pick(EXTS) };
      if (docName(d) === targetName) continue;
      if (addFile(leaf.folder, d, undefined, leaf.cl)) added += 1;
    }
  });

  // Armadilhas: variações de um único atributo do alvo
  const sameLeaf = (l) => l.dept.code === T.dept && l.areaIdx === targetAreaIdx;
  const siblingSubject = targetDept.docs[(T.doc + 1) % targetDept.docs.length];
  const otherDept = deptList.find((x) => x.code !== T.dept);
  const otherYears = years.filter((y) => y !== T.year);
  const otherExt = EXTS.filter((e) => e !== T.ext);
  const variants = [
    () => ({ d: { ...target, ver: target.ver === 1 ? 2 : target.ver - 1 }, at: targetLeaf }),
    () => ({ d: { ...target, status: 'RASCUNHO' }, at: targetLeaf }),
    () => ({ d: { ...target, ext: pick(otherExt) }, at: targetLeaf }),
    () => ({ d: { ...target, ver: target.ver + 1 }, at: targetLeaf }),
    () => {
      const y = pick(otherYears.length ? otherYears : [T.year - 1]);
      return { d: { ...target, year: y }, at: leaves.find((l) => sameLeaf(l) && l.year === y && l.tiers.every((v, i) => v === targetTiers[i])) };
    },
    () => ({ d: { ...target, tipo: siblingSubject[0], assunto: siblingSubject[1] }, at: targetLeaf }),
    () => (otherDept ? { d: { ...target, dept: otherDept.code }, at: leaves.find((l) => l.dept.code === otherDept.code && l.year === T.year) } : null),
    () => ({ d: { ...target }, name: `${targetName.replace(/_/g, '-')}`, at: targetLeaf }), // nomenclatura fora do padrão
    () => ({ d: { ...target }, name: targetName.replace(/_V0?(\d)/, '_v$1'), at: targetLeaf }),
    () => ({ d: { ...target }, name: targetName.replace(/\.(\w+)$/, ' (cópia).$1'), at: targetLeaf }),
    () => ({ d: { ...target, ver: target.ver + 2, status: 'REVISAO' }, at: leaves.find((l) => sameLeaf(l) && l.year === T.year && l.tiers.some((v, i) => v !== targetTiers[i])) || targetLeaf }),
    () => ({ d: { ...target, ext: pick(otherExt), ver: Math.max(1, target.ver - 1) }, at: leaves.find((l) => sameLeaf(l) && l.year === T.year) || targetLeaf }),
  ];
  const sameAreaLeaves = leaves.filter((l) => sameLeaf(l) && l.year === T.year);
  for (let i = 0; i < P.x; i += 1) {
    const v = variants[i % variants.length]();
    if (!v || !v.at) continue;
    const at = i >= variants.length ? pick(sameAreaLeaves) : v.at;
    const name = v.name || docName(v.d);
    if (name === targetName) continue;
    addFile(at.folder, v.d, name, at.cl);
  }

  root.c.sort((a, b) => a.n.localeCompare(b.n));
  const situation = describeTarget(target, targetDept.areas[targetAreaIdx], rand);
  const tierClue = P.t >= 1 ? ` A pasta de temporalidade é ${TIERS[0][targetTiers[0]]}.` : '';
  return {
    root, targetId, targetName, target,
    situation: situation.situation,
    clues: `${situation.clues}${tierClue}`,
    description: `${situation.situation}${situation.clues}${tierClue}`,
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

// Nomes das pastas do caminho (ex.: ['Empresa', '05 - Comercial', '05.2 - Propostas', '2025']).
export function pathNames(root, id) {
  const r = locate(root, id);
  return r ? r.folders.map((f) => f.n) : [];
}
