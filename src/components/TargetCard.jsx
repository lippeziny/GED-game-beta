import { FileGlyph, fileColor } from '../lib/files.jsx';
import { fmtBytes, fmtDateShort } from '../lib/format.js';

// Cartão do desafio: metadados visuais, situação-problema e pistas (nunca o nome antes do fim).
export default function TargetCard({ challenge, level, total, chips, fileName }) {
  const f = challenge.file;
  return (
    <section className={`dh-tcard ${chips ? 'with-chips' : ''}`} style={{ '--tc': fileColor(f.e) }} aria-label="Documento-alvo">
      <div className="dh-tcard-top">
        <FileGlyph ext={f.e} size={46} />
        <div className="dh-tmeta"><b>{fmtDateShort(f.md)} · {f.mt}</b><span>{fmtBytes(f.s)}</span></div>
        <span className="dh-lvl">Nível {level}/{total}</span>
      </div>
      <div className="dh-case-copy">
        <span className="dh-case-kicker">Situação-problema</span>
        <h2 className="dh-tdesc">{challenge.situation || challenge.description}</h2>
        {challenge.clues && <p className="dh-case-clues">{challenge.clues}</p>}
      </div>
      {fileName && <code className="dh-tfile">{fileName}</code>}
      {fileName && challenge.path?.length > 1 && <p className="dh-tpath" aria-label="Onde o documento estava"><b>Onde estava:</b> {challenge.path.slice(1).join(' › ')}</p>}
      {chips && <div className="dh-chips3">{chips}</div>}
    </section>
  );
}
