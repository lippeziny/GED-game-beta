import { useEffect, useState } from 'react';
import { BarChart3, Bot, ExternalLink, FlaskConical, Minus, Plus, Smartphone, Trash2, X } from 'lucide-react';

const SPEEDS = [0.5, 1, 2, 4, 8];
const MIX_LABELS = { equilibrada: 'Equilibrada', turma: 'Turma comum', experts: 'Só especialistas', iniciantes: 'Só iniciantes', caos: 'Caótica' };

export const playerLink = (code) => `${window.location.origin}${window.location.pathname}?as=jogador#/entrar/${code}`;

function Sheet({ title, onClose, children, wide }) {
  useEffect(() => { const esc = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onClose]);
  return (
    <div className="dh-sheet-bg" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`dh-sheet ${wide ? 'dh-sheet-wide' : ''}`}>
        <div className="dh-sheet-head"><h2>{title}</h2><button type="button" className="dh-x" onClick={onClose} aria-label="Fechar"><X size={16} /></button></div>
        {children}
      </div>
    </div>
  );
}

function Stepper({ value, set, min, max, step = 1, label }) {
  return (
    <div className="dh-stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => set(Math.max(min, value - step))} disabled={value <= min} aria-label={`Diminuir ${label}`}><Minus size={16} /></button>
      <b aria-live="polite">{value}</b>
      <button type="button" onClick={() => set(Math.min(max, value + step))} disabled={value >= max} aria-label={`Aumentar ${label}`}><Plus size={16} /></button>
    </div>
  );
}

function SpeedPick({ value, set }) {
  return (
    <div className="dh-seg" role="radiogroup" aria-label="Velocidade dos bots">
      {SPEEDS.map((s) => <button key={s} type="button" role="radio" aria-checked={value === s} className={value === s ? 'on' : ''} onClick={() => set(s)}>{s}×</button>)}
    </div>
  );
}

// Tela de criação do sandbox (aberta pela tela inicial).
export function SandboxSetup({ connected, onCreate, onClose }) {
  const [bots, setBots] = useState(8);
  const [speed, setSpeed] = useState(1);
  const [mix, setMix] = useState('equilibrada');
  const [auto, setAuto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(false);
  const create = async () => { setBusy(true); const r = await onCreate({ bots, speed, mix, autoAdvance: auto }); setBusy(false); if (r?.ok) onClose(); };
  if (report) return <SimReport onClose={() => setReport(false)} defaults={{ bots, mix }} />;
  return (
    <Sheet title="Modo teste com bots" onClose={onClose}>
      <p className="dh-muted">Cria uma sala de teste com jogadores simulados. Você controla a partida como professor e vê o que cada bot está fazendo, sem precisar de ninguém de verdade.</p>
      <div className="dh-sbrow"><span>Quantidade de bots</span><Stepper value={bots} set={setBots} min={0} max={40} label="bots" /></div>
      <div className="dh-sbrow col"><span>Velocidade dos bots</span><SpeedPick value={speed} set={setSpeed} /></div>
      <div className="dh-sbrow col"><label htmlFor="sb-mix">Perfil dos bots</label>
        <select id="sb-mix" className="dh-input" value={mix} onChange={(e) => setMix(e.target.value)}>{Object.entries(MIX_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <button type="button" className={`dh-toggle ${auto ? 'on' : ''}`} aria-pressed={auto} onClick={() => setAuto((v) => !v)}>Avançar de nível sozinho<span>{auto ? 'Ligado' : 'Desligado'}</span></button>
      <button type="button" className="dh-btn primary big full" disabled={!connected || busy} onClick={create}><FlaskConical size={18} /> {busy ? 'Criando…' : 'Criar sala de teste'}</button>
      <button type="button" className="dh-btn ghost full" onClick={() => setReport(true)}><BarChart3 size={18} /> Relatório de simulação (10 níveis em segundos)</button>
      <small className="dh-muted">Dica: depois de criar, outras pessoas também podem entrar pelo PIN e jogar junto com os bots.</small>
    </Sheet>
  );
}

// Relatório: roda uma partida inteira com bots no servidor (relógio virtual) e mostra tempos, erros e dificuldade por nível.
export function SimReport({ onClose, defaults = {} }) {
  const [bots, setBots] = useState(defaults.bots || 12);
  const [mix, setMix] = useState(defaults.mix || 'turma');
  const [seed, setSeed] = useState(1);
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  useEffect(() => {
    let alive = true; setState({ loading: true, data: null, error: '' });
    fetch(`/api/sandbox/simulacao?bots=${Math.max(1, bots)}&seed=${seed}&mix=${mix}`).then(async (r) => ({ r, d: await r.json().catch(() => ({})) }))
      .then(({ r, d }) => { if (alive) setState(r.ok && d.levels ? { loading: false, data: d, error: '' } : { loading: false, data: null, error: d.error || 'Não foi possível simular agora.' }); })
      .catch(() => { if (alive) setState({ loading: false, data: null, error: 'Sem conexão com o servidor.' }); });
    return () => { alive = false; };
  }, [bots, mix, seed]);
  const d = state.data;
  return (
    <Sheet title="Relatório de simulação" onClose={onClose} wide>
      <div className="dh-simctl">
        <div className="dh-sbrow"><span>Bots</span><Stepper value={bots} set={setBots} min={1} max={40} step={1} label="bots" /></div>
        <div className="dh-sbrow"><span>Sorteio</span><Stepper value={seed} set={setSeed} min={1} max={999} label="sorteio" /></div>
        <select className="dh-input" aria-label="Perfil dos bots" value={mix} onChange={(e) => setMix(e.target.value)}>{Object.entries(MIX_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      {state.loading && <p className="dh-muted center">Simulando os 10 níveis…</p>}
      {state.error && <p className="dh-error" role="alert">{state.error}</p>}
      {d && (
        <>
          <p className="dh-muted">{d.bots} bots jogaram os 10 níveis ({d.virtualMinutes} min de jogo simulados). Cada barra mostra o tempo médio frente ao limite da rodada.</p>
          <div className="dh-scroll"><table className="dh-table">
            <thead><tr><th>Nível</th><th>Arquivos</th><th>Pastas</th><th>Acharam</th><th>Média</th><th>Mais lento</th><th>Erros</th><th>Tempo / limite</th></tr></thead>
            <tbody>{d.levels.map((l) => (
              <tr key={l.level}><td><b>{l.level}</b> <small>{l.title}</small></td><td>{l.files}</td><td>{l.folders}</td><td className={l.found < l.of ? 'warn' : ''}>{l.found}/{l.of}</td><td>{l.avgSec}s</td><td>{l.maxSec}s</td><td>{l.avgErrors}</td>
                <td><div className="dh-bar" title={`média ${l.avgSec}s de ${l.limitSec}s`}><i style={{ width: `${Math.min(100, (l.avgSec / l.limitSec) * 100)}%` }} /><s style={{ left: `${Math.min(100, (l.maxSec / l.limitSec) * 100)}%` }} /></div></td></tr>))}</tbody>
          </table></div>
          <h3 className="dh-h3">Por perfil de jogador</h3>
          <div className="dh-scroll"><table className="dh-table"><thead><tr><th>Perfil</th><th>Bots</th><th>Pontos médios</th><th>Acertos</th><th>Erros</th></tr></thead>
            <tbody>{d.skills.map((s) => <tr key={s.skill}><td>{s.label}</td><td>{s.bots}</td><td>{s.avgPoints}</td><td>{s.solveRate}%</td><td>{s.avgErrors}</td></tr>)}</tbody></table></div>
          <h3 className="dh-h3">Top 5</h3>
          <ol className="dh-top5">{d.standings.slice(0, 5).map((s) => <li key={s.pos}><b>{s.pos}º</b> {s.nick} <small>{s.skill}</small><span>{s.total} pts</span></li>)}</ol>
          <small className="dh-muted">Os bots conhecem o caminho e só “hesitam” de forma simulada: os tempos servem para comparar níveis e perfis, não como previsão exata de uma turma real.</small>
        </>
      )}
    </Sheet>
  );
}

const SITUATION = { reading: 'lendo o alvo', navigating: 'navegando', opening: 'abrindo arquivo', found: 'achou', lost: 'desistiu', idle: 'aguardando' };

// Painel do professor em salas de teste: situação de cada bot, controles e pré-visualização como jogador.
export function SandboxDock({ v, game }) {
  const sb = v.sandbox;
  const [open, setOpen] = useState(true);
  const [preview, setPreview] = useState(false);
  const act = (a, arg) => game.sandboxAction(a, arg);
  if (!sb) return null;
  const link = playerLink(v.code);
  return (
    <aside className="dh-dock" aria-label="Painel do modo teste">
      <button type="button" className="dh-dock-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <FlaskConical size={18} /><strong>Modo teste</strong><span>{sb.bots.length} bot{sb.bots.length === 1 ? '' : 's'} · {sb.speed}×</span><em>{open ? 'Recolher' : 'Abrir'}</em>
      </button>
      {open && (
        <div className="dh-dock-body">
          <div className="dh-dock-ctl">
            <div className="dh-sbrow col"><span>Velocidade dos bots</span><SpeedPick value={sb.speed} set={(s) => act('speed', { value: s })} /></div>
            <div className="dh-row left">
              <button type="button" className="dh-btn ghost" onClick={() => act('add', { n: 1 })}><Plus size={16} /> 1 bot</button>
              <button type="button" className="dh-btn ghost" onClick={() => act('add', { n: 5 })}><Plus size={16} /> 5 bots</button>
              <button type="button" className="dh-btn ghost" disabled={!sb.bots.length} onClick={() => act('clear')}><Trash2 size={16} /> Remover bots</button>
            </div>
            <button type="button" className={`dh-toggle ${sb.autoAdvance ? 'on' : ''}`} aria-pressed={sb.autoAdvance} onClick={() => act('auto', { value: !sb.autoAdvance })}>Avançar de nível sozinho<span>{sb.autoAdvance ? 'Ligado' : 'Desligado'}</span></button>
            <div className="dh-row left">
              <button type="button" className={`dh-btn ghost ${preview ? 'on' : ''}`} onClick={() => setPreview((p) => !p)}><Smartphone size={16} /> {preview ? 'Fechar tela do jogador' : 'Ver como jogador'}</button>
              <a className="dh-btn ghost" href={link} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Jogar em outra aba</a>
            </div>
          </div>
          {preview && <div className="dh-phone"><iframe title="Tela do jogador" src={link} /></div>}
          <ul className="dh-botlist">
            {sb.bots.map((b) => (
              <li key={b.id} className={b.status}>
                <Bot size={16} aria-hidden="true" /><strong>{b.nick}</strong><small>{b.skillLabel}</small>
                <span className="st">{SITUATION[b.status] || b.statusLabel}{b.wrong ? ` · ${b.wrong} erro${b.wrong > 1 ? 's' : ''}` : ''}</span>
                <code className="where" title={b.location.join(' › ')}>{b.location.length > 1 ? b.location.slice(1).join(' › ') : b.location.length ? 'Empresa' : '—'}</code>
                <b>{b.total}</b>
              </li>
            ))}
            {!sb.bots.length && <li className="empty">Nenhum bot na sala. Adicione acima.</li>}
          </ul>
        </div>
      )}
    </aside>
  );
}
