// Exportação dos resultados da partida em CSV (abre direto no Excel em português: separador ";" e BOM UTF-8).
const esc = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // evita que apelidos virem fórmulas no Excel
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const secs = (ms) => (Math.max(0, ms || 0) / 1000).toFixed(2).replace('.', ',');

// standings: classificação final; history: { [nível]: resultados da rodada }.
export function buildResultsCsv({ standings = [], history = {}, totalLevels = 10 } = {}) {
  const levels = Array.from({ length: totalLevels }, (_, i) => i + 1);
  const head = ['Posição', 'Apelido', 'Pontos', 'Níveis concluídos', 'Erros', 'Tempo total (s)', ...levels.map((l) => `N${l} pontos`), ...levels.map((l) => `N${l} tempo (s)`), ...levels.map((l) => `N${l} erros`)];
  const rows = standings.map((s) => {
    const by = (l) => (history[l] || []).find((x) => x.playerId === s.id);
    return [s.pos, s.nick, s.total, s.levelsDone, s.errors, secs(s.totalMs),
      ...levels.map((l) => by(l)?.points ?? ''), ...levels.map((l) => (by(l) ? secs(by(l).elapsedMs) : '')), ...levels.map((l) => by(l)?.errors ?? '')];
  });
  return `\uFEFF${[head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n')}\r\n`;
}
