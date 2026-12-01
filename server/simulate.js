// Simulação completa (10 níveis) com bots e relógio virtual: roda em segundos e mostra como o jogo se comporta.
import { GameEngine } from './engine.js';
import { BotRunner, MIXES, SKILLS, seededRand, MAX_BOTS } from './bots.js';
import { countNodes } from './tree.js';
import { TOTAL_LEVELS, ROUND_SECONDS, LEVEL_META } from '../shared/constants.js';

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const round1 = (n) => Math.round(n * 10) / 10;

export function simulateGame({ bots = 12, seed = 1, mix = 'equilibrada', speed = 1 } = {}) {
  const n = Math.max(1, Math.min(MAX_BOTS, Math.floor(Number(bots) || 12)));
  const sd = Number.isFinite(Number(seed)) ? Math.floor(Number(seed)) : 1;
  const mixKey = MIXES[mix] ? mix : 'equilibrada';
  let clock = 1_000_000;
  const engine = new GameEngine({ now: () => clock });
  const runner = new BotRunner(engine, { rand: seededRand(sd * 31 + 7), now: () => clock });
  const created = engine.createRoom({ sandbox: true, seed: Math.abs(sd) % (2 ** 30) || 1 });
  const room = created.room;
  runner.config(room).speed = Math.max(0.25, Math.min(16, Number(speed) || 1));
  runner.config(room).mix = mixKey;
  runner.addBots(room, n, { mix: mixKey });
  engine.host(room.code, room.hostToken, 'start');

  const STEP = 200; let guard = 0;
  const trees = [];
  while (room.phase !== 'finished' && guard < 400000) {
    guard += 1;
    clock += STEP;
    engine.tick();
    runner.tick();
    if (room.phase === 'roundEnd') engine.host(room.code, room.hostToken, 'next');
    if (room.round && !trees[room.level]) { const tr = engine._tree(room, room.level); trees[room.level] = { ...countNodes(tr.root), target: tr.targetName }; }
  }

  const skillOf = new Map(room.players.map((p) => [p.id, p.skill]));
  const levels = [];
  for (let lv = 1; lv <= TOTAL_LEVELS; lv += 1) {
    const res = room.history[lv] || [];
    const secs = res.map((x) => x.elapsedMs / 1000);
    const tr = trees[lv] || { files: 0, folders: 0, depth: 0, target: '' };
    levels.push({
      level: lv, title: LEVEL_META[lv - 1].title, difficulty: LEVEL_META[lv - 1].difficulty,
      files: tr.files, folders: tr.folders, depth: tr.depth, target: tr.target,
      limitSec: ROUND_SECONDS[lv - 1], found: res.length, of: n,
      avgSec: round1(avg(secs)), medianSec: round1(median(secs)), minSec: round1(secs.length ? Math.min(...secs) : 0), maxSec: round1(secs.length ? Math.max(...secs) : 0),
      avgErrors: round1(avg(res.map((x) => x.errors))),
    });
  }
  const bySkill = {};
  for (const p of room.players) {
    const k = p.skill || 'average';
    const b = bySkill[k] ||= { skill: k, label: SKILLS[k]?.label || k, bots: 0, points: [], solved: 0, errors: [] };
    b.bots += 1; b.points.push(p.total); b.solved += p.results.length; b.errors.push(Object.values(p.wrong).reduce((a, x) => a + x, 0));
  }
  const skills = Object.values(bySkill).map((b) => ({ skill: b.skill, label: b.label, bots: b.bots, avgPoints: Math.round(avg(b.points)), solveRate: Math.round((b.solved / (b.bots * TOTAL_LEVELS)) * 100), avgErrors: round1(avg(b.errors)) }));
  const standings = engine.standings(room).slice(0, 10).map((s) => ({ pos: s.pos, nick: s.nick, skill: SKILLS[skillOf.get(s.id)]?.label || '', total: s.total, errors: s.errors, levelsDone: s.levelsDone, totalSec: round1(s.totalMs / 1000) }));
  return { ok: room.phase === 'finished', seed: sd, bots: n, mix: mixKey, speed: runner.config(room).speed, virtualMinutes: round1((clock - 1_000_000) / 60000), levels, skills, standings };
}
