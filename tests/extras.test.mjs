import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../server/engine.js';
import { pathNames } from '../server/tree.js';
import { buildResultsCsv } from '../shared/csv.js';

test('caminho do documento só aparece depois da rodada', () => {
  let t = 1_000_000; const e = new GameEngine({ now: () => t });
  const { room, hostToken } = e.createRoom();
  const p = e.joinRoom(room.code, 'Ana').player;
  e.host(room.code, hostToken, 'start'); t += 15_000; e.tick(); t += 3100; e.tick();
  assert.equal(room.phase, 'playing');
  assert.equal(e.playerView(room, p).challenge.path, null);
  const tree = e._tree(room, 1);
  assert.equal(e.openDoc(room.code, p.id, p.token, tree.targetId).correct, true);
  const v = e.playerView(room, p);
  assert.equal(room.phase, 'roundEnd');
  assert.deepEqual(v.challenge.path, pathNames(tree.root, tree.targetId));
  assert.equal(v.challenge.path[0], 'Empresa');
});

test('remover o único jogador que faltava encerra a rodada (não trava aguardando quem saiu)', () => {
  let t = 1_000_000; const e = new GameEngine({ now: () => t });
  const { room, hostToken } = e.createRoom();
  const a = e.joinRoom(room.code, 'Ana').player; const b = e.joinRoom(room.code, 'Beto').player;
  e.host(room.code, hostToken, 'start'); t += 15_000; e.tick(); t += 3100; e.tick();
  e.openDoc(room.code, a.id, a.token, e._tree(room, 1).targetId);
  assert.equal(room.phase, 'playing');
  assert.ok(e.host(room.code, hostToken, 'kick', b.id).ok);
  assert.equal(room.phase, 'roundEnd'); assert.equal(room.round.endReason, 'todos');
  assert.deepEqual(room.round.participants, [a.id]);
});

test('CSV de resultados: cabeçalho, separador ; , BOM e proteção contra fórmulas', () => {
  const standings = [{ pos: 1, id: 'a', nick: '=SOMA(1;2)', total: 1700, levelsDone: 2, errors: 1, totalMs: 21500 }, { pos: 2, id: 'b', nick: 'Beto "B"', total: 900, levelsDone: 1, errors: 0, totalMs: 9000 }];
  const history = { 1: [{ playerId: 'a', points: 1000, elapsedMs: 8000, errors: 0 }, { playerId: 'b', points: 900, elapsedMs: 9000, errors: 0 }], 2: [{ playerId: 'a', points: 700, elapsedMs: 13500, errors: 1 }] };
  const csv = buildResultsCsv({ standings, history, totalLevels: 2 });
  assert.ok(csv.startsWith('\uFEFFPosição;Apelido;Pontos'));
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[1].includes("'=SOMA"));
  assert.ok(lines[2].includes('"Beto ""B"""'));
  assert.ok(lines[1].includes('1000;700'));
  assert.ok(lines[2].includes('900;;'));
});
