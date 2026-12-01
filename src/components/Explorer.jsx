import { memo, useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List, ArrowUpDown } from 'lucide-react';
import { FileGlyph, FolderGlyph, sortItems } from '../lib/files.jsx';
import { fmtBytes, fmtDateShort } from '../lib/format.js';

const SORTS = [['name', 'Nome'], ['size', 'Tamanho'], ['ext', 'Extensão']];

// Árvore lateral (somente telas largas): abre/fecha diretórios sem redesenhar o restante.
const TreeNav = memo(function TreeNav({ node, path, depth, onGo, activeSet, current }) {
  const [open, setOpen] = useState(depth === 0);
  const folders = useMemo(() => (node.c || []).filter((c) => !c.id), [node]);
  const onPath = activeSet.has(node);
  useEffect(() => { if (onPath) setOpen(true); }, [onPath]);
  return (
    <li role="none">
      <div className={`dh-tn ${current === node ? 'on' : ''}`} style={{ paddingLeft: 2 + depth * 14 }}>
        {folders.length ? <button type="button" className="dh-tn-tog" aria-label={`${open ? 'Recolher' : 'Expandir'} ${node.n}`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button> : <span className="dh-tn-tog" />}
        <button type="button" className="dh-tn-name" onClick={() => onGo([...path, node])} aria-current={current === node ? 'true' : undefined}><FolderGlyph size={20} /><span>{node.n}</span></button>
      </div>
      {open && folders.length > 0 && <ul role="group" className="dh-tn-list">{folders.map((f) => <TreeNav key={f.n} node={f} path={[...path, node]} depth={depth + 1} onGo={onGo} activeSet={activeSet} current={current} />)}</ul>}
    </li>
  );
});

export default function Explorer({ root, onOpenFile, disabled, side, selectedId }) {
  const [stack, setStack] = useState([root]);
  const [view, setView] = useState('list');
  const [sortKey, setSortKey] = useState('name');
  const [dir, setDir] = useState('asc');
  const [menu, setMenu] = useState(false);
  useEffect(() => { setStack([root]); }, [root]);
  const current = stack[stack.length - 1];
  const items = useMemo(() => sortItems(current.c || [], sortKey, dir), [current, sortKey, dir]);
  const activeSet = useMemo(() => new Set(stack), [stack]);
  const goto = (next) => setStack(next.length ? next : [root]);
  const open = (it) => { if (disabled) return; if (it.id) onOpenFile(it, stack); else goto([...stack, it]); };

  return (
    <div className={`dh-explorer ${side ? 'has-side' : ''}`}>
      <aside className="dh-nav" aria-label="Estrutura de pastas"><ul role="tree"><TreeNav node={root} path={[]} depth={0} activeSet={activeSet} current={current} onGo={goto} /></ul></aside>
      <section className="dh-files">
        <div className="dh-xhead">
          <button type="button" className="dh-roundbtn" disabled={stack.length < 2} onClick={() => goto(stack.slice(0, -1))} aria-label="Voltar para a pasta anterior"><ChevronLeft size={20} /></button>
          <div className="dh-xtitle">
            <h2>{current.n}</h2>
            {stack.length > 1 && <nav className="dh-xcrumbs" aria-label="Caminho atual">
              {stack.map((n, i) => (
                <span key={i} className="dh-crumb">{i > 0 && <ChevronRight size={11} aria-hidden="true" />}
                  <button type="button" aria-current={i === stack.length - 1 ? 'page' : undefined} onClick={() => i < stack.length - 1 && goto(stack.slice(0, i + 1))}>{n.n}</button></span>
              ))}
            </nav>}
          </div>
          <div className="dh-menu-wrap">
            <button type="button" className="dh-roundbtn" onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-haspopup="menu" aria-label="Classificar"><ArrowUpDown size={18} /></button>
            {menu && (
              <div className="dh-menu" role="menu">
                {SORTS.map(([k, l]) => <button key={k} role="menuitemradio" aria-checked={sortKey === k} type="button" onClick={() => setSortKey(k)}>{sortKey === k ? <Check size={14} /> : <i />}{l}</button>)}
                <hr />
                {[['asc', 'Crescente'], ['desc', 'Decrescente']].map(([k, l]) => <button key={k} role="menuitemradio" aria-checked={dir === k} type="button" onClick={() => { setDir(k); setMenu(false); }}>{dir === k ? <Check size={14} /> : <i />}{l}</button>)}
              </div>
            )}
          </div>
          <button type="button" className="dh-roundbtn" onClick={() => setView((v) => (v === 'list' ? 'grid' : 'list'))} aria-label={view === 'list' ? 'Ver em grade' : 'Ver em lista'}>{view === 'list' ? <LayoutGrid size={18} /> : <List size={18} />}</button>
        </div>
        <div className={`dh-items ${view}`} role="list" aria-live="polite">
          {items.map((it) => (
            <button type="button" role="listitem" key={it.id || `d-${it.n}`} className={`dh-item ${it.id ? '' : 'folder'} ${selectedId && selectedId === it.id ? 'sel' : ''}`} onClick={() => open(it)} disabled={disabled} title={it.n}>
              <span className="dh-ico">{it.id ? <FileGlyph ext={it.e} size={view === 'grid' ? 52 : 42} /> : <FolderGlyph size={view === 'grid' ? 52 : 42} />}</span>
              <span className="dh-nm"><strong>{it.n}</strong><small>{it.id ? `${fmtDateShort(it.md)} | ${fmtBytes(it.s)}` : `${(it.c || []).length} itens`}</small></span>
              {!it.id && <ChevronRight className="dh-go" size={18} aria-hidden="true" />}
            </button>
          ))}
          {!items.length && <p className="dh-empty">Esta pasta está vazia.</p>}
        </div>
      </section>
      {side}
    </div>
  );
}
