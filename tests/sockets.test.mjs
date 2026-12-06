import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { GameEngine } from '../server/engine.js';
import { registerSockets } from '../server/sockets.js';

// Socket.IO simulado: mesma superfície usada pelo adaptador (on/emit/handshake/data).
class FakeSocket {
  constructor(io, ip = '1.1.1.1') { this.id = `s${Math.random().toString(36).slice(2)}`; this.io = io; this.handshake = { address: ip, headers: {} }; this.data = {}; this.h = {}; this.inbox = []; }
  on(ev, fn) { this.h[ev] = fn; }
  emit(ev, payload) { this.inbox.push([ev, payload]); }
  call(ev, payload) { return new Promise((res) => { this.h[ev](payload, res); }); }
  last(ev) { return [...this.inbox].reverse().find(([e]) => e === ev)?.[1]; }
  drop() { this.h.disconnect?.(); }
}
class FakeIO { constructor() { this.cb = null; } on(_e, cb) { this.cb = cb; } connect(ip) { const s = new FakeSocket(this, ip); this.cb(s); return s; } }
const wait = (ms = 80) => new Promise((r) => setTimeout(r, ms));

function boot() {
  const io = new FakeIO(); const engine = new GameEngine();
  registerSockets(io, engine, { log: { error() {} } });
  return { io, engine };
}

test('fluxo completo via eventos: criar, entrar, iniciar, achar, ranking, pausar, fechar', async () => {
  const { io, engine } = boot();
  const host = io.connect(); const c = await host.call('host:create', {});
  assert.ok(c.ok); const code = c.code;
  const players = [];
  for (const nick of ['Ana', 'Beto', 'Caio']) { const s = io.connect(); const r = await s.call('player:join', { code, nick }); assert.ok(r.ok, r.error); players.push({ s, ...r }); }
  assert.equal((await io.connect().call('player:join', { code, nick: 'ana' })).code, 'duplicate');
  await wait();
  assert.equal(host.last('state').count.online, 3);

  // jogador tentando ações de professor
  for (const a of ['start', 'pause', 'endRound', 'next', 'close']) assert.equal((await players[0].s.call('host:action', { action: a })).code, 'auth');
  assert.equal((await players[0].s.call('host:action', { action: 'start', hostToken: c.hostToken })).code, 'auth'); // token no payload não vale

  assert.ok((await host.call('host:action', { action: 'start' })).ok);
  await wait();
  assert.equal(host.last('state').phase, 'question');
  for (const p of players) assert.equal(p.s.last('tree'), undefined, 'árvore fica bloqueada durante a leitura');
  let virtualNow = engine.getRoom(code).round.questionEndsAt + 100;
  engine.now = () => virtualNow; engine.tick(); await wait(); // encerra leitura e libera a contagem
  assert.equal(engine.getRoom(code).phase, 'countdown');
  for (const p of players) { assert.ok(p.s.last('tree'), 'árvore enviada'); assert.equal(JSON.stringify(p.s.last('tree')).includes('targetId'), false); }
  virtualNow += 3100; engine.tick(); await wait(); // encerra a contagem
  const room = engine.getRoom(code); assert.equal(room.phase, 'playing');
  const tgt = engine._tree(room, 1).targetId;
  const wrongId = (() => { let id; const w = (n) => n.c.forEach((x) => { if (!id && x.id && x.id !== tgt) id = x.id; else if (!x.id) w(x); }); w(engine._tree(room, 1).root); return id; })();
  assert.equal((await players[0].s.call('doc:open', { fileId: wrongId })).correct, false);
  assert.equal((await players[0].s.call('doc:open', { fileId: 'zzz; DROP' })).ok, false);
  const r1 = await players[1].s.call('doc:open', { fileId: tgt }); assert.equal(r1.result.points, 1000);
  await wait(); assert.equal(host.last('state').progress.found, 1);
  assert.equal(players[2].s.last('state').standings.length, 1); // não vê o ranking alheio durante a rodada
  assert.ok((await host.call('host:action', { action: 'pause' })).ok);
  await wait(); assert.equal(players[0].s.last('state').phase, 'paused');
  assert.ok((await host.call('host:action', { action: 'resume' })).ok);
  assert.ok((await host.call('host:action', { action: 'endRound' })).ok);
  await wait(); assert.equal(players[2].s.last('state').phase, 'roundEnd');
  assert.ok(players[2].s.last('state').tip);
  assert.ok((await host.call('host:action', { action: 'close' })).ok);
  await wait(); assert.ok(players[0].s.last('closed') !== undefined || players[0].s.inbox.some(([e]) => e === 'closed'));
});

test('reconexão do jogador e do professor em novos sockets', async () => {
  const { io, engine } = boot();
  const host = io.connect(); const { code, hostToken } = await host.call('host:create', {});
  const p = io.connect(); const j = await p.call('player:join', { code, nick: 'Ana' });
  p.drop(); await wait();
  assert.equal(engine.getRoom(code).players[0].online, false);
  const p2 = io.connect(); const back = await p2.call('player:resume', { code, playerId: j.playerId, token: j.token });
  assert.ok(back.ok); assert.equal(engine.getRoom(code).players[0].online, true);
  assert.equal((await io.connect().call('player:resume', { code, playerId: j.playerId, token: 'falso' })).code, 'auth');
  host.drop(); const h2 = io.connect();
  assert.ok((await h2.call('host:resume', { code, hostToken })).ok);
  assert.equal((await io.connect().call('host:resume', { code, hostToken: 'x' })).code, 'auth');
  assert.ok((await h2.call('host:action', { action: 'lock', arg: true })).ok);
  assert.equal((await io.connect().call('player:join', { code, nick: 'Outro' })).code, 'locked');
});

test('limitação de tentativas: PIN inválido repetido bloqueia o endereço', async () => {
  const { io } = boot(); const s = io.connect('9.9.9.9'); let blocked = false;
  for (let i = 0; i < 20; i += 1) { const r = await io.connect('9.9.9.9').call('player:join', { code: '000000', nick: 'Zé' }); if (r.code === 'rate') blocked = true; }
  assert.ok(blocked); void s;
});

test('limitação de taxa por socket e entradas malformadas', async () => {
  const { io } = boot(); const s = io.connect(); let limited = false;
  for (let i = 0; i < 60; i += 1) { const r = await s.call('doc:open', 12345); if (r.code === 'rate') limited = true; }
  assert.ok(limited);
  const s2 = io.connect(); for (const bad of [null, 'x', 7, [], { code: {}, nick: [] }]) { const r = await s2.call('player:join', bad); assert.equal(r.ok, false); }
});

test('sair da sala via evento: jogador sai, apelido é liberado e a sessão não restaura', async () => {
  const { io, engine } = boot();
  const host = io.connect(); const { code } = await host.call('host:create', {});
  const ana = io.connect(); const j = await ana.call('player:join', { code, nick: 'Ana' }); assert.ok(j.ok);
  const beto = io.connect(); await beto.call('player:join', { code, nick: 'Beto' });
  await wait();
  assert.equal((await ana.call('player:leave')).ok, true);
  assert.equal(engine.getRoom(code).players.filter((p) => !p.removed).length, 1);
  assert.equal((await ana.call('player:resume', { code, playerId: j.playerId, token: j.token })).code, 'auth');
  const again = io.connect(); const r = await again.call('player:join', { code, nick: 'Ana' }); assert.ok(r.ok, r.error);
  await wait(); assert.equal(host.last('state').count.total, 2);
});

test("evento 'closed' carrega o PIN da sala encerrada", async () => {
  const { io } = boot();
  const host = io.connect(); const { code } = await host.call('host:create', {});
  const p = io.connect(); await p.call('player:join', { code, nick: 'Ana' });
  await host.call('host:action', { action: 'close' });
  await wait();
  assert.equal(p.last('closed'), code);
  assert.equal(host.last('closed'), code);
});

test('host:create com PIN fixo pedido usa esse PIN; inválido é recusado', async () => {
  const { io } = boot();
  const bad = io.connect(); assert.equal((await bad.call('host:create', { pin: '12' })).code, 'pin');
  const host = io.connect(); const c = await host.call('host:create', { pin: '123456' });
  assert.ok(c.ok, c.error); assert.equal(c.code, '123456');
  assert.equal(c.view.pinFixed, true);
  const again = io.connect(); assert.equal((await again.call('host:create', { pin: '123456' })).code, 'pin_in_use');
});

test('depuração (spectate): desligada por padrão; ligada, professor vê a tela do jogador', async () => {
  // Desligada: servidor recusa mesmo o professor.
  {
    const { io } = boot();
    const host = io.connect(); const { code } = await host.call('host:create', {});
    const ana = io.connect(); const j = await ana.call('player:join', { code, nick: 'Ana' });
    assert.equal((await host.call('debug:playerView', { playerId: j.playerId })).code, 'debug_disabled');
    assert.equal((await ana.call('player:screen', { path: ['Empresa'], preview: null })).code, 'debug_disabled');
    await wait();
    assert.equal(host.last('state').debugSpectate, false);
    assert.equal(host.last('state').debugPlayers, undefined);
  }
  // Ligada: jogador relata a tela; professor recebe visão + tela; jogador não recebe debug.
  {
    const io = new FakeIO(); const engine = new GameEngine({ debugSpectate: true });
    registerSockets(io, engine, { log: { error() {} } });
    const host = io.connect(); const { code } = await host.call('host:create', {});
    const ana = io.connect(); const j = await ana.call('player:join', { code, nick: 'Ana' });
    const report = await ana.call('player:screen', {
      path: ['Empresa', '01 - Recursos Humanos'],
      preview: { fileId: 'fabc12', name: 'CONTRATO_ADMISSAO_RH_2024_V01.pdf', pathNames: ['Empresa', '01 - Recursos Humanos'], verdict: 'wrong' },
      view: 'grid',
    });
    assert.ok(report.ok, report.error);
    await wait();
    const hv = host.last('state');
    assert.equal(hv.debugSpectate, true);
    assert.equal(hv.debugPlayers.length, 1);
    assert.deepEqual(hv.debugPlayers[0].screen.path, ['Empresa', '01 - Recursos Humanos']);
    assert.equal(hv.debugPlayers[0].screen.preview.name, 'CONTRATO_ADMISSAO_RH_2024_V01.pdf');
    // A tela relatada NÃO vaza para a visão dos jogadores.
    assert.equal(JSON.stringify(ana.last('state')).includes('CONTRATO_ADMISSAO'), false);
    assert.equal(ana.last('state').debugPlayers, undefined);
    // Professor pede a visão completa; jogador tentando o mesmo evento é recusado.
    const spec = await host.call('debug:playerView', { playerId: j.playerId });
    assert.ok(spec.ok, spec.error);
    assert.equal(spec.view.me.nick, 'Ana');
    assert.deepEqual(spec.screen.path, ['Empresa', '01 - Recursos Humanos']);
    assert.equal((await ana.call('debug:playerView', { playerId: j.playerId })).code, 'auth');
    assert.equal((await host.call('debug:playerView', { playerId: 'inexistente' })).code, 'not_found');
  }
});

test('hint:request pelo socket: desconto, isolamento entre jogadores e host recusado', async () => {
  const { io, engine } = boot();
  const host = io.connect(); const { code } = await host.call('host:create', {});
  const ana = io.connect(); const ja = await ana.call('player:join', { code, nick: 'Ana' });
  const beto = io.connect(); const jb = await beto.call('player:join', { code, nick: 'Beto' });
  assert.ok((await host.call('host:action', { action: 'start' })).ok);
  await wait();
  // Host não é jogador: não pede dica.
  assert.equal((await host.call('hint:request', {})).code, 'auth');
  const h1 = await ana.call('hint:request', {});
  assert.ok(h1.ok, h1.error);
  assert.deepEqual([h1.stage, h1.cost, h1.hintPenalty], [1, 50, 50]);
  assert.ok(h1.hint.length > 20);
  await wait();
  // A dica da Ana não aparece para o Beto (nem o desconto dele muda).
  assert.equal(ana.last('state').challenge.hints.length, 1);
  assert.equal(ana.last('state').me.hintPenalty, 50);
  assert.equal(beto.last('state').challenge.hints.length, 0);
  assert.equal(beto.last('state').me.hintPenalty, 0);
  // Host vê o estágio no placar ao vivo.
  const hp = host.last('state').players.find((p) => p.id === ja.playerId);
  assert.deepEqual([hp.hintsStage, hp.hintPenalty], [1, 50]);
  assert.equal(host.last('state').players.find((p) => p.id === jb.playerId).hintPenalty, 0);
  void engine;
});

test('código padrão pelo socket: primeiro player:join vira host, o segundo vira jogador', async () => {
  const { io } = boot();
  const first = io.connect();
  const r1 = await first.call('player:join', { code: '123456', nick: 'Prof' });
  assert.ok(r1.ok, r1.error);
  assert.equal(r1.role, 'host');
  assert.equal(r1.code, '123456');
  assert.equal(r1.view.role, 'host');
  assert.equal(r1.view.standardCode, '123456');
  const second = io.connect();
  const r2 = await second.call('player:join', { code: '123456', nick: 'Ana', avatar: 'icon:gato' });
  assert.ok(r2.ok, r2.error);
  assert.equal(r2.view.role, 'player');
  assert.equal(r2.view.me.nick, 'Ana');
  await wait();
  // Quem virou host pode iniciar a partida normalmente.
  assert.ok((await first.call('host:action', { action: 'start' })).ok);
  await wait();
  assert.equal(first.last('state').phase, 'question');
  assert.equal(first.last('state').settings.classificationMode, 'roundEnd');
  // Código que não é o padrão (e sem sala) continua recusado.
  const third = io.connect();
  assert.equal((await third.call('player:join', { code: '999999', nick: 'Beto' })).code, 'not_found');
});
