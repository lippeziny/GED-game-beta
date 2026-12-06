// Animação de encerramento (pódio) em HTML5 Canvas — 100% procedural, sem
// vídeos/imagens externas e sem custo no servidor: o backend só envia a
// classificação oficial (standings) e cada navegador desenha a cena com
// requestAnimationFrame, FPS e partículas limitados.
import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { drawCharacter, hashSeed, rr } from './characters.js';
import { ParticleSystem } from './particles.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const easeInOut = (v) => { const c = clamp01(v); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
// "Spring" de entrada (overshoot curto, como Easing.spring do Remotion): entra
// com leve ultrapassagem — reservado a este momento raro de comemoração.
const springOut = (v) => { const c = clamp01(v); const s = 1.70158; return 1 + (s + 1) * Math.pow(c - 1, 3) + s * Math.pow(c - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;
// interpolate(): mesmo espírito do Remotion — mapeia o tempo (frames→segundos
// aqui) entre marcos da timeline, sempre com clamp nas pontas.
function interpolate(t, input, output, easing = easeOut) {
  return lerp(output[0], output[1], easing(clamp01((t - input[0]) / (input[1] - input[0]))));
}
// Roteiro da cena (segundos): apresentação → revelação → multidão → festa → zoom.
const TIMELINE = {
  podium: [0, 1.6],
  reveal: [1.9, 4.2],
  crowd: [4.2, 7],
  party: [7, 10],
  zoom: [10, 12],
};
const frac = (v) => v - Math.floor(v);

function avatarOf(row) {
  const av = row?.av || '';
  if (typeof av === 'string' && av.startsWith('icon:')) return { iconId: av.slice(5) };
  return { photo: Boolean(av) };
}

function drawPodiumBlock(ctx, cx, baseY, bw, height, place, S, alpha) {
  const metals = {
    1: ['#ffe9a8', '#ffc93c', '#c99000', '#8a5f00'],
    2: ['#ffffff', '#c3cad6', '#8b93a7', '#5d6575'],
    3: ['#ffc79b', '#e08a4c', '#a85f2c', '#6f3c18'],
  }[place] || ['#ddd', '#aaa', '#777', '#555'];
  const topY = baseY - height;
  const dx = 14 * S; const dy = -10 * S;
  ctx.save();
  ctx.globalAlpha = alpha;
  // face lateral (profundidade)
  ctx.beginPath();
  ctx.moveTo(cx + bw / 2, topY); ctx.lineTo(cx + bw / 2 + dx, topY + dy);
  ctx.lineTo(cx + bw / 2 + dx, baseY + dy); ctx.lineTo(cx + bw / 2, baseY);
  ctx.closePath();
  ctx.fillStyle = metals[3]; ctx.fill();
  // topo
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2, topY); ctx.lineTo(cx - bw / 2 + dx, topY + dy);
  ctx.lineTo(cx + bw / 2 + dx, topY + dy); ctx.lineTo(cx + bw / 2, topY);
  ctx.closePath();
  ctx.fillStyle = metals[0]; ctx.fill();
  // face frontal com gradiente de volume
  const g = ctx.createLinearGradient(cx - bw / 2, topY, cx + bw / 2, baseY);
  g.addColorStop(0, metals[1]); g.addColorStop(0.55, metals[0]); g.addColorStop(1, metals[2]);
  rr(ctx, cx - bw / 2, topY, bw, baseY - topY, 6 * S);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = Math.max(1, 1.4 * S); ctx.stroke();
  // número em destaque
  const numSize = Math.min(52 * S, height * 0.52);
  ctx.font = `950 ${numSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillText(String(place), cx, topY + height * 0.58 + 2 * S);
  ctx.fillStyle = 'rgba(30,20,5,.82)';
  ctx.fillText(String(place), cx, topY + height * 0.58);
  ctx.restore();
  return topY;
}

export default function PodiumShow({ rows = [], code = '' }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const imagesRef = useRef(new Map());
  const particlesRef = useRef(null);
  if (!particlesRef.current) particlesRef.current = new ParticleSystem({ maxConfetti: 110, maxFireworks: 5 });
  const startRef = useRef(0);
  const [nonce, setNonce] = useState(0);
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  const sig = useMemo(() => rows.map((r) => `${r.id}:${r.av || ''}`).join('|'), [rows]);

  // Carrega as fotos dos jogadores (uma vez por jogador; erro = rosto genérico).
  useEffect(() => {
    const map = imagesRef.current;
    for (const row of rowsRef.current) {
      const { photo } = avatarOf(row);
      if (!photo || !code || map.has(row.id)) continue;
      const img = new Image();
      img.src = `/api/avatar/${code}/${row.id}?v=${row.av}`;
      map.set(row.id, img);
    }
  }, [sig, code]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const canvas = canvasRef.current; const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const particles = particlesRef.current;
    particles.reset();
    startRef.current = performance.now();
    const size = { w: wrap.clientWidth || 960, h: wrap.clientHeight || 540, dpr: 1 };
    const applySize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, rect.width < 640 ? 1.5 : 1.75, reduced ? 1.25 : 1.75);
      size.w = Math.max(280, rect.width); size.h = Math.max(220, rect.height); size.dpr = dpr;
      canvas.width = Math.round(size.w * dpr); canvas.height = Math.round(size.h * dpr);
    };
    applySize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(applySize) : null;
    ro?.observe(wrap);

    let raf = 0; let last = performance.now(); let lastDraw = 0; let nextFirework = 1.3;
    const frameInterval = reduced ? 1000 / 16 : 1000 / 30;
    const startAt = startRef.current;

    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < frameInterval) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; lastDraw = now;
      const t = (now - startAt) / 1000;
      const { w, h, dpr } = size;
      const S = Math.max(0.46, Math.min(1.28, Math.min(w / 920, h / 540)));
      const motion = reduced ? 0.35 : 1;
      const all = rowsRef.current || [];
      const winners = all.slice(0, 3);
      const crowd = all.slice(3);
      const landscape = w >= h * 1.02;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // câmera: aproxima suavemente o pódio nos últimos 2 s do roteiro
      const zoom = interpolate(t, TIMELINE.zoom, [1, 1.14], easeInOut);
      const podiumBaseY0 = h * (landscape ? 0.82 : 0.64);
      if (zoom !== 1) {
        ctx.translate(w / 2, podiumBaseY0 - 110 * S);
        ctx.scale(zoom, zoom);
        ctx.translate(-w / 2, -(podiumBaseY0 - 110 * S));
      }

      // ---------- fundo: arena, holofotes, estrelas e bandeirolas ----------
      const sky = ctx.createLinearGradient(0, -60, 0, h + 60);
      sky.addColorStop(0, '#191038'); sky.addColorStop(0.55, '#2d2270'); sky.addColorStop(0.82, '#4a2f8f'); sky.addColorStop(1, '#171126');
      ctx.fillStyle = sky;
      ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
      for (let i = 0; i < 70; i += 1) {
        const sx = frac(Math.sin(i * 12.9898) * 43758.5453) * w;
        const sy = frac(Math.sin(i * 78.233) * 12543.21) * h * 0.5;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i));
        ctx.fillStyle = `rgba(255,255,255,${0.5 * tw})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      // holofotes girando de leve
      for (const [fx, dir] of [[0.16, 1], [0.84, -1]]) {
        const sway = Math.sin(t * 0.6 + fx * 9) * w * 0.05 * dir;
        const grad = ctx.createLinearGradient(w * fx, 0, w * fx + sway, podiumBaseY0);
        grad.addColorStop(0, 'rgba(255,240,180,.20)'); grad.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w * fx - 6 * S, -4);
        ctx.lineTo(w * fx + 6 * S, -4);
        ctx.lineTo(w * fx + sway + w * 0.17, podiumBaseY0);
        ctx.lineTo(w * fx + sway - w * 0.17, podiumBaseY0);
        ctx.closePath(); ctx.fill();
      }
      // bandeirolas no topo
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4;
      for (const y0 of [10, 26]) {
        ctx.beginPath(); ctx.moveTo(-10, y0); ctx.quadraticCurveTo(w / 2, y0 + 42 * S, w + 10, y0); ctx.stroke();
        const cols = ['#ffc93c', '#ff5d8f', '#39d0d8', '#5cff9d', '#ff8a3d'];
        for (let i = 0; i < 26; i += 1) {
          const p = (i + 0.5) / 26;
          const bx = p * w;
          const by = y0 + Math.sin(p * Math.PI) * 30 * S * 0.7 + Math.sin(t * 2 + i) * 1.2;
          ctx.fillStyle = cols[i % cols.length];
          ctx.beginPath();
          ctx.moveTo(bx - 8 * S, by); ctx.lineTo(bx + 8 * S, by); ctx.lineTo(bx, by + 13 * S);
          ctx.closePath(); ctx.fill();
        }
      }
      // brilho do chão sob o pódio
      const pool = ctx.createRadialGradient(w / 2, podiumBaseY0, 20, w / 2, podiumBaseY0, w * 0.46);
      pool.addColorStop(0, 'rgba(255,205,80,.20)'); pool.addColorStop(1, 'rgba(255,205,80,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(w / 2, podiumBaseY0 + 16 * S, w * 0.46, 44 * S, 0, 0, Math.PI * 2); ctx.fill();

      // título
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const titleSize = Math.max(24, 38 * S);
      const tg = ctx.createLinearGradient(0, 30 * S, 0, 78 * S);
      tg.addColorStop(0, '#fff3c4'); tg.addColorStop(0.55, '#ffc93c'); tg.addColorStop(1, '#e09c00');
      ctx.font = `950 ${titleSize}px system-ui, -apple-system, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      ctx.fillStyle = tg;
      ctx.fillText('PÓDIO FINAL', w / 2, 58 * S);
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.font = `800 ${Math.max(11, 14 * S)}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,.72)';
      ctx.fillText('D R I V E   H U N T   G E D', w / 2, 58 * S + titleSize * 0.72);

      // fogos (fundo, atrás do pódio)
      if (t > nextFirework && (t < TIMELINE.party[1] + 1 || Math.random() < dt * 0.3)) {
        particles.launchFirework(w, h);
        if (Math.random() < 0.4) particles.launchFirework(w, h);
        nextFirework = t + (reduced ? 2.4 : 0.85 + Math.random() * 0.8);
      }
      particles.update(dt, w, h);
      particles.drawFireworks(ctx);

      // ---------- pódio ----------
      const podIn = interpolate(t, TIMELINE.podium, [0, 1], easeOut);
      const baseY = lerp(podiumBaseY0 + 70 * S, podiumBaseY0, podIn);
      const bw = Math.min(w * 0.26, 215 * S);
      const heights = { 1: 132 * S, 2: 94 * S, 3: 76 * S };
      const cxOf = (place) => w / 2 + (place === 1 ? 0 : place === 2 ? -bw * 1.04 : bw * 1.04);
      const tops = {};
      for (const place of [2, 3, 1]) tops[place] = drawPodiumBlock(ctx, cxOf(place), baseY, bw, heights[place], place, S, podIn);

      // ---------- vencedores ----------
      const champPos = { x: w / 2, y: baseY - heights[1] };
      const imgOf = (row) => imagesRef.current.get(row.id) || null;
      for (const row of winners) {
        const place = row.pos || winners.indexOf(row) + 1;
        const delay = TIMELINE.reveal[0] + (place === 3 ? 0 : place === 2 ? 0.55 : 1.05);
        const p = clamp01((t - delay) / 0.8);
        if (p <= 0) continue;
        const pe = springOut(p);
        const topY = tops[place];
        const feetY = lerp(topY + 150 * S, topY, Math.min(1, pe)) - Math.sin(Math.PI * clamp01(p)) * 44 * S;
        const charH = (place === 1 ? 162 : 144) * S;
        const seed = hashSeed(row.id || row.nick);
        const champExtra = place === 1 && t >= TIMELINE.party[0] ? Math.max(0, Math.sin((t % 2) * Math.PI)) * 24 * S * motion : 0;
        const jump = (Math.abs(Math.sin(t * (2.6 + seed) + seed * 30)) * (place === 1 ? 20 : 15) * S * motion + champExtra) * pe;
        drawCharacter(ctx, {
          x: cxOf(place), feetY: feetY - jump * 0, height: charH, t, seed,
          name: row.nick, nick: row.nick, iconId: avatarOf(row).iconId, avatarImg: imgOf(row),
          excited: pe, crown: place === 1 && p > 0.55, medal: place === 1 ? 'gold' : place === 2 ? 'silver' : 'bronze',
          alpha: clamp01(p * 1.6), jump: jump + Math.sin(Math.PI * clamp01(p)) * 44 * S * 0,
          labelPx: Math.max(13, 17 * S),
        });
        if (place === 1) { champPos.x = cxOf(place); champPos.y = feetY - charH; }
        if (place === 1 && t >= TIMELINE.crowd[1] - 0.5 && Math.random() < dt * 2.2) particles.glint(cxOf(place), feetY - charH * 0.95, S);
      }

      // ---------- multidão (demais jogadores) ----------
      if (crowd.length) {
        const areaTop = podiumBaseY0 + (landscape ? 30 : 44) * S;
        const areaBottom = h - 14 * S;
        const areaH = Math.max(60, areaBottom - areaTop);
        const colsByWidth = Math.max(3, Math.floor((w * 0.94) / (84 * S)));
        const cols = Math.min(16, Math.max(colsByWidth, Math.ceil(crowd.length / 4), Math.ceil(Math.sqrt(crowd.length) * 1.7)));
        const rowsN = Math.ceil(crowd.length / cols);
        const cellW = (w * 0.94) / cols;
        const cellH = areaH / Math.max(1, rowsN);
        const charH = Math.max(34, Math.min(cellH * 1.04, 104 * S, cellW * 1.5));
        crowd.forEach((row, idx) => {
          const rIdx = Math.floor(idx / cols);
          const inRow = Math.min(cols, crowd.length - rIdx * cols);
          const cIdx = idx % cols;
          const x = w / 2 + (cIdx - (inRow - 1) / 2) * cellW;
          const feetY = areaTop + rIdx * cellH + cellH - 4 * S;
          const delay = TIMELINE.crowd[0] + (idx % 12) * 0.07 + rIdx * 0.18;
          const p = clamp01((t - delay) / 0.55);
          if (p <= 0) return;
          const seed = hashSeed(row.id || row.nick);
          const jump = Math.abs(Math.sin(t * (3 + seed * 2) + seed * 44)) * 13 * S * motion * p;
          drawCharacter(ctx, {
            x, feetY: feetY + (1 - p) * 36 * S, height: charH, t, seed,
            name: row.nick, nick: row.nick, iconId: avatarOf(row).iconId, avatarImg: imgOf(row),
            excited: p, alpha: p, jump, labelPx: Math.max(9, Math.min(14, charH * 0.17)),
          });
        });
      } else if (!winners.length) {
        ctx.font = `800 ${Math.max(15, 20 * S)}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.fillText('Sem participantes nesta partida', w / 2, podiumBaseY0 + 30 * S);
      }

      particles.drawConfetti(ctx);
      particles.drawGlints(ctx, t);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
  }, [nonce, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const replay = () => {
    particlesRef.current.reset();
    startRef.current = performance.now();
    setNonce((n) => n + 1);
  };

  return (
    <div className="dh-podiumshow" ref={wrapRef}>
      <canvas ref={canvasRef} role="img" aria-label="Animação do pódio final com os vencedores e todos os participantes comemorando" />
      <button type="button" className="dh-btn ghost dh-podium-replay" onClick={replay}>
        <RotateCcw size={16} aria-hidden="true" /> Repetir animação
      </button>
    </div>
  );
}
