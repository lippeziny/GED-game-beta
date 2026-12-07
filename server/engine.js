// Motor de partidas do Drive Hunt GED. Independente de rede: todo o estado oficial
// (fases, cronômetro, pontuação, ranking) vive aqui e é controlado pelo servidor.
import crypto from 'node:crypto';
import {
  TOTAL_LEVELS, COUNTDOWN_MS, MAX_PLAYERS, NICK_MIN, NICK_MAX, DEFAULT_POINTS,
  ROUND_SECONDS, TIPS, LEVEL_META, ERROR_PENALTY, HINT_COSTS, hintPenaltyForStage, scoreFor,
  GENERIC_ICON_IDS, parseGenericIcon,
} from '../shared/constants.js';
import { buildLevel, pathNames } from './tree.js';

const PIN_LEN = 6;
const FILE_ID = /^f[0-9a-z]{2,8}$/;
const DEFAULT_SETTINGS = Object.freeze({ totalRounds: TOTAL_LEVELS, questionSeconds: 15, searchSeconds: null, classificationMode: 'roundEnd' });
const SETTINGS_LIMITS = Object.freeze({
  totalRounds: [1, TOTAL_LEVELS],
  questionSeconds: [5, 60],
  searchSeconds: [15, 600],
});

export function normalizeNick(raw) {
  const nick = String(raw ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (nick.length < NICK_MIN) return { error: `O apelido precisa ter pelo menos ${NICK_MIN} caracteres.` };
  if (nick.length > NICK_MAX) return { error: `O apelido pode ter no máximo ${NICK_MAX} caracteres.` };
  if (!/^[\p{L}\p{N} _.\-]+$/u.test(nick)) return { error: 'Use apenas letras, números, espaço, ponto, hífen ou sublinhado.' };
  const key = nick.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return { nick, key };
}

// Foto do jogador: data URL já recortada e reduzida pelo cliente (JPEG/PNG/WebP, até ~45 KB).
export function validateAvatar(v) {
  if (v === undefined || v === null || v === '') return { avatar: null };
  const m = typeof v === 'string' && v.length <= 62000 ? /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(v) : null;
  if (!m) return { error: 'Foto inválida. Escolha outra imagem.' };
  const b = Buffer.from(m[2], 'base64');
  const okMagic = (m[1] === 'image/jpeg' && b[0] === 0xff && b[1] === 0xd8)
    || (m[1] === 'image/png' && b.slice(0, 4).toString('hex') === '89504e47')
    || (m[1] === 'image/webp' && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP');
  return okMagic ? { avatar: v, mime: m[1], bytes: b } : { error: 'Foto inválida. Escolha outra imagem.' };
}

const secret = () => crypto.randomBytes(18).toString('hex');

// PIN fixo de sala: exatamente 6 dígitos (ignora espaços/outros caracteres).
export function normalizeFixedPin(v) {
  const s = String(v ?? '').replace(/\D/g, '');
  return s.length === PIN_LEN ? s : null;
}
export function normalizePublicUrl(v) {
  const s = String(v ?? '').trim().replace(/\/+$/, '');
  if (!s) return '';
  try {
    const u = new URL(s);
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    return u.origin + u.pathname.replace(/\/+$/, '');
  } catch { return ''; }
}
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a ?? '')); const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const fail = (error, code = 'invalid') => ({ ok: false, error, code });

export class GameEngine {
  constructor({ now = () => Date.now(), points = DEFAULT_POINTS, errorPenalty = ERROR_PENALTY, roundSeconds = ROUND_SECONDS, maxRooms = 300, onChange = () => {}, fixedPin = null, publicUrl = '', debugSpectate = false, hintCosts = HINT_COSTS, standardCode = null } = {}) {
    this.now = now;
    this.points = points;
    this.errorPenalty = errorPenalty;
    this.hintCosts = Array.isArray(hintCosts) && hintCosts.length === 3 && hintCosts.every((n) => Number.isFinite(n) && n >= 0) ? hintCosts.map(Number) : [...HINT_COSTS];
    this.roundSeconds = roundSeconds;
    this.maxRooms = maxRooms;
    this.onChange = onChange;
    // Configuração de sala (ambiente): PIN fixo + URL pública p/ QR Code estável.
    // debugSpectate é só depuração: desligado por padrão (ver DEBUG_SPECTATE no servidor).
    this.fixedPin = normalizeFixedPin(fixedPin);
    // Código padrão da sala (apresentação): quem entra primeiro com ele vira
    // o host; os demais entram como jogadores — o QR/PIN é sempre o mesmo.
    // Vale o PIN_FIXO do ambiente; sem ele, o padrão é 123456 (STANDARD_ROOM_CODE
    // troca ou "off" desliga). Ver joinStandard().
    this.standardCode = standardCode === false ? null
      : (this.fixedPin || normalizeFixedPin(standardCode) || '123456');
    this.publicUrl = normalizePublicUrl(publicUrl);
    this.debugSpectate = Boolean(debugSpectate);
    this.rooms = new Map();
    this.trees = new Map(); // `${code}:${level}` -> árvore (derivada da semente; não persistida)
  }

  // ---------- Sessões ----------
  // `pin` (pedido pelo professor na tela) só vale se o servidor não tiver um
  // PIN_FIXO de ambiente — nesse caso o PIN do ambiente manda. Sem nenhum dos
  // dois, sorteia um PIN aleatório como sempre.
  // Salas de teste (sandbox) nunca usam PIN fixo. Se a sala com esse PIN já
  // foi encerrada, ela é substituída para o mesmo PIN poder ser reusado
  // numa nova partida (é isso que mantém PIN + QR Code estáveis na sala de aula).
  createRoom({ sandbox = false, seed = null, pin = null } = {}) {
    let desired = null;
    if (!sandbox && this.fixedPin) {
      desired = this.fixedPin; // PIN fixo do ambiente manda (QR impresso da turma)
    } else if (!sandbox && pin !== null && pin !== undefined && String(pin).trim() !== '') {
      desired = normalizeFixedPin(pin);
      if (!desired) return fail('O PIN fixo precisa ter exatamente 6 dígitos.', 'pin');
    }
    if (desired) {
      const existing = this.rooms.get(desired);
      if (existing && existing.phase !== 'closed') {
        return fail(`Já existe uma sala ativa com o PIN ${desired}. Encerre-a antes de criar outra com o mesmo PIN.`, 'pin_in_use');
      }
      if (existing) { // encerrada: libera o código (e as árvores derivadas dele)
        this.rooms.delete(desired);
        for (const k of [...this.trees.keys()]) if (k.startsWith(`${desired}:`)) this.trees.delete(k);
      }
    }
    if (this.rooms.size >= this.maxRooms) return fail('Limite de salas do servidor atingido. Tente novamente em alguns minutos.', 'capacity');
    let code;
    do { code = desired || String(crypto.randomInt(0, 10 ** PIN_LEN)).padStart(PIN_LEN, '0'); } while (this.rooms.has(code));
    const t = this.now();
    const room = {
      code, hostToken: secret(), seed: Number.isInteger(seed) && seed >= 1 ? seed : crypto.randomInt(1, 2 ** 30),
      sandbox: Boolean(sandbox), phase: 'lobby', level: 0, pinFixed: Boolean(desired),
      settings: { ...DEFAULT_SETTINGS }, roundStartPlaces: {},
      locked: false, lateJoin: true, showRanking: false, createdAt: t, lastActivity: t, closedAt: null,
      players: [], round: null, history: {}, seq: 0,
    };
    this.rooms.set(code, room);
    return { ok: true, room, hostToken: room.hostToken };
  }

  getRoom(code) { return this.rooms.get(String(code ?? '').replace(/\D/g, '').slice(0, PIN_LEN)) || null; }

  // Entrada pelo código padrão (apresentação): se a sala padrão ainda não
  // existe, quem está entrando vira o host/apresentador dela; se já existe,
  // entra como jogador normal. O QR/PIN padrão funciona sempre — inclusive
  // depois que a sala anterior é encerrada (a próxima pessoa volta a ser host).
  // `claimHostIfFree`: com a sala no lobby e nenhum apresentador conectado
  // (ex.: sala antiga que ficou salva no disco), a próxima pessoa a entrar
  // reassume como host em vez de ficar como jogador.
  joinStandard(code, rawNick, rawAvatar, { claimHostIfFree = false } = {}) {
    const normalized = normalizeFixedPin(code);
    if (!normalized || normalized !== this.standardCode) return fail('Sala não encontrada. Confira o PIN.', 'not_found');
    const existing = this.getRoom(normalized);
    if (existing && existing.phase !== 'closed') {
      if (claimHostIfFree && existing.phase === 'lobby') {
        existing.hostToken = secret(); // nova sessão do apresentador
        this._touch(existing);
        return { ok: true, role: 'host', room: existing, hostToken: existing.hostToken };
      }
      const joined = this.joinRoom(normalized, rawNick, rawAvatar);
      return joined.ok ? { ...joined, role: 'player' } : joined;
    }
    const created = this.createRoom({ pin: normalized });
    if (!created.ok) return created;
    return { ok: true, role: 'host', room: created.room, hostToken: created.hostToken };
  }

  _touch(room) { room.lastActivity = this.now(); room.seq += 1; this.onChange(room); }

  _tree(room, level) {
    const key = `${room.code}:${level}`;
    if (!this.trees.has(key)) this.trees.set(key, buildLevel(level, room.seed));
    return this.trees.get(key);
  }

  _hostOk(room, token) { return room && safeEqual(room.hostToken, token); }
  _player(room, id) { return room.players.find((p) => p.id === id && !p.removed) || null; }
  _active(room) { return room.players.filter((p) => !p.removed); }

  joinRoom(code, rawNick, rawAvatar, { bot = false, skill = null } = {}) {
    const room = this.getRoom(code);
    if (!room || room.phase === 'closed') return fail('Sala não encontrada. Confira o PIN.', 'not_found');
    const n = normalizeNick(rawNick);
    if (n.error) return fail(n.error, 'nick');
    // Ícone obrigatório: foto (data URL) ou personagem genérico ("icon:<id>").
    // Quem entra sem escolher recebe um personagem genérico automaticamente.
    const iconId = parseGenericIcon(rawAvatar);
    if (typeof rawAvatar === 'string' && rawAvatar.startsWith('icon:') && !iconId) return fail('Ícone inválido. Escolha um personagem da lista.', 'avatar');
    const av = iconId ? { avatar: null } : validateAvatar(rawAvatar);
    if (av.error) return fail(av.error, 'avatar');
    const assignedIcon = iconId || (!av.avatar ? GENERIC_ICON_IDS[room.players.length % GENERIC_ICON_IDS.length] : null);
    if (room.phase === 'finished') return fail('Esta partida já terminou.', 'finished');
    if (room.locked) return fail('O professor bloqueou novas entradas nesta sala.', 'locked');
    if (room.phase !== 'lobby' && !room.lateJoin) return fail('A partida já começou e a entrada tardia está desativada.', 'started');
    if (this._active(room).length >= MAX_PLAYERS) return fail(`A sala atingiu o limite de ${MAX_PLAYERS} participantes.`, 'full');
    if (this._active(room).some((p) => p.key === n.key)) return fail('Este apelido já está em uso nesta sala. Escolha outro.', 'duplicate');
    const player = {
      id: crypto.randomUUID(), token: secret(), nick: n.nick, key: n.key, online: true,
      isBot: Boolean(bot), skill: typeof skill === 'string' && skill ? skill : null,
      joinedAt: this.now(), order: room.players.length, eligibleFrom: room.phase === 'lobby' ? 1 : room.level + 1,
      total: 0, totalMs: 0, results: [], wrong: {}, wrongIds: {}, hints: {}, removed: false,
      avatar: av.avatar, icon: assignedIcon,
      av: av.avatar ? crypto.createHash('sha1').update(av.avatar).digest('hex').slice(0, 8) : `icon:${assignedIcon}`,
    };
    room.players.push(player);
    this._touch(room);
    return { ok: true, room, player, token: player.token, late: room.phase !== 'lobby' };
  }

  resumePlayer(code, playerId, token) {
    const room = this.getRoom(code);
    if (!room || room.phase === 'closed') return fail('Sala não encontrada.', 'not_found');
    const p = this._player(room, playerId);
    if (!p || !safeEqual(p.token, token)) return fail('Não foi possível restaurar sua sessão.', 'auth');
    p.online = true;
    this._touch(room);
    return { ok: true, room, player: p };
  }

  resumeHost(code, token) {
    const room = this.getRoom(code);
    if (!room || room.phase === 'closed') return fail('Sala não encontrada.', 'not_found');
    if (!this._hostOk(room, token)) return fail('Credencial de apresentador inválida.', 'auth');
    this._touch(room);
    return { ok: true, room };
  }

  setOnline(code, playerId, online) {
    const room = this.getRoom(code);
    const p = room && this._player(room, playerId);
    if (!p || p.online === online) return;
    p.online = online;
    this._touch(room);
  }

  // ---------- Cronômetro ----------
  elapsed(room, t = this.now()) {
    const r = room.round;
    if (!r || !r.startAt) return 0;
    if (r.endedAt) return r.finalElapsed;
    const ref = r.pausedAt ?? t;
    return Math.max(0, ref - r.startAt - r.pausedTotal);
  }

  timer(room, t = this.now()) {
    const r = room.round;
    const base = { serverNow: t, running: false, elapsedMs: 0, remainingMs: 0, limitMs: 0, countdownMs: 0, questionRemainingMs: 0 };
    if (!r) return base;
    if (room.phase === 'question') return {
      ...base, limitMs: r.limitMs,
      remainingMs: r.limitMs,
      questionRemainingMs: Math.max(0, r.questionEndsAt - t),
    };
    if (room.phase === 'countdown') return { ...base, limitMs: r.limitMs, remainingMs: r.limitMs, countdownMs: Math.max(0, r.countdownEndsAt - t) };
    const el = this.elapsed(room, t);
    return { ...base, running: room.phase === 'playing', elapsedMs: el, limitMs: r.limitMs, remainingMs: Math.max(0, r.limitMs - el) };
  }

  tick() {
    const t = this.now();
    for (const room of [...this.rooms.values()]) {
      const r = room.round;
      if (room.phase === 'question' && t >= r.questionEndsAt) {
        room.phase = 'countdown'; r.countdownEndsAt = t + COUNTDOWN_MS; this._touch(room);
      } else if (room.phase === 'countdown' && t >= r.countdownEndsAt) {
        room.phase = 'playing'; r.startAt = r.countdownEndsAt; this._touch(room);
      } else if (room.phase === 'playing' && this.elapsed(room, t) >= r.limitMs) {
        this._finishRound(room, 'tempo');
      }
      const idle = t - room.lastActivity;
      const anyOnline = room.players.some((p) => p.online);
      const anyHumanOnline = room.players.some((p) => !p.isBot && p.online);
      // Sala de teste só com bots: some após 1 h sem atividade de gente de verdade.
      const sandboxIdle = room.sandbox && !anyHumanOnline && idle > 3600 * 1000;
      if ((room.phase === 'closed' && t - room.closedAt > 10 * 60 * 1000) || (!anyOnline && idle > 6 * 3600 * 1000) || sandboxIdle) {
        this.rooms.delete(room.code);
        for (const k of [...this.trees.keys()]) if (k.startsWith(`${room.code}:`)) this.trees.delete(k);
        this.onChange(null, room.code);
      }
    }
  }

  // ---------- Controles do apresentador ----------
  host(code, token, action, arg) {
    const room = this.getRoom(code);
    if (!room || room.phase === 'closed') return fail('Sala não encontrada.', 'not_found');
    if (!this._hostOk(room, token)) return fail('Ação restrita ao apresentador.', 'auth');
    switch (action) {
      case 'start': return this._start(room);
      case 'pause': return this._pause(room);
      case 'resume': return this._resume(room);
      case 'endRound': return this._endRound(room);
      case 'showRanking': room.showRanking = Boolean(arg); this._touch(room); return { ok: true };
      case 'settings': return this._updateSettings(room, arg);
      case 'next': return this._next(room);
      case 'lock': room.locked = Boolean(arg); this._touch(room); return { ok: true };
      case 'lateJoin': room.lateJoin = Boolean(arg); this._touch(room); return { ok: true };
      case 'kick': return this._kick(room, arg);
      case 'close': return this._close(room);
      default: return fail('Ação desconhecida.');
    }
  }

  _start(room) {
    if (room.phase !== 'lobby') return fail('A partida já foi iniciada.');
    if (this._active(room).length < 1) return fail('Aguarde ao menos um participante entrar.');
    return this._beginRound(room, 1);
  }

  _beginRound(room, level) {
    if (level > room.settings.totalRounds) return fail('A quantidade de rodadas configurada já foi concluída.');
    const participants = this._active(room).filter((p) => p.eligibleFrom <= level).map((p) => p.id);
    if (!participants.length) return fail('Nenhum participante apto para esta rodada.');
    const tree = this._tree(room, level);
    const t = this.now();
    room.roundStartPlaces = Object.fromEntries(this.standings(room).map((p) => [p.id, p.pos]));
    // Placar congelado no início da rodada: é o que aparece durante a rodada
    // quando a classificação está configurada para "só no fim da rodada".
    room.roundStartStandings = this.standings(room).map((r) => ({ ...r, last: r.last ? { ...r.last } : null }));
    room.level = level; room.phase = 'question'; room.showRanking = false;
    room.round = {
      level, questionEndsAt: t + room.settings.questionSeconds * 1000, countdownEndsAt: null,
      startAt: null, pausedAt: null, pausedTotal: 0,
      limitMs: (room.settings.searchSeconds ?? this.roundSeconds[level - 1] ?? 180) * 1000, participants, results: [], endedAt: null,
      finalElapsed: 0, endReason: null, targetId: tree.targetId,
    };
    this._touch(room);
    return { ok: true };
  }

  _pause(room) {
    if (!['question', 'countdown', 'playing'].includes(room.phase)) return fail('Só é possível pausar durante a rodada.');
    const r = room.round; const t = this.now();
    r.pausedPhase = room.phase;
    if (room.phase === 'question') r.pausedQuestionMs = Math.max(0, r.questionEndsAt - t);
    else if (room.phase === 'countdown') r.pausedCountdownMs = Math.max(0, r.countdownEndsAt - t);
    else r.pausedAt = t;
    room.phase = 'paused';
    this._touch(room); return { ok: true };
  }

  _resume(room) {
    if (room.phase !== 'paused') return fail('A partida não está pausada.');
    const r = room.round; const t = this.now();
    if (r.pausedPhase === 'question') r.questionEndsAt = t + (r.pausedQuestionMs ?? 0);
    else if (r.pausedPhase === 'countdown') r.countdownEndsAt = t + (r.pausedCountdownMs ?? 0);
    else { r.pausedTotal += t - r.pausedAt; r.pausedAt = null; }
    room.phase = r.pausedPhase || 'playing';
    r.pausedPhase = null;
    this._touch(room); return { ok: true };
  }

  _endRound(room) {
    if (room.phase !== 'playing' && room.phase !== 'paused') return fail('Não há rodada em andamento.');
    return this._finishRound(room, 'professor');
  }

  _finishRound(room, reason) {
    const r = room.round; const t = this.now();
    r.finalElapsed = this.elapsed(room, t); // respeita pausas
    r.endedAt = t; r.endReason = reason; r.pausedAt = null;
    room.phase = 'roundEnd';
    room.history[r.level] = r.results.map((x) => ({ ...x }));
    this._touch(room);
    return { ok: true };
  }

  _next(room) {
    if (room.phase !== 'roundEnd') return fail('Encerre a rodada atual antes de avançar.');
    if (room.level >= room.settings.totalRounds) { room.phase = 'finished'; room.showRanking = true; this._touch(room); return { ok: true, finished: true }; }
    return this._beginRound(room, room.level + 1);
  }

  _updateSettings(room, raw) {
    if (room.phase !== 'lobby') return fail('As configurações só podem ser alteradas antes do início da partida.');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('Configurações inválidas.');
    const next = {};
    for (const [key, [min, max]] of Object.entries(SETTINGS_LIMITS)) {
      if (key === 'searchSeconds' && (raw[key] === null || raw[key] === undefined || raw[key] === '')) {
        next[key] = null; // mantém o tempo progressivo original por nível
        continue;
      }
      const value = Number(raw[key]);
      if (!Number.isInteger(value) || value < min || value > max) {
        const label = key === 'totalRounds' ? 'quantidade de rodadas' : key === 'questionSeconds' ? 'tempo de leitura' : 'tempo de procura';
        return fail(`O ${label} deve ser um número inteiro entre ${min} e ${max}.`);
      }
      next[key] = value;
    }
    // Classificação: 'live' (tempo real durante a rodada) ou 'roundEnd'
    // (placar só aparece ao fim de cada rodada; padrão).
    const mode = raw.classificationMode === undefined ? DEFAULT_SETTINGS.classificationMode : raw.classificationMode;
    if (!['live', 'roundEnd'].includes(mode)) return fail('A classificação deve ser atualizada ao vivo durante a rodada ou só ao fim de cada rodada.');
    next.classificationMode = mode;
    room.settings = next;
    this._touch(room);
    return { ok: true, settings: { ...room.settings } };
  }

  // Quem sai (expulso ou por vontade própria) deixa de ser esperado na rodada:
  // a rodada não pode ficar presa aguardando um jogador que não vai concluir.
  _removeParticipant(room, p) {
    const r = room.round;
    if (r && !r.endedAt && r.participants.includes(p.id)) {
      r.participants = r.participants.filter((id) => id !== p.id);
      const live = ['playing', 'paused'].includes(room.phase);
      if (live && r.participants.length && r.participants.every((id) => r.results.some((x) => x.playerId === id))) {
        this._finishRound(room, 'todos');
        return;
      }
    }
    this._touch(room);
  }

  _kick(room, playerId) {
    const p = this._player(room, String(playerId));
    if (!p) return fail('Participante não encontrado.');
    p.removed = true; p.online = false;
    this._removeParticipant(room, p);
    return { ok: true, kickedId: p.id };
  }

  // Saída voluntária do jogador: sai da sala (pode voltar com o mesmo apelido,
  // mas a sessão antiga não é restaurada) e libera a rodada, como na expulsão.
  leaveRoom(code, playerId, token) {
    const room = this.getRoom(code);
    if (!room) return fail('Sala não encontrada.', 'not_found');
    const p = this._player(room, String(playerId));
    if (!p || !safeEqual(p.token, token)) return fail('Sessão inválida.', 'auth');
    p.removed = true; p.online = false;
    this._removeParticipant(room, p);
    return { ok: true };
  }

  // Quem desiste da rodada (bot que abandonou a busca) deixa de ser esperado,
  // mas continua na sala para as próximas rodadas. Sem isso, a rodada ficava
  // presa até o tempo limite aguardando quem nunca vai concluir.
  forfeit(code, playerId) {
    const room = this.getRoom(code);
    if (!room) return fail('Sala não encontrada.', 'not_found');
    const p = this._player(room, String(playerId));
    if (!p) return fail('Participante não encontrado.');
    const r = room.round;
    if (r && !r.endedAt && r.participants.includes(p.id)) {
      r.participants = r.participants.filter((id) => id !== p.id);
      const live = ['playing', 'paused'].includes(room.phase);
      if (live && r.participants.length && r.participants.every((id) => r.results.some((x) => x.playerId === id))) {
        this._finishRound(room, 'todos');
        return { ok: true };
      }
    }
    this._touch(room);
    return { ok: true };
  }

  _close(room) {
    room.phase = 'closed'; room.closedAt = this.now(); this._touch(room); return { ok: true };
  }

  // ---------- Dicas progressivas do jogador ----------
  // Estágio 1 e 2: textos temáticos da árvore. Estágio 3 ("dica final"):
  // revela o nome completo do arquivo — por isso o desconto é bem maior.
  // Pedir de novo no mesmo estágio não cobra em dobro (o desconto é derivado
  // do estágio atual quando o jogador conclui).
  hintStageOf(player, level) { return Math.max(0, Math.min(3, player?.hints?.[level] || 0)); }
  hintPenaltyFor(player, level) { return hintPenaltyForStage(this.hintStageOf(player, level), this.hintCosts); }
  _hintAt(room, stage) {
    const tree = this._tree(room, room.round?.level ?? room.level);
    if (stage >= 3) return tree.targetName;
    return (tree.hints || [])[stage - 1] || null;
  }
  _revealedHints(room, player) {
    const stage = this.hintStageOf(player, room.level);
    const out = [];
    for (let s = 1; s <= stage; s += 1) {
      const text = this._hintAt(room, s);
      if (text) out.push({ stage: s, label: s === 3 ? 'DICA FINAL' : `DICA ${s}`, text, cost: this.hintCosts[s - 1] });
    }
    return out;
  }

  requestHint(code, playerId, token) {
    const room = this.getRoom(code);
    if (!room) return fail('Sala não encontrada.', 'not_found');
    const p = this._player(room, playerId);
    if (!p || !safeEqual(p.token, token)) return fail('Sessão inválida.', 'auth');
    if (!['question', 'countdown', 'playing', 'paused'].includes(room.phase)) return fail('As dicas só podem ser pedidas durante a rodada.', 'inactive');
    const r = room.round;
    if (!r || !r.participants.includes(p.id)) return fail('Você entrou durante esta rodada e jogará a partir da próxima.', 'spectator');
    if (r.results.some((x) => x.playerId === p.id)) return fail('Você já encontrou o documento nesta rodada.', 'finished');
    p.hints ||= {};
    const current = this.hintStageOf(p, r.level);
    const stage = Math.min(3, current + 1);
    if (stage !== current) { p.hints[r.level] = stage; this._touch(room); }
    return {
      ok: true, stage, hint: this._hintAt(room, stage), cost: this.hintCosts[stage - 1],
      hintPenalty: this.hintPenaltyFor(p, r.level), hints: this._revealedHints(room, p),
    };
  }

  // ---------- Ação do jogador ----------
  openDoc(code, playerId, token, fileId) {
    const room = this.getRoom(code);
    if (!room) return fail('Sala não encontrada.', 'not_found');
    const p = this._player(room, playerId);
    if (!p || !safeEqual(p.token, token)) return fail('Sessão inválida.', 'auth');
    if (room.phase === 'paused') return fail('A partida está pausada.', 'paused');
    if (room.phase !== 'playing') return fail('A rodada não está ativa.', 'inactive');
    const r = room.round;
    if (!r.participants.includes(p.id)) return fail('Você entrou durante esta rodada e jogará a partir da próxima.', 'spectator');
    if (typeof fileId !== 'string' || !FILE_ID.test(fileId)) return fail('Documento inválido.');
    const existing = r.results.find((x) => x.playerId === p.id);
    if (existing) return { ok: true, correct: true, already: true, result: { ...existing }, total: p.total };
    const file = this._findFile(this._tree(room, r.level).root, fileId);
    if (!file) return fail('Documento inexistente.');
    if (fileId !== r.targetId) {
      p.wrongIds ||= {};
      const seen = (p.wrongIds[r.level] ||= []);
      if (!seen.includes(fileId)) { seen.push(fileId); p.wrong[r.level] = seen.length; this._touch(room); } // reabrir o mesmo arquivo não conta de novo
      return { ok: true, correct: false, errors: p.wrong[r.level] || 0 };
    }
    const elapsedMs = this.elapsed(room);
    const place = r.results.length + 1;
    const errors = p.wrong[r.level] || 0;
    const hintsStage = this.hintStageOf(p, r.level);
    const hintPenalty = this.hintPenaltyFor(p, r.level);
    const result = { playerId: p.id, nick: p.nick, level: r.level, elapsedMs, place, errors, hints: hintsStage, hintPenalty, points: scoreFor(place, errors, this.points, this.errorPenalty, hintPenalty) };
    r.results.push(result);
    p.results.push(result);
    p.total += result.points; p.totalMs += elapsedMs;
    const alive = r.participants.every((id) => r.results.some((x) => x.playerId === id));
    if (alive) this._finishRound(room, 'todos'); else this._touch(room);
    return { ok: true, correct: true, result: { ...result }, total: p.total, fileName: file.n };
  }

  _findFile(node, id) {
    for (const ch of node.c || []) {
      if (ch.id === id) return ch;
      if (!ch.id) { const f = this._findFile(ch, id); if (f) return f; }
    }
    return null;
  }

  avatarOf(code, playerId) {
    const room = this.getRoom(code); const p = room && this._player(room, String(playerId));
    if (!p || !p.avatar) return null;
    const v = validateAvatar(p.avatar); return v.bytes ? { mime: v.mime, bytes: v.bytes, av: p.av } : null;
  }

  // ---------- Ranking ----------
  standings(room) {
    const errs = (p) => Object.values(p.wrong || {}).reduce((a, n) => a + n, 0);
    // Pontos (tempo + erros) → menos erros → menor tempo total → ordem de entrada
    const list = this._active(room).slice().sort((a, b) => b.total - a.total || errs(a) - errs(b) || (a.totalMs - b.totalMs) || a.order - b.order);
    return list.map((p, i) => ({
      pos: i + 1, id: p.id, nick: p.nick, av: p.av, total: p.total, totalMs: p.totalMs, errors: errs(p), levelsDone: p.results.length, online: p.online, bot: Boolean(p.isBot),
      hintsPenalty: Object.entries(p.hints || {}).reduce((acc, [lvl, st]) => acc + hintPenaltyForStage(st, this.hintCosts), 0),
      last: p.results.find((x) => x.level === room.level) || null,
    }));
  }

  // ---------- Visões (o que cada papel pode ver) ----------
  _challenge(room, reveal, viewer = null) {
    const r = room.round; if (!r) return null;
    const tree = this._tree(room, r.level); const meta = LEVEL_META[r.level - 1];
    const f = this._findFile(tree.root, tree.targetId);
    return {
      level: r.level, title: meta.title, difficulty: meta.difficulty, color: meta.color,
      description: tree.description, situation: tree.situation,
      hints: viewer ? this._revealedHints(room, viewer) : [],
      hintCosts: [...this.hintCosts],
      fileName: reveal ? tree.targetName : null, // o nome só aparece depois da rodada (ou na dica final, só p/ quem pediu)
      path: reveal ? pathNames(tree.root, tree.targetId) : null, // onde o documento estava (só depois da rodada)
      file: { e: f.e, md: f.md, mt: f.mt, s: f.s },
    };
  }

  _common(room) {
    const act = this._active(room);
    return {
      code: room.code, phase: room.phase, level: room.level, totalLevels: room.settings.totalRounds ?? TOTAL_LEVELS,
      settings: { ...DEFAULT_SETTINGS, ...(room.settings || {}) }, locked: room.locked, lateJoin: room.lateJoin,
      seq: room.seq, timer: this.timer(room), count: { total: act.length, online: act.filter((p) => p.online).length },
      showRanking: room.showRanking,
      // Sinalizadores p/ a tela do professor/jogador: PIN fixo (QR estável),
      // URL pública do QR e modo depuração de tela (spectate) ligado?
      pinFixed: Boolean(room.pinFixed), publicUrl: this.publicUrl || '', debugSpectate: Boolean(this.debugSpectate),
      standardCode: this.standardCode || '',
    };
  }

  playerView(room, player) {
    const v = this._common(room); const r = room.round;
    const mine = r && r.results.find((x) => x.playerId === player.id);
    const st = this.standings(room);
    const me = st.find((s) => s.id === player.id);
    const inRound = r && r.participants.includes(player.id);
    const ended = ['roundEnd', 'finished'].includes(room.phase);
    const displayStandings = ended ? this._standingsWithMovement(room) : (r ? this._liveStandings(room) : st);
    const displayPos = displayStandings.find((s) => s.id === player.id)?.pos ?? me?.pos ?? null;
    return {
      ...v, role: 'player', sandbox: Boolean(room.sandbox),
      me: { id: player.id, nick: player.nick, av: player.av, total: player.total, totalMs: player.totalMs, errors: r && r.level === room.level ? (player.wrong[r.level] || 0) : 0, totalErrors: me?.errors ?? 0, hintsStage: r ? this.hintStageOf(player, r.level) : 0, hintPenalty: r ? this.hintPenaltyFor(player, r.level) : 0, pos: displayPos, levelsDone: player.results.length, eligible: Boolean(inRound), waitingNext: !inRound && room.phase !== 'lobby' && room.phase !== 'finished', result: mine ? { ...mine } : null },
      challenge: ['question', 'countdown', 'playing', 'paused', 'roundEnd'].includes(room.phase) ? this._challenge(room, ended, player) : null,
      progress: r ? { found: r.results.length, of: r.participants.length } : null,
      roundResults: ended && r ? r.results.map((x) => ({ ...x })) : [],
      standings: ended || room.showRanking ? displayStandings : displayStandings.filter((s) => s.id === player.id),
      tip: ended && r ? TIPS[r.level - 1] : null,
      endReason: ended && r ? r.endReason : null,
      names: room.phase === 'lobby' ? this._active(room).map((p) => ({ id: p.id, nick: p.nick, av: p.av, online: p.online, bot: Boolean(p.isBot) })) : undefined,
    };
  }

  hostView(room) {
    const v = this._common(room); const r = room.round;
    const ended = ['roundEnd', 'finished'].includes(room.phase);
    const frozenTotal = !ended && r && room.settings?.classificationMode !== 'live'
      ? new Map((room.roundStartStandings || []).map((s) => [s.id, s.total])) : null;
    const players = this._active(room).map((p) => {
      const res = r && r.results.find((x) => x.playerId === p.id);
      const inRound = r && r.participants.includes(p.id);
      let status = 'lobby';
      if (r && ['question', 'countdown', 'playing', 'paused', 'roundEnd'].includes(room.phase)) status = res ? 'found' : inRound ? 'searching' : 'waiting';
      return { id: p.id, nick: p.nick, av: p.av, online: p.online, bot: Boolean(p.isBot), status, total: frozenTotal?.get(p.id) ?? p.total, totalMs: p.totalMs, wrong: r ? (p.wrong[r.level] || 0) : 0, hintsStage: r ? this.hintStageOf(p, r.level) : 0, hintPenalty: r ? this.hintPenaltyFor(p, r.level) : 0, result: res ? { ...res } : null };
    });
    return {
      ...v, role: 'host', players,
      challenge: r ? this._challenge(room, true) : null,
      progress: r ? { found: r.results.length, of: r.participants.length } : null,
      roundResults: r ? r.results.map((x) => ({ ...x })) : [],
      standings: ended ? this._standingsWithMovement(room) : (r ? this._liveStandings(room) : this.standings(room)), endReason: r?.endReason ?? null,
      tip: r && room.phase === 'roundEnd' ? TIPS[r.level - 1] : null,
      history: Object.fromEntries(Object.entries(room.history)),
    };
  }

  _standingsWithMovement(room) {
    return this.standings(room).map((row) => {
      const previousPos = room.roundStartPlaces?.[row.id] ?? null;
      return { ...row, previousPos, movement: previousPos === null ? null : previousPos - row.pos };
    });
  }

  // Placar a exibir DURANTE a rodada, conforme classificationMode da partida:
  // 'live' -> tempo real (com movimento); 'roundEnd' -> congelado no início
  // da rodada (só atualiza quando a rodada termina).
  _liveStandings(room) {
    if (!room.round) return this.standings(room);
    if (room.settings?.classificationMode === 'live') return this._standingsWithMovement(room);
    const snap = room.roundStartStandings;
    if (Array.isArray(snap) && snap.length) return snap.map((r) => ({ ...r, last: r.last ? { ...r.last } : null, previousPos: r.pos, movement: 0 }));
    return this._standingsWithMovement(room);
  }

  // ---------- Persistência ----------
  serialize() {
    const savedAt = this.now();
    return [...this.rooms.values()].map((room) => ({
      ...room, savedAt,
      players: room.players.map((p) => ({ ...p })),
    }));
  }

  restore(rooms) {
    const t = this.now();
    for (const room of rooms || []) {
      room.players.forEach((p) => { p.online = false; });
      if (room.phase === 'playing') { room.phase = 'paused'; room.round.pausedAt = Math.min(t, room.savedAt ?? t); } // a queda não consome tempo de jogo
      if (room.phase === 'question') { // reinicia a leitura após uma restauração do servidor
        room.round.questionEndsAt = t + (room.settings?.questionSeconds ?? DEFAULT_SETTINGS.questionSeconds) * 1000;
      }
      if (room.phase === 'countdown') { // recomeça a contagem
        room.round.countdownEndsAt = t + COUNTDOWN_MS;
      }
      room.settings = { ...DEFAULT_SETTINGS, ...(room.settings || {}) };
      room.lastActivity = t;
      this.rooms.set(room.code, room);
    }
  }
}
