// Simulação no terminal: node scripts/simular.mjs [bots] [semente] [mistura]
// Ex.: npm run simular -- 20 7 turma
import { simulateGame } from '../server/simulate.js';
import { MIXES } from '../server/bots.js';

const [bots = 12, seed = 1, mix = 'equilibrada'] = process.argv.slice(2);
const r = simulateGame({ bots: Number(bots), seed: Number(seed), mix });
console.log(`\nDrive Hunt GED — simulação: ${r.bots} bots · mistura "${MIXES[r.mix].label}" · semente ${r.seed} · ${r.virtualMinutes} min de jogo simulados\n`);
console.table(r.levels.map((l) => ({ Nível: l.level, Título: l.title, Arquivos: l.files, Pastas: l.folders, Prof: l.depth, 'Limite (s)': l.limitSec, Acharam: `${l.found}/${l.of}`, 'Média (s)': l.avgSec, 'Mediana (s)': l.medianSec, 'Mais lento (s)': l.maxSec, 'Erros/jog.': l.avgErrors })));
console.table(r.skills.map((s) => ({ Perfil: s.label, Bots: s.bots, 'Pontos médios': s.avgPoints, 'Taxa de acerto %': s.solveRate, 'Erros médios': s.avgErrors })));
console.log('Top 5:'); console.table(r.standings.slice(0, 5));
