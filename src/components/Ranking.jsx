import { useLayoutEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, Crown, Medal, Minus, Sparkles } from 'lucide-react';
import { fmtSeconds } from '../lib/format.js';
import Avatar from './Avatar.jsx';

const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// Pódio inspirado no croqui: três quadros com a foto do jogador no meio; 1º ao centro e mais alto.
export function Podium({ rows, totalLevels = 10 }) {
  const [a, b, c] = rows;
  const slot = (r, place) => r && (
    <figure className={`dh-pf p${place}`} role="listitem" key={place} style={{ margin: 0 }}>
      <div className="dh-frame">
        {place === 1 && <Crown className="dh-crown" size={34} aria-hidden="true" />}
        <span className="dh-rankchip" aria-label={`${place}º lugar`}>{place}º</span>
        <Avatar id={r.id} nick={r.nick} av={r.av} size={200} />
      </div>
      <figcaption className="dh-pname" title={r.nick}>{r.nick}</figcaption>
      <div className="dh-pstats"><b>{r.total} pts</b><span>{r.levelsDone} de {totalLevels} níveis</span><span>{plural(r.errors ?? 0, 'erro', 'erros')} · {fmtSeconds(r.totalMs)}</span></div>
      <div className="dh-pedestal" aria-hidden="true" />
    </figure>
  );
  return <div className="dh-podium" role="list" aria-label="Pódio">{slot(b, 2)}{slot(a, 1)}{slot(c, 3)}</div>;
}

// Classificação acumulada: pontos da última rodada, tempo, erros e total.
export function Standings({ rows, meId, limit, animate = false, showMovement = false }) {
  const list = limit ? rows.slice(0, limit) : rows;
  return (
    <div className="dh-leaderboard-scroll">
      <table className={`dh-leaderboard ${animate ? 'animate' : ''}`} aria-label="Placar geral">
        <thead><tr><th scope="col">Posição</th><th scope="col">Participante</th><th scope="col">Movimento</th><th scope="col">Última rodada</th><th scope="col">Tempo</th><th scope="col">Erros</th><th scope="col">Dicas</th><th scope="col">Total</th></tr></thead>
        <tbody>
          {list.map((r, i) => {
            const movement = showMovement ? r.movement : undefined;
            const moveLabel = movement === null || movement === undefined ? 'Novo no placar' : movement > 0 ? `Subiu ${movement} ${movement === 1 ? 'posição' : 'posições'}` : movement < 0 ? `Desceu ${Math.abs(movement)} ${Math.abs(movement) === 1 ? 'posição' : 'posições'}` : 'Manteve a posição';
            return (
              <tr key={r.id} className={`${r.id === meId ? 'me ' : ''}${movement > 0 ? 'rose' : movement < 0 ? 'fell' : ''}`} style={animate ? { '--row-index': i } : undefined}>
                <td><span className={`dh-lb-position p${r.pos}`}>{r.pos <= 3 ? <Medal size={15} aria-hidden="true" /> : null}{r.pos}º</span></td>
                <td><span className="dh-lb-player"><Avatar id={r.id} nick={r.nick} av={r.av} size={30} /><span>{r.nick}{r.id === meId && <em> (você)</em>}{r.online === false && <small> · offline</small>}</span></span></td>
                <td><span className={`dh-lb-movement ${movement > 0 ? 'up' : movement < 0 ? 'down' : movement === 0 ? 'same' : 'new'}`} aria-label={moveLabel} title={moveLabel}>
                  {movement > 0 ? <><ArrowUp size={15} />{movement}</> : movement < 0 ? <><ArrowDown size={15} />{Math.abs(movement)}</> : movement === 0 ? <><Minus size={15} />—</> : showMovement ? <><Sparkles size={14} />Novo</> : <><Minus size={15} />—</>}
                </span></td>
                <td className="dh-lb-last">{r.last ? `+${r.last.points}` : '—'}</td>
                <td className="dh-lb-time">{r.last ? fmtSeconds(r.last.elapsedMs) : '—'}</td>
                <td className="dh-lb-errors">{r.errors ?? 0}</td>
                <td className="dh-lb-errors">{r.hintsPenalty ? `-${r.hintsPenalty}` : '—'}</td>
                <td className="dh-lb-total">{r.total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Placar em TELA CHEIA para o telão do professor (fim de rodada e fim de jogo):
// linhas grandes que preenchem a altura disponível. Ao aparecer, cada linha
// desliza da posição ANTERIOR para a nova (quem subiu vem de baixo, quem desceu
// vem de cima); depois disso, atualizações usam FLIP.
export function BigStandings({ rows = [], highlightId = null }) {
  const listRef = useRef(null);
  const prevTop = useRef(new Map());
  useLayoutEffect(() => {
    const box = listRef.current;
    if (!box) return undefined;
    const next = new Map();
    box.querySelectorAll('[data-pid]').forEach((el) => {
      const id = el.dataset.pid;
      const top = el.offsetTop;
      next.set(id, top);
      const before = prevTop.current.get(id);
      let fromY = null;
      if (before !== undefined && before !== top) fromY = before - top;
      else if (before === undefined) {
        const mv = Number(el.dataset.movement || 0);
        if (mv) fromY = mv * (el.offsetHeight + 8);
      }
      if (fromY && typeof el.animate === 'function') {
        el.animate(
          [{ transform: `translateY(${fromY}px)` }, { transform: 'translateY(0)' }],
          { duration: 720, easing: 'cubic-bezier(.2,.7,.3,1)' },
        );
      }
    });
    prevTop.current = next;
    return undefined;
  });
  return (
    <ol ref={listRef} className="dh-bigboard" aria-label="Classificação">
      {rows.map((r) => {
        const move = r.movement;
        const label = move === null || move === undefined ? 'Novo no placar' : move > 0 ? `Subiu ${move} ${move === 1 ? 'posição' : 'posições'}` : move < 0 ? `Desceu ${-move} ${-move === 1 ? 'posição' : 'posições'}` : 'Manteve a posição';
        return (
          <li
            key={r.id}
            data-pid={r.id}
            data-movement={move || 0}
            className={`dh-bigrow p${r.pos}${r.id === highlightId ? ' me' : ''}${move > 0 ? ' rose' : move < 0 ? ' fell' : ''}${r.online === false ? ' off' : ''}`}
          >
            <span className="dh-bigpos">{r.pos <= 3 ? <Medal size={20} aria-hidden="true" /> : null}{r.pos}º</span>
            <Avatar id={r.id} nick={r.nick} av={r.av} size={44} />
            <span className="dh-bigwho">
              <strong>{r.nick}</strong>
              <small>{plural(r.errors ?? 0, 'erro', 'erros')}{r.hintsPenalty ? ` · dicas −${r.hintsPenalty}` : ''}{r.last ? ` · +${r.last.points} na rodada` : ''}{r.online === false ? ' · offline' : ''}</small>
            </span>
            <span className={`dh-bigmove ${move > 0 ? 'up' : move < 0 ? 'down' : 'same'}`} aria-label={label} title={label}>
              {move > 0 ? <><ArrowUp size={18} />{move}</> : move < 0 ? <><ArrowDown size={18} />{-move}</> : <Minus size={18} />}
            </span>
            <b className="dh-bigtotal">{r.total}</b>
          </li>
        );
      })}
      {!rows.length && <li className="dh-lb-empty">Nenhum participante ainda.</li>}
    </ol>
  );
}

export function RoundResults({ rows, meId }) {
  if (!rows.length) return <p className="dh-muted">Ninguém encontrou o documento nesta rodada.</p>;
  return (
    <ol className="dh-rank">
      {rows.map((r, i) => (
        <li key={r.playerId} className={`dh-row-in ${r.playerId === meId ? 'me' : ''}`} style={{ animationDelay: `${Math.min(i * 35, 350)}ms` }}>
          <span className="dh-pos">{r.place}º</span><span className="dh-who">{r.nick}{r.playerId === meId && <em> (você)</em>}</span>
          <span className="dh-last">+{r.points}</span><span className="dh-time">{fmtSeconds(r.elapsedMs)}</span><span className="dh-err">{plural(r.errors ?? 0, 'erro', 'erros')}{r.hintPenalty > 0 ? ` · -${r.hintPenalty} dicas` : ''}</span><span />
        </li>
      ))}
    </ol>
  );
}

// Classificação AO VIVO para o telão do professor: ordem por pontos totais,
// com animação FLIP das linhas quando alguém ultrapassa/outro jogador.
export function LiveStandings({ rows, players = [] }) {
  const listRef = useRef(null);
  const prevTop = useRef(new Map());
  useLayoutEffect(() => {
    const box = listRef.current;
    if (!box) return undefined;
    const next = new Map();
    box.querySelectorAll('[data-pid]').forEach((el) => {
      const id = el.dataset.pid;
      const top = el.offsetTop;
      next.set(id, top);
      const before = prevTop.current.get(id);
      if (before !== undefined && before !== top && typeof el.animate === 'function') {
        el.animate(
          [{ transform: `translateY(${before - top}px)` }, { transform: 'translateY(0)' }],
          { duration: 540, easing: 'cubic-bezier(.2,.7,.3,1)' },
        );
      }
    });
    prevTop.current = next;
    return undefined;
  });
  const byId = new Map((players || []).map((p) => [p.id, p]));
  const leader = rows?.[0];
  return (
    <div className="dh-liveboard">
      <div className="dh-live-head">
        <span className="dh-live-pill"><i />AO VIVO</span>
        {leader
          ? <span className="dh-live-leader"><Crown size={17} aria-hidden="true" /> Liderando: <strong>{leader.nick}</strong> · {leader.total} pts</span>
          : <span className="dh-live-leader">Aguardando participantes…</span>}
      </div>
      <ol ref={listRef} className="dh-live-rows" aria-label="Classificação ao vivo">
        {(rows || []).map((r) => {
          const p = byId.get(r.id);
          const found = Boolean(p?.result);
          const move = r.movement;
          const moveLabel = move > 0 ? `Subiu ${move}` : move < 0 ? `Desceu ${-move}` : '';
          const statusText = !r.online ? 'offline' : found ? `encontrou · ${p.result.place}º em ${fmtSeconds(p.result.elapsedMs)}` : p?.status === 'searching' ? 'procurando…' : p?.status === 'waiting' ? 'aguardando a próxima' : '';
          return (
            <li key={r.id} data-pid={r.id} className={`dh-lb-live p${r.pos}${found ? ' found' : ''}${!r.online ? ' off' : ''}`}>
              <span className={`dh-lb-pos pos${r.pos}`}>{r.pos <= 3 ? <Medal size={14} aria-hidden="true" /> : null}{r.pos}º</span>
              <Avatar id={r.id} nick={r.nick} av={r.av} size={32} />
              <span className="dh-lb-who"><strong>{r.nick}</strong>{statusText && <small>{statusText}{p?.hintsStage ? ` · pediu dica${p.hintsStage > 1 ? 's' : ''} (-${p.hintPenalty})` : ''}</small>}</span>
              {move ? <span className={`dh-lb-move ${move > 0 ? 'up' : 'down'}`} aria-label={moveLabel} title={moveLabel}>{move > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{Math.abs(move)}</span> : <span className="dh-lb-move same"><Minus size={13} /></span>}
              {r.last && <span className="dh-lb-lastpt">+{r.last.points}</span>}
              <b className="dh-lb-total">{r.total}</b>
            </li>
          );
        })}
        {!rows?.length && <li className="dh-lb-empty">Nenhum participante ainda.</li>}
      </ol>
    </div>
  );
}
