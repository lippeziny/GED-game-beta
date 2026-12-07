import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Camera, ChevronRight, FlaskConical, FolderOpen, HelpCircle, Monitor, X } from 'lucide-react';
import AvatarPicker from '../components/AvatarPicker.jsx';
import CharacterIcon from '../components/Characters.jsx';
import { inviteUrl } from '../lib/format.js';
import { SandboxSetup } from './Sandbox.jsx';

function HowToPlay({ onClose }) {
  useEffect(() => { const esc = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc); }, [onClose]);
  return (
    <div className="dh-sheet-bg" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="dh-sheet" role="dialog" aria-modal="true" aria-label="Como jogar">
        <div className="dh-sheet-head"><h2>Como jogar</h2><button type="button" className="dh-x" onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>
        <ol className="dh-howto">
          <li><b>Entre na sala</b> com o PIN do professor (ou crie uma partida, se for o professor).</li>
          <li><b>Leia a situação-problema</b> com atenção: ela traz as pistas do documento que você vai procurar.</li>
          <li><b>Procure navegando pelas pastas</b> — não há busca. A organização é <b>Setor › Assunto › Tipo Documental</b> e os arquivos seguem o padrão <code>SETOR_TIPO_IDENTIFICADOR_REFERENCIA_DATA_STATUS.EXT</code>: use setor, tipo, identificador, referência, data e status para eliminar as cópias.</li>
          <li><b>Abra o documento certo</b> para marcar pontos. Quem acha primeiro ganha mais: 1º lugar vale 1000 pontos, 2º vale 900, e assim por diante.</li>
          <li><b>Cuidado com os erros:</b> cada documento errado aberto tira 50 pontos. Abrir o mesmo arquivo errado duas vezes só conta uma vez.</li>
          <li><b>Travou? Peça dica:</b> a Dica 1 tira 50 pontos, a Dica 2 tira 100, e a Dica final (mostra o nome do arquivo) tira 300 pontos da rodada.</li>
          <li><b>São até 10 rodadas.</b> Vence quem somar mais pontos; em empate, contam menos erros e menor tempo total.</li>
          <li><b>Todo jogador tem ícone:</b> escolha um dos personagens genéricos fixos ou uma foto — ele aparece no ranking e no rosto do bonequinho do pódio final.</li>
        </ol>
        <p className="dh-muted">O professor controla o início, a pausa e o avanço das rodadas, e pode bloquear entradas ou remover participantes.</p>
        <button type="button" className="dh-btn primary full" onClick={onClose}>Entendi, vamos jogar</button>
      </section>
    </div>
  );
}

const PIN_ERRORS = ['not_found', 'full', 'locked', 'started', 'finished'];
const NICK_ERRORS = ['nick', 'duplicate'];

export default function Home({ connected, presetCode, onClearPreset, onCreate, onJoin, onCreateSandbox, error }) {
  const [code, setCode] = useState(presetCode || '');
  const [nick, setNick] = useState(() => { try { return localStorage.getItem('drive-hunt-ged.nick') || ''; } catch { return ''; } });
  const [avatar, setAvatar] = useState(() => { try { return localStorage.getItem('drive-hunt-ged.avatar') || 'icon:raposa'; } catch { return 'icon:raposa'; } });
  // Código padrão da sala (apresentação): vem de /api/config (PIN_FIXO/STANDARD_ROOM_CODE
  // do servidor; padrão 123456). Quem entra primeiro com ele vira o host.
  const [standard, setStandard] = useState({ code: '123456', publicUrl: '' });
  useEffect(() => {
    let alive = true;
    fetch('/api/config').then((r) => (r.ok ? r.json() : null)).then((cfg) => {
      if (!alive || !cfg) return;
      setStandard({ code: cfg.standardCode || '', publicUrl: cfg.publicUrl || '' });
    }).catch(() => { /* mantém o padrão 123456 */ });
    return () => { alive = false; };
  }, []);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [sandbox, setSandbox] = useState(false);
  const [help, setHelp] = useState(false);
  // PIN fixo escolhido pelo professor neste aparelho: toda partida criada aqui
  // reusará o mesmo PIN (e o mesmo QR Code). O servidor pode impor outro via
  // PIN_FIXO — nesse caso o PIN da sala criada é o do servidor.
  const [pinFixoOn, setPinFixoOn] = useState(() => { try { return Boolean(localStorage.getItem('drive-hunt-ged.fixedPin')); } catch { return false; } });
  const [pinFixo, setPinFixo] = useState(() => { try { return localStorage.getItem('drive-hunt-ged.fixedPin') || ''; } catch { return ''; } });
  const [createErr, setCreateErr] = useState('');
  const pinRef = useRef(null); const nickRef = useRef(null);
  const fromLink = Boolean(presetCode) && code === presetCode;

  useEffect(() => { setCode(presetCode || ''); }, [presetCode]);
  useEffect(() => { (fromLink || code.length === 6 ? nickRef : pinRef).current?.focus(); }, [fromLink]); // eslint-disable-line react-hooks/exhaustive-deps

  const pinErr = error && PIN_ERRORS.includes(error.code) ? error.msg : '';
  const nickErr = error && NICK_ERRORS.includes(error.code) ? error.msg : '';
  const otherErr = error && !pinErr && !nickErr ? error.msg : '';
  const ready = code.length === 6 && nick.trim().length >= 2;
  const hint = !connected ? 'Conectando ao servidor…' : code.length !== 6 ? 'Digite o PIN de 6 dígitos' : nick.trim().length < 2 ? 'Escolha um apelido' : '';

  const submit = async (e) => {
    e.preventDefault(); if (!ready || !connected || busy) return; setBusy(true);
    try { localStorage.setItem('drive-hunt-ged.nick', nick.trim()); } catch { /* ignore */ }
    await onJoin(code, nick.trim(), avatar || undefined); setBusy(false);
  };
  // Sou o primeiro neste código padrão: entro e viro o apresentador da sala.
  const enterStandard = async () => {
    if (!standard.code || !connected || busy) return;
    setBusy(true);
    try { localStorage.setItem('drive-hunt-ged.nick', nick.trim() || 'Apresentador'); } catch { /* ignore */ }
    await onJoin(standard.code, nick.trim() || 'Apresentador', avatar || undefined); setBusy(false);
  };
  const create = async () => {
    if (pinFixoOn) {
      if (!/^\d{6}$/.test(pinFixo)) { setCreateErr('Digite um PIN fixo de 6 dígitos para criar a sala.'); return; }
      try { localStorage.setItem('drive-hunt-ged.fixedPin', pinFixo); } catch { /* ignore */ }
    } else {
      try { localStorage.removeItem('drive-hunt-ged.fixedPin'); } catch { /* ignore */ }
    }
    setCreateErr('');
    setCreating(true); await onCreate(pinFixoOn ? pinFixo : null); setCreating(false);
  };

  return (
    <main className="dh-entry">
      <div className="dh-entry-brand"><span className="dh-hero-ico"><FolderOpen size={30} /></span><h1>Drive Hunt GED</h1><p>Ache o documento certo antes de todo mundo.</p></div>

      <form className="dh-entry-card" onSubmit={submit} noValidate>
        {fromLink ? (
          <div className="dh-roomchip"><span>Sala <b>{code}</b></span><button type="button" onClick={() => { onClearPreset(); setCode(''); setTimeout(() => pinRef.current?.focus(), 0); }}>Trocar</button></div>
        ) : (
          <div className="dh-field">
            <label htmlFor="pin">PIN da sala</label>
            <input id="pin" ref={pinRef} className={`dh-input pin ${pinErr ? 'bad' : ''}`} inputMode="numeric" autoComplete="off" maxLength={6} placeholder="000000" value={code} aria-invalid={Boolean(pinErr)} aria-describedby={pinErr ? 'pin-err' : undefined}
              onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(v); if (v.length === 6) nickRef.current?.focus(); }} />
            {pinErr && <p id="pin-err" className="dh-error" role="alert">{pinErr}</p>}
          </div>
        )}
        {fromLink && pinErr && <p className="dh-error" role="alert">{pinErr}</p>}
        <div className="dh-nickrow">
          <div className="dh-field">
            <span className="sr" id="foto-lbl">Ícone de perfil (obrigatório)</span>
            <button type="button" className={`dh-avbtn ${avatar ? 'has' : ''}`} onClick={() => setPicking(true)} aria-labelledby="foto-lbl" aria-haspopup="dialog" title="Escolher ícone (obrigatório)">
              {avatar?.startsWith('icon:') ? <CharacterIcon id={avatar.slice(5)} size={52} /> : avatar ? <img src={avatar} alt="Seu ícone" /> : <CharacterIcon id="raposa" size={52} />}<span className="cam"><Camera size={13} aria-hidden="true" /></span>
            </button>
          </div>
        <div className="dh-field">
          <label htmlFor="nick">Seu apelido</label>
          <input id="nick" ref={nickRef} className={`dh-input ${nickErr ? 'bad' : ''}`} maxLength={20} autoComplete="nickname" placeholder="Ex.: Maria" value={nick} aria-invalid={Boolean(nickErr)} aria-describedby={nickErr ? 'nick-err' : undefined} onChange={(e) => setNick(e.target.value)} />
          {nickErr && <p id="nick-err" className="dh-error" role="alert">{nickErr}</p>}
        </div>
        </div>
        <p className="dh-hint left">Todo jogador tem um ícone: escolha um personagem (ou uma foto) — ele aparece no ranking e no pódio. <button type="button" className="dh-linkbtn" onClick={() => setPicking(true)}>Trocar ícone</button></p>
        {otherErr && <p className="dh-error" role="alert">{otherErr}</p>}
        <button className="dh-btn primary big full" type="submit" disabled={!ready || !connected || busy}>{busy ? 'Entrando…' : 'Entrar no jogo'} <ChevronRight size={20} /></button>
        <p className="dh-hint" aria-live="polite">{hint}</p>
      </form>

      {standard.code && (
        <section className="dh-standard" aria-label="Código padrão da sala">
          <div className="dh-standard-txt">
            <span className="dh-tag">Código padrão da apresentação</span>
            <h2>PIN {standard.code}</h2>
            <p>Quem abrir este QR/link <b>primeiro vira o apresentador</b> da sala; todo mundo que entrar depois vira jogador com o mesmo código. Para apresentar: abra primeiro no computador do projetor e toque no botão abaixo.</p>
            <button type="button" className="dh-btn primary" onClick={enterStandard} disabled={!connected || busy}><Monitor size={17} aria-hidden="true" /> Sou o primeiro: entrar como apresentador</button>
          </div>
          <div className="dh-standard-qr">
            <QRCodeSVG value={inviteUrl(standard.code, standard.publicUrl)} size={136} level="M" marginSize={1} />
            <small>QR da sala — sempre o mesmo</small>
          </div>
        </section>
      )}

      <div className="dh-or"><span>é professor?</span></div>
      <button type="button" className="dh-btn ghost full" onClick={create} disabled={!connected || creating}><Monitor size={18} aria-hidden="true" /> {creating ? 'Criando…' : 'Criar partida'}</button>
      <section className="dh-pinfixed" aria-label="PIN fixo da sala">
        <label className="dh-pinfixed-row"><input type="checkbox" checked={pinFixoOn} onChange={(e) => { setPinFixoOn(e.target.checked); setCreateErr(''); }} /> <span><b>Usar PIN fixo</b><small>Mesmo PIN (e mesmo QR Code) em toda partida criada neste aparelho</small></span></label>
        {pinFixoOn && (
          <div className="dh-pinfixed-field">
            <input className="dh-input pin" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="123456" value={pinFixo} aria-label="PIN fixo de 6 dígitos" onChange={(e) => { setPinFixo(e.target.value.replace(/\D/g, '').slice(0, 6)); setCreateErr(''); }} />
            {createErr && <p className="dh-error" role="alert">{createErr}</p>}
            <p className="dh-hint left">Dica para a sala de aula: projete/imprima o QR Code uma vez só — ele não muda. Se o servidor tiver `PIN_FIXO` configurado, esse PIN vale sobre o deste campo.</p>
          </div>
        )}
      </section>
      <button type="button" className="dh-btn ghost full" onClick={() => setSandbox(true)} disabled={!connected}><FlaskConical size={18} aria-hidden="true" /> Modo teste com bots</button>
      <button type="button" className="dh-btn ghost full" onClick={() => setHelp(true)}><HelpCircle size={18} aria-hidden="true" /> Como jogar</button>
      {help && <HowToPlay onClose={() => setHelp(false)} />}
      {sandbox && <SandboxSetup connected={connected} onCreate={onCreateSandbox} onClose={() => setSandbox(false)} />}
      {picking && <AvatarPicker onClose={() => setPicking(false)} onPick={(url) => { setAvatar(url); try { localStorage.setItem('drive-hunt-ged.avatar', url); } catch { /* ignore */ } setPicking(false); }} />}
    </main>
  );
}
