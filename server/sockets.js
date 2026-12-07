// Adaptador Socket.IO: autentica cada socket, valida eventos e envia a cada papel apenas a sua visão.
import { Bucket, KeyedLimiter } from './ratelimit.js';

const str = (v, max = 64) => (typeof v === 'string' && v.length <= max ? v : '');

export function registerSockets(io, engine, { store, trustProxy = false, log = console, bots = null, debugSpectate = false } = {}) {
  const sockets = new Map(); // socket.id -> socket (somente os já vinculados a uma sala)
  const byRoom = new Map();  // code -> Set<socket.id>
  const failedJoin = new KeyedLimiter(12, 5 * 60 * 1000);
  const createLimit = new KeyedLimiter(15, 10 * 60 * 1000);
  const pending = new Map(); // code -> timeout (agrupa rajadas de eventos em uma transmissão)
  // Tela atual de cada jogador (depuração): pasta onde está + documento aberto.
  // Fica só em memória neste adaptador (nunca persiste nem vai para outros jogadores).
  const screens = new Map(); // `${code}:${playerId}` -> { path, preview, view, updatedAt }
  const debugOn = () => Boolean(debugSpectate || engine.debugSpectate);
  const decorate = (view) => { if (view && typeof view === 'object') view.debugSpectate = debugOn(); return view; };

  const ipOf = (socket) => {
    const fwd = trustProxy && String(socket.handshake?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
    return fwd || socket.handshake?.address || 'unknown';
  };

  const bind = (socket, data) => {
    unbind(socket);
    socket.data = { ...data, treeLevel: 0 };
    sockets.set(socket.id, socket);
    if (!byRoom.has(data.code)) byRoom.set(data.code, new Set());
    byRoom.get(data.code).add(socket.id);
  };
  const unbind = (socket) => {
    const d = socket.data;
    if (d?.code) byRoom.get(d.code)?.delete(socket.id);
    sockets.delete(socket.id);
    socket.data = {};
  };

  function sendView(socket, room) {
    const d = socket.data;
    if (d.role === 'host') {
      const view = decorate(engine.hostView(room));
      if (room.sandbox && bots) view.sandbox = bots.info(room); // painel dos bots, só para o professor
      if (debugOn()) {
        // Resumo da tela de cada jogador, só para o painel de depuração do professor.
        const botLoc = room.sandbox && bots ? new Map(bots.info(room).bots.map((b) => [b.id, b])) : null;
        view.debugPlayers = view.players.map((p) => ({
          id: p.id, nick: p.nick, online: p.online, bot: p.bot, status: p.status, wrong: p.wrong, total: p.total,
          screen: screens.get(`${room.code}:${p.id}`) || (botLoc?.get(p.id) ? { path: botLoc.get(p.id).location, preview: null, view: 'list', botStatus: botLoc.get(p.id).status } : null),
        }));
      }
      socket.emit('state', view);
    } else {
      const p = room.players.find((x) => x.id === d.playerId);
      if (!p || p.removed) { screens.delete(`${room.code}:${d.playerId}`); socket.emit('kicked'); unbind(socket); return; }
      const view = decorate(engine.playerView(room, p));
      socket.emit('state', view);
      const needTree = ['countdown', 'playing', 'paused'].includes(room.phase) && view.me.eligible && d.treeLevel !== room.level;
      if (needTree) { d.treeLevel = room.level; socket.emit('tree', { level: room.level, root: engine._tree(room, room.level).root }); }
    }
  }

  function broadcast(room) {
    const ids = byRoom.get(room.code); if (!ids) return;
    for (const id of [...ids]) { const s = sockets.get(id); if (s) sendView(s, room); }
    if (room.phase === 'closed') {
      for (const k of [...screens.keys()]) if (k.startsWith(`${room.code}:`)) screens.delete(k);
      for (const id of [...ids]) { const s = sockets.get(id); if (s) { s.emit('closed', room.code); unbind(s); } } byRoom.delete(room.code);
    }
  }

  // Atualiza só as telas de professor(es) — usada pelo relato de tela do jogador (depuração).
  function pushHostViews(room) {
    const ids = byRoom.get(room.code); if (!ids) return;
    for (const id of [...ids]) { const s = sockets.get(id); if (s && s.data?.role === 'host') sendView(s, room); }
  }

  engine.onChange = (room, deletedCode) => {
    if (deletedCode) { byRoom.delete(deletedCode); for (const k of [...screens.keys()]) if (k.startsWith(`${deletedCode}:`)) screens.delete(k); }
    if (room && !pending.has(room.code)) {
      pending.set(room.code, setTimeout(() => { pending.delete(room.code); const r = engine.rooms.get(room.code); if (r) broadcast(r); }, 40));
    }
    store?.schedule(() => engine.serialize());
  };

  const hostOf = (socket) => (socket.data?.role === 'host' ? socket.data : null);
  const playerOf = (socket) => (socket.data?.role === 'player' ? socket.data : null);
  const answer = (ack, payload) => { if (typeof ack === 'function') ack(payload); };

  io.on('connection', (socket) => {
    socket.data = {};
    const bucket = new Bucket(40, 10_000);
    const on = (event, handler) => socket.on(event, (payload, ack) => {
      if (typeof payload === 'function') { ack = payload; payload = {}; }
      if (!bucket.take()) return answer(ack, { ok: false, error: 'Muitas ações em pouco tempo. Aguarde um instante.', code: 'rate' });
      if (payload === null || typeof payload !== 'object') payload = {};
      try { handler(payload, ack); } catch (e) { log.error(`Erro no evento ${event}:`, e); answer(ack, { ok: false, error: 'Erro interno. Tente novamente.' }); }
    });

    on('host:create', (p, ack) => {
      if (!createLimit.take(ipOf(socket))) return answer(ack, { ok: false, error: 'Muitas salas criadas deste endereço. Aguarde alguns minutos.', code: 'rate' });
      // PIN fixo opcional pedido na tela (6 dígitos); vazio = PIN fixo do ambiente ou sorteio.
      const pin = typeof p.pin === 'string' && p.pin.trim() ? p.pin : null;
      const r = engine.createRoom({ pin });
      if (!r.ok) return answer(ack, r);
      bind(socket, { role: 'host', code: r.room.code, token: r.hostToken });
      answer(ack, { ok: true, code: r.room.code, hostToken: r.hostToken, view: decorate(engine.hostView(r.room)) });
    });

    on('host:resume', (p, ack) => {
      const code = str(p.code, 8); const token = str(p.hostToken, 80);
      const r = engine.resumeHost(code, token);
      if (!r.ok) return answer(ack, r);
      bind(socket, { role: 'host', code: r.room.code, token });
      const view = decorate(engine.hostView(r.room));
      if (r.room.sandbox && bots) view.sandbox = bots.info(r.room);
      answer(ack, { ok: true, code: r.room.code, view });
    });

    // ---- Modo teste com bots (sandbox) ----
    on('sandbox:create', (p, ack) => {
      if (!bots) return answer(ack, { ok: false, error: 'O modo teste com bots está desativado.', code: 'disabled' });
      if (!createLimit.take(ipOf(socket))) return answer(ack, { ok: false, error: 'Muitas salas criadas deste endereço. Aguarde alguns minutos.', code: 'rate' });
      const r = engine.createRoom({ sandbox: true });
      if (!r.ok) return answer(ack, r);
      const room = r.room;
      const cfg = bots.config(room);
      const speed = Number(p.speed);
      cfg.speed = Number.isFinite(speed) ? Math.max(0.25, Math.min(16, speed)) : 1;
      cfg.autoAdvance = p.autoAdvance === undefined ? true : Boolean(p.autoAdvance);
      if (typeof p.mix === 'string' && p.mix) cfg.mix = p.mix;
      bots.addBots(room, Math.max(0, Math.floor(Number(p.bots) || 0)), { mix: cfg.mix });
      bind(socket, { role: 'host', code: room.code, token: r.hostToken });
      const view = decorate(engine.hostView(room));
      view.sandbox = bots.info(room);
      answer(ack, { ok: true, code: room.code, hostToken: r.hostToken, view });
    });

    on('sandbox:action', (p, ack) => {
      const h = hostOf(socket);
      const room = h ? engine.getRoom(h.code) : null;
      if (!h || !bots || !room || !room.sandbox) return answer(ack, { ok: false, error: 'Ação restrita ao apresentador da sala de teste.', code: 'auth' });
      const action = str(p.action, 24);
      const arg = (p.arg && typeof p.arg === 'object' && !Array.isArray(p.arg)) ? p.arg : {};
      if (action === 'add') {
        const r = bots.addBots(room, Math.max(0, Math.floor(Number(arg.n) || 1)), { skill: typeof arg.skill === 'string' ? arg.skill : null });
        if (r.error && !r.added.length) return answer(ack, { ok: false, error: r.error });
        return answer(ack, { ok: true, added: r.added.length });
      }
      if (action === 'clear') return answer(ack, { ok: true, removed: bots.clear(room) });
      if (action === 'speed') {
        const v = Number(arg.value);
        if (!Number.isFinite(v)) return answer(ack, { ok: false, error: 'Velocidade inválida.' });
        bots.config(room).speed = Math.max(0.25, Math.min(16, v));
        engine.onChange(room);
        return answer(ack, { ok: true, speed: bots.config(room).speed });
      }
      if (action === 'auto') {
        bots.config(room).autoAdvance = Boolean(arg.value);
        engine.onChange(room);
        return answer(ack, { ok: true, autoAdvance: bots.config(room).autoAdvance });
      }
      return answer(ack, { ok: false, error: 'Ação desconhecida.' });
    });

    on('host:action', (p, ack) => {
      const h = hostOf(socket); // identidade vem do vínculo do socket, nunca do payload
      if (!h) return answer(ack, { ok: false, error: 'Ação restrita ao apresentador.', code: 'auth' });
      const action = str(p.action, 24);
      const r = engine.host(h.code, h.token, action, p.arg);
      answer(ack, r.ok ? { ok: true, finished: r.finished } : r);
    });

    on('player:join', (p, ack) => {
      const ip = ipOf(socket);
      if (failedJoin.blocked(ip)) return answer(ack, { ok: false, error: 'Muitas tentativas inválidas. Aguarde alguns minutos.', code: 'rate' });
      const code = str(p.code, 8);
      // Há algum apresentador conectado nesta sala agora? (só interessa ao código padrão)
      const hostOnline = [...(byRoom.get(code) || [])].some((id) => sockets.get(id)?.data?.role === 'host');
      // Código padrão: a primeira pessoa que entra vira o host; as demais, jogadores.
      const r = engine.standardCode && code === engine.standardCode
        ? engine.joinStandard(code, str(p.nick, 80), typeof p.avatar === 'string' ? p.avatar : undefined, { claimHostIfFree: !hostOnline })
        : engine.joinRoom(code, str(p.nick, 80), typeof p.avatar === 'string' ? p.avatar : undefined);
      if (!r.ok) { if (['not_found', 'nick', 'duplicate', 'avatar'].includes(r.code)) failedJoin.take(ip); return answer(ack, r); }
      if (r.role === 'host') {
        bind(socket, { role: 'host', code: r.room.code, token: r.hostToken });
        answer(ack, { ok: true, code: r.room.code, role: 'host', hostToken: r.hostToken, view: decorate(engine.hostView(r.room)) });
        broadcast(r.room);
        return;
      }
      bind(socket, { role: 'player', code: r.room.code, playerId: r.player.id, token: r.token });
      answer(ack, { ok: true, code: r.room.code, playerId: r.player.id, token: r.token, late: r.late, view: decorate(engine.playerView(r.room, r.player)) });
      broadcast(r.room); // entrega a árvore se a rodada já estiver em andamento
    });

    on('player:resume', (p, ack) => {
      const ip = ipOf(socket);
      if (failedJoin.blocked(ip)) return answer(ack, { ok: false, error: 'Muitas tentativas inválidas. Aguarde alguns minutos.', code: 'rate' });
      const r = engine.resumePlayer(str(p.code, 8), str(p.playerId, 64), str(p.token, 80));
      if (!r.ok) { failedJoin.take(ip); return answer(ack, r); }
      bind(socket, { role: 'player', code: r.room.code, playerId: r.player.id, token: r.player.token });
      answer(ack, { ok: true, code: r.room.code, view: decorate(engine.playerView(r.room, r.player)) });
      broadcast(r.room);
    });

    on('player:leave', (p, ack) => {
      const d = playerOf(socket);
      if (!d) return answer(ack, { ok: false, error: 'Você não está em uma sala.', code: 'auth' });
      const r = engine.leaveRoom(d.code, d.playerId, d.token);
      if (!r.ok) return answer(ack, r);
      screens.delete(`${d.code}:${d.playerId}`);
      unbind(socket);
      answer(ack, { ok: true });
    });

    on('doc:open', (p, ack) => {
      const d = playerOf(socket);
      if (!d) return answer(ack, { ok: false, error: 'Entre em uma sala primeiro.', code: 'auth' });
      const r = engine.openDoc(d.code, d.playerId, d.token, str(p.fileId, 16));
      answer(ack, r);
    });

    on('hint:request', (_p, ack) => {
      const d = playerOf(socket);
      if (!d) return answer(ack, { ok: false, error: 'Entre em uma sala primeiro.', code: 'auth' });
      answer(ack, engine.requestHint(d.code, d.playerId, d.token));
    });

    // ---- Depuração (spectate): só com DEBUG_SPECTATE=1 no servidor ----
    // O jogador relata a própria tela (pasta atual + documento aberto). Nada
    // disso é persistido nem enviado a outros jogadores: só ao professor.
    on('player:screen', (p, ack) => {
      const d = playerOf(socket);
      if (!d) return answer(ack, { ok: false, error: 'Entre em uma sala primeiro.', code: 'auth' });
      if (!debugOn()) return answer(ack, { ok: false, error: 'Depuração desativada.', code: 'debug_disabled' });
      const names = (v, max = 8) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x, 90)).filter(Boolean) : []);
      let preview = null;
      if (p.preview && typeof p.preview === 'object') {
        const fileId = str(p.preview.fileId, 16);
        if (!/^f[0-9a-z]{2,8}$/.test(fileId)) return answer(ack, { ok: false, error: 'Documento inválido.' });
        preview = {
          fileId,
          name: str(p.preview.name, 200),
          pathNames: names(p.preview.pathNames),
          verdict: ['checking', 'wrong', 'correct', 'error'].includes(p.preview.verdict) ? p.preview.verdict : null,
        };
      }
      screens.set(`${d.code}:${d.playerId}`, {
        path: names(p.path),
        preview,
        view: ['list', 'grid'].includes(p.view) ? p.view : 'list',
        updatedAt: Date.now(),
      });
      const room = engine.getRoom(d.code);
      if (room) pushHostViews(room);
      answer(ack, { ok: true });
    });

    // O professor pede a visão completa de um jogador (a mesma `playerView`
    // que ele recebe, mais a árvore quando ele está jogando e a tela relatada).
    on('debug:playerView', (p, ack) => {
      const h = hostOf(socket);
      if (!h) return answer(ack, { ok: false, error: 'Ação restrita ao apresentador.', code: 'auth' });
      if (!debugOn()) return answer(ack, { ok: false, error: 'Visualização de depuração desativada no servidor (DEBUG_SPECTATE=1 para ativar).', code: 'debug_disabled' });
      const room = engine.getRoom(h.code);
      if (!room) return answer(ack, { ok: false, error: 'Sala não encontrada.', code: 'not_found' });
      const target = room.players.find((x) => x.id === str(p.playerId, 64) && !x.removed);
      if (!target) return answer(ack, { ok: false, error: 'Participante não encontrado.', code: 'not_found' });
      const view = decorate(engine.playerView(room, target));
      const screen = screens.get(`${room.code}:${target.id}`)
        || (room.sandbox && bots ? (() => { const b = bots.info(room).bots.find((x) => x.id === target.id); return b ? { path: b.location, preview: null, view: 'list', botStatus: b.status } : null; })() : null);
      const tree = ['countdown', 'playing', 'paused'].includes(room.phase) && view.me.eligible
        ? { level: room.level, root: engine._tree(room, room.level).root } : null;
      answer(ack, { ok: true, view, tree, screen });
    });

    socket.on('disconnect', () => {
      const d = socket.data;
      if (d?.playerId) screens.delete(`${d.code}:${d.playerId}`);
      if (d?.role === 'player') engine.setOnline(d.code, d.playerId, false);
      else if (d?.role === 'host') { const room = engine.getRoom(d.code); if (room) engine.onChange(room); }
      unbind(socket);
    });
  });

  const sweeper = setInterval(() => { failedJoin.sweep(); createLimit.sweep(); }, 60_000); sweeper.unref?.();
  return { broadcast, sockets, byRoom };
}
