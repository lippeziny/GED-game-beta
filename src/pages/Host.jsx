import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Bug, Check, ChevronRight, Clock, Copy, Download, Eye, Lock, LockOpen, LogOut, Maximize, Monitor, Pause, Pin, Play, Plus, Power, Square, Trophy, UserX, Users, X } from 'lucide-react';
import { BigStandings, LiveStandings, RoundResults } from '../components/Ranking.jsx';
import PodiumShow from '../components/podium/PodiumShow.jsx';
import { fmtClock, fmtSeconds, inviteUrl } from '../lib/format.js';
import Avatar from '../components/Avatar.jsx';
import TargetCard from '../components/TargetCard.jsx';
import Explorer from '../components/Explorer.jsx';
import PreviewPane from '../components/DocViewer.jsx';
import { SandboxDock } from './Sandbox.jsx';
import { buildResultsCsv } from '../../shared/csv.js';

const STATUS = { searching: 'Procurando', found: 'Encontrou', waiting: 'Próxima rodada', lobby: 'No lobby' };
// Paleta animada dos ladrilhos de jogadores (clima de lobby de quiz no telão).
const TILE_COLORS = ['#e21b3c', '#268bd2', '#d89e00', '#7b2ff7', '#0fa47a', '#ff6b35', '#1363c9', '#c2188b'];

function downloadQr(svg, code) {
  if (!svg) return;
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = `drive-hunt-ged-sala-${code}-qr.svg`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// QR Code da sala: com PIN fixo + URL pública o desenho nunca muda — dá para
// baixar o SVG e imprimir/projetar um único cartaz para a turma inteira.
function QrBox({ code, url, size = 260 }) {
  const ref = useRef(null);
  return (
    <div className="dh-qrbox proj-qr" ref={ref}>
      <QRCodeSVG value={url} size={size} level="M" marginSize={2} />
      <button type="button" className="dh-qr-dl" onClick={() => downloadQr(ref.current?.querySelector('svg'), code)}><Download size={14} /> Baixar QR Code</button>
    </div>
  );
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { /* navegador pode recusar fora de gesto do usuário */ }
}

function QrFull({ code, count, onClose, publicUrl }) {
  useEffect(() => { const esc = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onClose]);
  const url = inviteUrl(code, publicUrl);
  return (
    <div className="dh-qrfull proj" role="dialog" aria-modal="true" aria-label="QR Code para entrar">
      <div className="dh-qrfull-bar">
        <button type="button" className="dh-btn ghost" onClick={toggleFullscreen}><Maximize size={18} /> Tela cheia (projetor)</button>
        <button type="button" className="dh-btn ghost" onClick={onClose}><X size={18} /> Fechar</button>
      </div>
      <div className="dh-qrfull-body">
        <div><span className="dh-tag">Drive Hunt GED · ao vivo</span><h1>Entre pelo celular</h1><p>Aponte a câmera para o QR Code ou acesse o endereço e digite o PIN.</p><div className="dh-bigpin proj-pin">{code}</div><p className="proj-count">{count} participante{count === 1 ? '' : 's'} já entrou{count === 1 ? '' : 'ram'} — a partida começa quando a turma estiver pronta.</p></div>
        <QrBox code={code} url={url} size={520} />
      </div>
    </div>
  );
}

function HostLobby({ v, game }) {
  const [qr, setQr] = useState(false);
  const [settings, setSettings] = useState(v.settings);
  useEffect(() => { setSettings(v.settings); }, [v.settings.totalRounds, v.settings.questionSeconds, v.settings.searchSeconds, v.settings.classificationMode]);
  const link = inviteUrl(v.code, v.publicUrl);
  const copy = async () => { try { await navigator.clipboard.writeText(link); game.toast('Link copiado.'); } catch { game.toast(link); } };
  const copyPin = async () => { try { await navigator.clipboard.writeText(v.code); game.toast('PIN copiado.'); } catch { game.toast(`PIN da sala: ${v.code}`); } };
  const applySettings = async () => {
    const r = await game.hostAction('settings', settings);
    if (r.ok) game.toast('Configurações aplicadas à sala.');
    return r.ok;
  };
  const startGame = async () => {
    if (!(await applySettings())) return;
    game.hostAction('start');
  };
  return (
    <main className="dh-stage lobby proj">
      {qr && <QrFull code={v.code} count={v.count.total} publicUrl={v.publicUrl} onClose={() => setQr(false)} />}
      <div className="dh-lobby-grid">
        <section className="dh-join">
          <span className="dh-tag">Ainda não começou · ao vivo</span>
          <h1 className="dh-lobby-title">Entre pelo PIN</h1>
          <p className="dh-lobby-host">em <em>{window.location.host}</em></p>
          <span className="dh-pin-label">PIN da sala{v.pinFixed ? ' · fixo' : ''}</span>
          <div className="dh-bigpin proj-pin" aria-label={`PIN ${v.code}`}>{v.code}</div>
          <QrBox code={v.code} url={link} size={280} />
          {v.pinFixed && <p className="dh-pin-fixed-note"><Pin size={14} /> PIN e QR Code fixos: este cartaz vale para todas as partidas.</p>}
          <div className="dh-row">
            <button type="button" className="dh-btn ghost" onClick={copy}><Copy size={16} /> Copiar link</button>
            <button type="button" className="dh-btn ghost" onClick={copyPin}><Copy size={16} /> Copiar PIN</button>
            <button type="button" className="dh-btn ghost" onClick={() => setQr(true)}><Monitor size={16} /> QR em tela cheia</button>
            <button type="button" className="dh-btn ghost" onClick={toggleFullscreen}><Maximize size={16} /> Projetor (tela cheia)</button>
          </div>
          <code className="dh-link">{link}</code>
        </section>
        <section className="dh-panel">
          <div className="dh-panel-head"><h2><Users size={19} /> {v.count.total} participante{v.count.total === 1 ? '' : 's'} <small>({v.count.online} conectado{v.count.online === 1 ? '' : 's'})</small></h2></div>
          <ul className="dh-lobby-players">{v.players.map((p, i) => (
            <li key={p.id} className={p.online ? '' : 'off'} style={{ '--tile': TILE_COLORS[i % TILE_COLORS.length] }}><Avatar id={p.id} nick={p.nick} av={p.av} size={30} /><span className={`dot ${p.online ? 'on' : ''}`} aria-label={p.online ? 'conectado' : 'desconectado'} /><strong>{p.nick}</strong>
              <button type="button" aria-label={`Remover ${p.nick}`} onClick={() => game.hostAction('kick', p.id)}><UserX size={14} /></button></li>))}
            {!v.players.length && <li className="empty">Aguardando participantes…</li>}</ul>
          <section className="dh-settings" aria-labelledby="dh-settings-title">
            <div className="dh-settings-head"><h3 id="dh-settings-title">Configurações da partida</h3><span>Somente o dono da sala</span></div>
            <label className="dh-setting"><span>Tempo para ler a situação</span><span className="dh-setting-control"><input type="number" min="5" max="60" step="1" value={settings.questionSeconds} onChange={(e) => setSettings((s) => ({ ...s, questionSeconds: Number(e.target.value) }))} /><small>segundos</small></span></label>
            <label className="dh-setting"><span>Tempo para procurar o arquivo</span><span className="dh-setting-control"><input type="number" min="15" max="600" step="5" placeholder="Padrão" value={settings.searchSeconds ?? ''} onChange={(e) => setSettings((s) => ({ ...s, searchSeconds: e.target.value === '' ? null : Number(e.target.value) }))} /><small>segundos</small></span></label>
            <label className="dh-setting"><span>Quantidade de partidas/rodadas</span><span className="dh-setting-control"><select value={settings.totalRounds} onChange={(e) => setSettings((s) => ({ ...s, totalRounds: Number(e.target.value) }))}>{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? 'rodada' : 'rodadas'}</option>)}</select></span></label>
            <label className="dh-setting"><span>Classificação durante a rodada</span><span className="dh-setting-control"><select value={settings.classificationMode || 'roundEnd'} onChange={(e) => setSettings((s) => ({ ...s, classificationMode: e.target.value }))} aria-label="Quando mostrar a classificação"><option value="roundEnd">Só no fim de cada rodada</option><option value="live">Ao vivo, o tempo todo</option></select></span></label>
            <p className="dh-settings-help">A situação aparece durante o tempo de leitura. Depois começa a busca, com o cronômetro próprio. Deixe o tempo de procura vazio para manter o limite progressivo por dificuldade (90 a 360 s). O limite é de 10 rodadas por sala. A classificação pode ficar <b>congelada durante a rodada</b> e só aparecer no fim de cada rodada (padrão), ou ser mostrada <b>ao vivo</b> no telão o tempo todo.</p>
          </section>
          <div className="dh-switches">
            <button type="button" className={`dh-toggle ${v.locked ? 'on' : ''}`} aria-pressed={v.locked} onClick={() => game.hostAction('lock', !v.locked)}>{v.locked ? <Lock size={16} /> : <LockOpen size={16} />} Bloquear novas entradas<span>{v.locked ? 'Bloqueado' : 'Liberado'}</span></button>
            <button type="button" className={`dh-toggle ${v.lateJoin ? 'on' : ''}`} aria-pressed={v.lateJoin} onClick={() => game.hostAction('lateJoin', !v.lateJoin)}><Check size={16} /> Entrada tardia (próxima rodada)<span>{v.lateJoin ? 'Permitida' : 'Desativada'}</span></button>
          </div>
          <button type="button" className="dh-btn primary big" disabled={!v.count.total} onClick={startGame}>Iniciar partida <ChevronRight size={20} /></button>
          <button type="button" className="dh-btn danger" onClick={() => { if (window.confirm('Encerrar esta sala? Os participantes que já entraram sairão.')) game.hostAction('close'); }}><Power size={16} /> Encerrar sala</button>
          <small className="dh-muted">Você é o apresentador: não aparece no ranking. As configurações são aplicadas ao iniciar.</small>
        </section>
      </div>
    </main>
  );
}

function Controls({ v, game }) {
  const paused = v.phase === 'paused';
  return (
    <div className="dh-controls" role="group" aria-label="Controles do professor">
      {paused ? <button type="button" className="dh-btn primary" onClick={() => game.hostAction('resume')}><Play size={16} /> Retomar</button>
        : <button type="button" className="dh-btn ghost" disabled={v.phase !== 'playing'} onClick={() => game.hostAction('pause')}><Pause size={16} /> Pausar</button>}
      <button type="button" className="dh-btn danger" disabled={!['playing', 'paused'].includes(v.phase)} onClick={() => game.hostAction('endRound')}><Square size={16} /> Encerrar rodada</button>
      <button type="button" className={`dh-btn ghost ${v.locked ? 'on' : ''}`} onClick={() => game.hostAction('lock', !v.locked)}>{v.locked ? <Lock size={16} /> : <LockOpen size={16} />} {v.locked ? 'Entradas bloqueadas' : 'Bloquear entradas'}</button>
      <button type="button" className="dh-btn ghost" onClick={() => { if (window.confirm('Encerrar a sessão para todos?')) game.hostAction('close'); }}><Power size={16} /> Encerrar sessão</button>
    </div>
  );
}

function Round({ v, game, timer }) {
  const c = v.challenge;
  const live = v.settings.classificationMode === 'live';
  const sorted = [...v.players].sort((a, b) => (a.result ? a.result.place : 999) - (b.result ? b.result.place : 999) || a.nick.localeCompare(b.nick, 'pt-BR'));
  const pct = v.progress.of ? (v.progress.found / v.progress.of) * 100 : 0;
  return (
    <main className="dh-stage host proj">
      <header className="dh-hostbar">
        <div><span className="dh-tag">Nível {v.level}/{v.totalLevels} · {c.difficulty}</span><h1>{c.title}</h1></div>
        <div className={`dh-clock ${v.phase === 'paused' ? 'paused' : ''}`} role="timer" aria-label="Tempo restante">{v.phase === 'paused' ? 'PAUSADO' : fmtClock(timer.remainingMs)}<small>restante</small></div>
      </header>
      {/* No telão, durante a busca, NÃO aparece o alvo (nem a situação): os
          celulares escondem ambos nesta fase. Fica só o progresso da turma. */}
      <section className="dh-proj-objective" aria-label="Progresso da turma">
        <strong>Encontrem o documento — {v.progress.found} de {v.progress.of} já encontraram</strong>
        <span>{v.progress.of - v.progress.found} ainda procurando…</span>
        <p className="dh-proj-situation">“{c.situation}”</p>
      </section>
      <div className="dh-progress proj-bar" role="progressbar" aria-valuemin={0} aria-valuemax={v.progress.of} aria-valuenow={v.progress.found} aria-label="Participantes que encontraram"><i style={{ width: `${pct}%` }} /><span>{v.progress.found} de {v.progress.of} encontraram</span></div>
      <Controls v={v} game={game} />
      <div className={`dh-two proj${live ? '' : ' single'}`}>
        <section className="dh-panel">
          <h2>Turma jogando agora</h2>
          <ul className="dh-live-tiles">{sorted.map((p, i) => (
            <li key={p.id} className={`dh-tile ${p.status} ${p.online ? '' : 'off'}`} style={{ '--tile': TILE_COLORS[i % TILE_COLORS.length] }}><Avatar id={p.id} nick={p.nick} av={p.av} size={40} /><strong>{p.nick}</strong>
              <em>{!p.online ? 'Desconectado' : STATUS[p.status]}{p.status === 'searching' && p.wrong ? ` · ${p.wrong} erro${p.wrong > 1 ? 's' : ''}` : ''}{p.hintsStage ? ` · dica${p.hintsStage > 1 ? 's' : ''} -${p.hintPenalty}` : ''}</em>
              <span>{p.result ? `${p.result.place}º · ${fmtSeconds(p.result.elapsedMs)} · +${p.result.points}` : '—'}</span><b>{p.total}</b></li>))}</ul>
        </section>
        {live && (
          <div className="dh-proj-side">
            <section className="dh-panel dh-live-panel"><h2>Classificação ao vivo</h2><LiveStandings rows={v.standings} players={v.players} /></section>
            <section className="dh-panel"><h2>Classificação da rodada</h2><RoundResults rows={v.roundResults} /></section>
          </div>
        )}
      </div>
    </main>
  );
}

function RoundEnd({ v, game }) {
  const last = v.level >= v.totalLevels;
  return (
    <main className="dh-stage host proj dh-roundend">
      <header className="dh-hostbar">
        <div><span className="dh-tag">Nível {v.level} encerrado · {v.endReason === 'tempo' ? 'tempo esgotado' : v.endReason === 'todos' ? 'todos encontraram' : 'encerrado pelo professor'}</span><h1>Classificação após a rodada {v.level}</h1></div>
        <span className="dh-live-pill">Rodada {v.level} de {v.totalLevels}</span>
      </header>
      <div className="dh-roundend-grid">
        <section className="dh-panel dh-leaderboard-panel dh-fill">
          <div className="dh-leaderboard-title"><div><h2>Placar geral</h2><p>As linhas sobem e descem em relação à classificação anterior da rodada.</p></div></div>
          <BigStandings rows={v.standings} />
        </section>
        <aside className="dh-roundend-side">
          <TargetCard challenge={v.challenge} level={v.level} total={v.totalLevels} fileName={v.challenge.fileName} />
          <section className="dh-panel"><h2><Trophy size={18} /> Resultado desta rodada</h2><RoundResults rows={v.roundResults} /></section>
          <p className="dh-tip"><strong>Para fixar:</strong> {v.tip}</p>
        </aside>
      </div>
      <div className="dh-controls">
        <button type="button" className="dh-btn primary big" onClick={() => game.hostAction('next')}>{last ? 'Ver pódio final' : `Avançar para o nível ${v.level + 1}`} <ChevronRight size={20} /></button>
        <button type="button" className={`dh-btn ghost ${v.locked ? 'on' : ''}`} onClick={() => game.hostAction('lock', !v.locked)}>{v.locked ? <Lock size={16} /> : <LockOpen size={16} />} {v.locked ? 'Entradas bloqueadas' : 'Bloquear entradas'}</button>
        <button type="button" className="dh-btn ghost" onClick={() => { if (window.confirm('Encerrar a sessão para todos?')) game.hostAction('close'); }}><Power size={16} /> Encerrar sessão</button>
      </div>
    </main>
  );
}

// ---- Depuração (spectate) ----
// Só aparece com DEBUG_SPECTATE=1 no servidor. Permite ao professor abrir a
// tela de qualquer jogador (mesma visão que ele recebe + pasta/doc abertos,
// relatados pelo aparelho dele). Não usar na versão final: é só p/ depurar.
function findFileNode(root, fileId) {
  if (!root) return null;
  for (const ch of root.c || []) {
    if (ch.id === fileId) return ch;
    if (!ch.id) { const f = findFileNode(ch, fileId); if (f) return f; }
  }
  return null;
}

function DebugPhone({ data, timer }) {
  const v = data.view; const me = v.me; const screen = data.screen;
  const head = (
    <div className="dh-phone-head">
      <span className={`dot ${me.nick ? 'on' : ''}`} /><strong>{me.nick}</strong>
      <span>{v.phase}</span>
      <span>{fmtSeconds(timer.elapsedMs)} · restam {fmtClock(timer.remainingMs)}</span>
    </div>
  );
  if (v.phase === 'lobby') {
    return <div className="dh-phone-body">{head}<p className="dh-muted">Aguardando o professor iniciar. PIN <b>{v.code}</b></p><ul className="dh-chips">{(v.names || []).map((n) => <li key={n.id}>{n.nick}</li>)}</ul></div>;
  }
  if (v.phase === 'question') {
    return <div className="dh-phone-body">{head}{v.challenge && <TargetCard challenge={v.challenge} level={v.level} total={v.totalLevels} />}<p className="dh-muted center">Lendo a situação-problema…</p></div>;
  }
  if (v.phase === 'countdown') {
    return <div className="dh-phone-body">{head}<div className="dh-count small">{Math.max(1, Math.ceil((timer.countdownMs || 0) / 1000))}</div><p className="dh-muted center">Prepare-se para procurar</p></div>;
  }
  if (v.phase === 'roundEnd' || v.phase === 'finished') {
    return (
      <div className="dh-phone-body">{head}
        {me.result ? <p>Encontrou em <b>{fmtSeconds(me.result.elapsedMs)}</b> · {me.result.place}º · +{me.result.points} pts</p> : <p className="dh-muted">Não encontrou nesta rodada.</p>}
        {v.challenge?.fileName && <code className="dh-tfile">{v.challenge.fileName}</code>}
        <ol className="dh-debug-minis">{(v.standings || []).slice(0, 8).map((s) => <li key={s.id} className={s.id === me.id ? 'me' : ''}><span>{s.pos}º {s.nick}</span><b>{s.total}</b></li>)}</ol>
      </div>
    );
  }
  // playing | paused
  if (!me.eligible) return <div className="dh-phone-body">{head}<p className="dh-muted">Entrou no meio da rodada: joga a partir da próxima.</p></div>;
  if (me.result) return <div className="dh-phone-body">{head}<p>Documento encontrado em <b>{fmtSeconds(me.result.elapsedMs)}</b> ({me.result.place}º, +{me.result.points} pts)</p><p className="dh-muted">Aguardando os demais…</p></div>;
  const previewFile = screen?.preview ? findFileNode(data.tree?.root, screen.preview.fileId) : null;
  return (
    <div className="dh-phone-body">{head}
      <p className="dh-phone-where"><Clock size={13} /> {fmtClock(timer.remainingMs)} · erros: <b>{me.errors}</b>{me.hintPenalty > 0 ? <> · dicas: <b>-{me.hintPenalty} pts</b></> : null}{screen?.path?.length ? <> · pasta: <b>{screen.path.join(' › ')}</b></> : null}</p>
      {v.challenge?.situation && <p className="dh-phone-hint"><strong>Situação-problema:</strong> {v.challenge.situation}</p>}
      {(v.challenge?.hints || []).map((h) => <p key={h.stage} className="dh-phone-hint"><strong>{h.label}:</strong> {h.stage === 3 ? <code>{h.text}</code> : h.text}</p>)}
      {data.tree?.root
        ? <Explorer root={data.tree.root} onOpenFile={() => {}} disabled={false} initialPathNames={screen?.path} side={previewFile ? <PreviewPane file={previewFile} path={(screen.preview.pathNames || []).map((n) => ({ n }))} verdict={screen.preview.verdict} onClose={() => {}} /> : undefined} />
        : <p className="dh-muted">Sem árvore (fora da fase de busca).</p>}
    </div>
  );
}

function DebugDock({ v, game, timer }) {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(null);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!open || !sel) return undefined;
    let alive = true;
    const load = async () => {
      const r = await game.spectate(sel);
      if (!alive) return;
      if (r.ok) { setData(r); setErr(''); } else setErr(r.error || 'Não foi possível carregar a tela.');
    };
    load();
    const id = setInterval(load, 900);
    return () => { alive = false; clearInterval(id); };
  }, [open, sel]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!v.debugSpectate) return null;
  const players = v.debugPlayers || v.players || [];
  const screenOf = (p) => (v.debugPlayers || []).find((d) => d.id === p.id)?.screen;
  return (
    <aside className="dh-dbg" aria-label="Depuração: ver tela dos jogadores">
      <button type="button" className="dh-dock-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bug size={18} /><strong>Depuração</strong><span>ver a tela de cada jogador</span><em className="dh-dbg-badge">DEBUG_SPECTATE</em><em>{open ? 'Recolher' : 'Abrir'}</em>
      </button>
      {open && (
        <div className="dh-dbg-body">
          <p className="dh-muted">Modo de depuração (servidor com <code>DEBUG_SPECTATE=1</code>): escolha um jogador para ver, ao vivo, a mesma tela que ele vê — pasta atual e documento aberto incluídos. <b>Não ative na versão final publicada.</b></p>
          <div className="dh-dbg-grid">
            <ul className="dh-dbg-list">
              {players.map((p) => {
                const sc = screenOf(p);
                return (
                  <li key={p.id}>
                    <button type="button" className={sel === p.id ? 'on' : ''} onClick={() => { setSel(p.id); setData(null); setErr(''); }}>
                      <Avatar id={p.id} nick={p.nick} av={p.av} size={28} /><strong>{p.nick}</strong>
                      <small>{p.bot ? 'bot · ' : ''}{p.online ? (STATUS[p.status] || p.status || '') : 'offline'}{sc?.path?.length ? ` · ${sc.path[sc.path.length - 1]}` : sc?.preview?.name ? ` · ${sc.preview.name}` : ''}</small>
                    </button>
                  </li>
                );
              })}
              {!players.length && <li className="empty">Nenhum jogador na sala ainda.</li>}
            </ul>
            <div className="dh-phoneframe">
              <div className="dh-phone-notch"><Eye size={13} /> TELA DO JOGADOR{sel ? '' : ' — escolha alguém ao lado'}</div>
              {!sel && <p className="dh-muted center">Selecione um jogador para assistir à tela dele.</p>}
              {sel && err && <p className="dh-error" role="alert">{err}</p>}
              {sel && !err && !data && <p className="dh-muted center">Carregando a tela…</p>}
              {sel && data && <DebugPhone data={data} timer={timer} />}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

function downloadCsv(v) {
  const csv = buildResultsCsv({ standings: v.standings, history: v.history || {}, totalLevels: v.totalLevels });
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = `drive-hunt-ged-${v.code}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Finished({ v, game }) {
  return (
    <main className="dh-stage final proj">
      <PodiumShow rows={v.standings} code={v.code} />
      <section className="dh-panel wide dh-fill dh-final-board">
        <div className="dh-leaderboard-title"><div><h2>Classificação completa</h2><p>Posição final com a movimentação da última rodada.</p></div><span className="dh-live-pill">Final</span></div>
        <BigStandings rows={v.standings} />
      </section>
      <div className="dh-controls"><button type="button" className="dh-btn primary" onClick={() => downloadCsv(v)}><Download size={16} /> Baixar resultados (CSV)</button><button type="button" className="dh-btn primary" onClick={() => game.newGame()}><Plus size={16} /> Criar nova partida</button><button type="button" className="dh-btn danger" onClick={() => game.hostAction('close')}><Power size={16} /> Encerrar sessão</button></div>
    </main>
  );
}

export default function Host({ game, timer }) {
  const v = game.view;
  if (!v) return <main className="dh-stage"><p className="dh-muted">Carregando sessão…</p></main>;
  let body = null;
  if (v.phase === 'lobby') body = <HostLobby v={v} game={game} />;
  else if (v.phase === 'question') body = <Question v={v} timer={timer} host />;
  else if (v.phase === 'countdown') body = <Countdown v={v} timer={timer} host />;
  else if (v.phase === 'playing' || v.phase === 'paused') body = <Round v={v} game={game} timer={timer} />;
  else if (v.phase === 'roundEnd') body = <RoundEnd v={v} game={game} />;
  else if (v.phase === 'finished') body = <Finished v={v} game={game} />;
  return (
    <>
      {body}
      <DebugDock v={v} game={game} timer={timer} />
      {v.sandbox && <SandboxDock v={v} game={game} />}
    </>
  );
}

export function Question({ v, timer, host, game }) {
  const totalMs = (v.settings?.questionSeconds || 15) * 1000;
  const left = timer.questionRemainingMs ?? totalMs;
  const pct = Math.max(0, Math.min(100, (left / totalMs) * 100));
  return (
    <main className="dh-stage question">
      <header className="dh-question-head">
        <span className="dh-tag">Rodada {v.level} de {v.totalLevels} · leitura</span>
        <h1>Leia a situação-problema</h1>
        <p>Identifique as pistas do documento. Quando o tempo terminar, a busca será liberada.</p>
        <div className="dh-question-clock"><Clock size={20} />{fmtClock(left)}<small>tempo de leitura restante</small></div>
        <div className="dh-question-progress" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
      </header>
      <TargetCard challenge={v.challenge} level={v.level} total={v.totalLevels} />
      {host && v.settings.classificationMode === 'live' && v.standings?.[0] && <p className="dh-question-leader">Liderando agora: <strong>{v.standings[0].nick}</strong> · {v.standings[0].total} pts{v.level > 1 ? ' — a classificação completa aparece ao vivo durante a busca.' : ''}</p>}
      <p className="dh-muted center">{host ? 'A turma está lendo a mesma situação-problema.' : 'Memorize as informações: a situação sairá da tela quando a procura começar.'}</p>
      {!host && game && <div className="dh-row"><button type="button" className="dh-btn ghost" onClick={() => { if (window.confirm('Sair da sala? Você poderá entrar novamente com outro apelido.')) game.leave(); }}><LogOut size={16} /> Sair da sala</button></div>}
    </main>
  );
}

export function Countdown({ v, timer, host, game }) {
  const n = Math.max(1, Math.ceil(timer.countdownMs / 1000));
  const c = v.challenge;
  return (
    <main className="dh-stage countdown" aria-live="assertive">
      <span className="dh-tag">Rodada {v.level} de {v.totalLevels} · {c.difficulty}</span>
      <h1>Prepare-se para procurar</h1>
      <div className="dh-count" key={n}>{n}</div>
      <p className="dh-muted">{host ? 'A busca será iniciada para todos ao mesmo tempo.' : 'O explorador de arquivos será liberado em instantes.'}</p>
      {!host && game && <div className="dh-row"><button type="button" className="dh-btn ghost" onClick={() => { if (window.confirm('Sair da sala? Você poderá entrar novamente com outro apelido.')) game.leave(); }}><LogOut size={16} /> Sair da sala</button></div>}
    </main>
  );
}
