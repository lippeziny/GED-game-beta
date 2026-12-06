// Personagens do pódio desenhados proceduralmente em Canvas (sem imagens).
// Corpo pequeno, cabeça grande, braços/pernas articulados, gradientes e
// sombras para dar volume "3D estilizado". O rosto é a foto/ícone do jogador.

export const BODY_COLORS = ['#6d5df0', '#268bd2', '#e21b3c', '#0fa47a', '#d89e00', '#7b2ff7', '#ff6b35', '#1363c9', '#c2188b', '#14996f'];
export const SKIN_TONES = ['#ffe0bd', '#ffd3a6', '#f2b183', '#d99a68', '#b97a4e', '#8a5a33'];

export function hashSeed(str = '') {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

// Desenha o rosto de um ícone genérico fixo dentro do círculo da cabeça.
const ICON_FACES = {
  raposa: { bg: '#f59a3c', ear: 'point', earColor: '#e87d2e' },
  gato: { bg: '#aeb6c6', ear: 'point', earColor: '#8b93a7' },
  panda: { bg: '#ffffff', ear: 'round', earColor: '#33333d' },
  robo: { bg: '#a8bdd2', ear: 'antenna', earColor: '#6b8299' },
  astronauta: { bg: '#ffdcba', ear: 'helmet', earColor: '#eef2f7' },
  pinguim: { bg: '#2b3a55', ear: 'none', earColor: '#2b3a55' },
  sapo: { bg: '#67c24a', ear: 'eyes', earColor: '#67c24a' },
  coruja: { bg: '#8a6bbf', ear: 'point', earColor: '#7c5cbf' },
  urso: { bg: '#a97c50', ear: 'round', earColor: '#a97c50' },
  dino: { bg: '#63b96f', ear: 'spikes', earColor: '#2f8f4e' },
  unicornio: { bg: '#fff7fb', ear: 'horn', earColor: '#ffc93c' },
  estrela: { bg: '#ffc93c', ear: 'none', earColor: '#ffc93c' },
};

export function drawIconFace(ctx, iconId, cx, cy, r) {
  const f = ICON_FACES[iconId] || { bg: '#ffd9a8', ear: 'none', earColor: '#ffd9a8' };
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = f.bg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // orelhas / acessórios atrás do rosto
  ctx.fillStyle = f.earColor;
  if (f.ear === 'point' || f.ear === 'horn') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.72, cy - r * 0.55); ctx.lineTo(cx - r * 0.55, cy - r * 1.05); ctx.lineTo(cx - r * 0.18, cy - r * 0.78); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.72, cy - r * 0.55); ctx.lineTo(cx + r * 0.55, cy - r * 1.05); ctx.lineTo(cx + r * 0.18, cy - r * 0.78); ctx.closePath(); ctx.fill();
    if (f.ear === 'horn') { ctx.beginPath(); ctx.moveTo(cx - r * 0.14, cy - r * 0.8); ctx.lineTo(cx, cy - r * 1.25); ctx.lineTo(cx + r * 0.14, cy - r * 0.8); ctx.closePath(); ctx.fill(); }
  } else if (f.ear === 'round') {
    ctx.beginPath(); ctx.arc(cx - r * 0.68, cy - r * 0.68, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.68, cy - r * 0.68, r * 0.34, 0, Math.PI * 2); ctx.fill();
  } else if (f.ear === 'spikes') {
    for (const dx of [-0.45, 0, 0.45]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * r - r * 0.14, cy - r * 0.82); ctx.lineTo(cx + dx * r, cy - r * 1.12); ctx.lineTo(cx + dx * r + r * 0.14, cy - r * 0.82); ctx.closePath(); ctx.fill();
    }
  } else if (f.ear === 'antenna') {
    ctx.strokeStyle = f.earColor; ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.95); ctx.lineTo(cx, cy - r * 1.3); ctx.stroke();
    ctx.fillStyle = '#39d0d8'; ctx.beginPath(); ctx.arc(cx, cy - r * 1.38, r * 0.18, 0, Math.PI * 2); ctx.fill();
  }
  if (f.ear === 'helmet') { ctx.strokeStyle = '#b9c4d4'; ctx.lineWidth = r * 0.22; ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2); ctx.stroke(); }
  if (f.ear === 'eyes') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - r * 0.42, cy - r * 0.62, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.42, cy - r * 0.62, r * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  // focinho claro (panda/rap inc. ficam fofinhos)
  if (iconId === 'panda' || iconId === 'raposa') {
    ctx.fillStyle = iconId === 'panda' ? '#33333d' : '#fff3e0';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.38, r * (iconId === 'panda' ? 0.55 : 0.5), r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  }
  // olhos, nariz/boca e bochechas
  ctx.fillStyle = '#2b2540';
  if (iconId !== 'panda') {
    ctx.beginPath(); ctx.arc(cx - r * 0.34, cy - r * 0.08, r * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.34, cy - r * 0.08, r * 0.11, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(cx - r * 0.36, cy - r * 0.12, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.36, cy - r * 0.12, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - r * 0.36, cy - r * 0.12, r * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.36, cy - r * 0.12, r * 0.08, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2b2540'; ctx.lineWidth = Math.max(1, r * 0.09); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.22, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#ff9db1';
  ctx.beginPath(); ctx.arc(cx - r * 0.52, cy + r * 0.28, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.52, cy + r * 0.28, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFacePhoto(ctx, img, cx, cy, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const iw = img.naturalWidth || img.width; const ih = img.naturalHeight || img.height;
  const side = Math.min(iw, ih);
  ctx.drawImage(img, (iw - side) / 2, (ih - side) / 2, side, side, cx - r, cy - r, r * 2, r * 2);
  // brilho de volume no topo da cabeça
  const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r * 0.4);
  g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

function drawLabel(ctx, text, cx, topY, fontPx, maxW) {
  const font = `800 ${fontPx}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.font = font;
  let label = String(text || '');
  while (label.length > 3 && ctx.measureText(label).width > maxW) label = `${label.slice(0, -2)}…`;
  const tw = ctx.measureText(label).width;
  const padX = fontPx * 0.55; const h = fontPx * 1.55;
  const w = tw + padX * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  rr(ctx, cx - w / 2, topY - h, w, h, h / 2);
  ctx.fillStyle = 'rgba(18,14,38,.82)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, topY - h / 2 + 1);
  ctx.restore();
  return h;
}

function drawCrown(ctx, cx, cy, w, bounce) {
  const h = w * 0.48;
  ctx.save();
  ctx.translate(cx, cy - bounce);
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, '#ffe27a'); g.addColorStop(0.6, '#ffc93c'); g.addColorStop(1, '#d89e00');
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(-w / 2, -h * 0.55);
  ctx.lineTo(-w * 0.28, -h * 0.18);
  ctx.lineTo(-w * 0.08, -h * 0.85);
  ctx.lineTo(w * 0.14, -h * 0.18);
  ctx.lineTo(w * 0.3, -h * 0.7);
  ctx.lineTo(w / 2, -h * 0.45);
  ctx.lineTo(w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(146,90,0,.65)'; ctx.lineWidth = Math.max(1, w * 0.04); ctx.stroke();
  ctx.fillStyle = '#e5484d';
  ctx.beginPath(); ctx.arc(0, -h * 0.22, w * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMedal(ctx, cx, cy, r, kind) {
  const colors = { gold: ['#ffe27a', '#d89e00', '#ffe9a8'], silver: ['#f2f4f8', '#9aa5b5', '#ffffff'], bronze: ['#f3b98a', '#b06a35', '#ffc79b'] }[kind] || ['#ffe27a', '#d89e00', '#ffe9a8'];
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r);
  g.addColorStop(0, colors[2]); g.addColorStop(0.45, colors[0]); g.addColorStop(1, colors[1]);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.stroke();
}

// opts: { x, feetY, height, t, seed, colorIndex, name, avatarImg, iconId, nick,
//         excited (0..1), crown, medal, alpha, labelPx, jump }
export function drawCharacter(ctx, opts) {
  const { x, feetY, t = 0, alpha = 1 } = opts;
  const h = opts.height;
  const u = h / 100;
  const seed = opts.seed ?? hashSeed(opts.nick || opts.name || '');
  const color = BODY_COLORS[(opts.colorIndex ?? Math.floor(seed * 997)) % BODY_COLORS.length];
  const skin = SKIN_TONES[Math.floor(seed * 997) % SKIN_TONES.length];
  const excited = opts.excited ?? 1;
  const jump = opts.jump ?? 0;
  const phase = t * (5.2 + seed * 1.6) + seed * 40;
  const swing = Math.sin(phase) * excited;
  const bob = Math.abs(Math.sin(phase)) * 2.2 * u * excited;

  const groundY = feetY;
  const feet = groundY - jump;
  const legLen = 16 * u;
  const hipY = feet - legLen + bob * 0.4;
  const bodyH = 30 * u; const bodyW = 36 * u;
  const bodyTop = hipY - bodyH;
  const headR = 20 * u;
  const headCY = bodyTop - headR + 3 * u - bob * 0.3;

  ctx.save();
  ctx.globalAlpha = alpha;

  // sombra projetada no chão (encolhe quando pula)
  ctx.fillStyle = `rgba(10,6,30,${0.32 - Math.min(0.16, jump / (70 * u))})`;
  ellipse(ctx, x, groundY + 2 * u, (22 - jump / (14 * u)) * u, 6 * u);

  // squash & stretch: estica no salto, achata no pouso (ancorado nos pés)
  const stretch = excited * Math.min(0.13, Math.abs(jump) / (280 * u));
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(1 - stretch * 0.55, 1 + stretch);
  ctx.translate(-x, -groundY);

  // pernas articuladas + sapatos
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const hipX = x + s * 9 * u;
    const fX = hipX + (s === -1 ? -swing : swing) * 5 * u;
    const fY = feet + 1 * u;
    ctx.strokeStyle = shade(color, -46);
    ctx.lineWidth = 8 * u;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(fX, fY - 2 * u); ctx.stroke();
    ctx.fillStyle = '#2b2540';
    ellipse(ctx, fX + s * 2 * u, fY, 7 * u, 4 * u);
  }

  // corpo com gradiente (volume)
  const bg = ctx.createLinearGradient(x - bodyW / 2, bodyTop, x + bodyW / 2, hipY);
  bg.addColorStop(0, shade(color, 42)); bg.addColorStop(0.55, color); bg.addColorStop(1, shade(color, -38));
  rr(ctx, x - bodyW / 2, bodyTop, bodyW, bodyH + 4 * u, 12 * u);
  ctx.fillStyle = bg; ctx.fill();
  // barriga clara
  ctx.fillStyle = 'rgba(255,255,255,.20)';
  ellipse(ctx, x, hipY - bodyH * 0.32, bodyW * 0.26, bodyH * 0.3);

  // medalha no peito
  if (opts.medal) {
    ctx.strokeStyle = opts.medal === 'gold' ? '#d89e00' : opts.medal === 'silver' ? '#8b93a7' : '#b06a35';
    ctx.lineWidth = 3.4 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 8 * u, bodyTop + 2 * u); ctx.lineTo(x, bodyTop + 15 * u); ctx.lineTo(x + 8 * u, bodyTop + 2 * u); ctx.stroke();
    drawMedal(ctx, x, bodyTop + 18 * u, 7.5 * u, opts.medal);
  }

  // braços articulados (levantados e acenando quando comemora)
  for (const s of [-1, 1]) {
    const shX = x + s * (bodyW / 2 - 1 * u);
    const shY = bodyTop + 7 * u;
    const wave = Math.sin(phase + (s > 0 ? 0.7 : 2.6)) * 3 * u * excited;
    const hx = shX + s * (9 + excited * 4) * u;
    const hy = shY + (1 - excited) * 14 * u - excited * 15 * u + wave;
    ctx.strokeStyle = shade(color, 18);
    ctx.lineWidth = 7.5 * u;
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(hx, hy, 5 * u, 0, Math.PI * 2); ctx.fill();
  }

  // cabeça grande com gradiente de pele
  const hg = ctx.createRadialGradient(x - headR * 0.35, headCY - headR * 0.4, headR * 0.2, x, headCY, headR * 1.15);
  hg.addColorStop(0, shade(skin, 26)); hg.addColorStop(1, shade(skin, -22));
  ctx.beginPath(); ctx.arc(x, headCY, headR, 0, Math.PI * 2);
  ctx.fillStyle = hg; ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,20,.18)'; ctx.lineWidth = Math.max(1, u); ctx.stroke();

  const faceR = headR - 2.5 * u;
  if (opts.avatarImg && opts.avatarImg.complete && (opts.avatarImg.naturalWidth || opts.avatarImg.width)) {
    drawFacePhoto(ctx, opts.avatarImg, x, headCY, faceR);
  } else if (opts.iconId) {
    drawIconFace(ctx, opts.iconId, x, headCY, faceR);
  } else {
    // rosto genérico (fallback): olhos, sorriso e bochechas
    ctx.fillStyle = '#2b2540';
    ctx.beginPath(); ctx.arc(x - headR * 0.36, headCY - headR * 0.08, headR * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + headR * 0.36, headCY - headR * 0.08, headR * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2b2540'; ctx.lineWidth = Math.max(1, headR * 0.1); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, headCY + headR * 0.16, headR * 0.34, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,150,.55)';
    ctx.beginPath(); ctx.arc(x - headR * 0.56, headCY + headR * 0.3, headR * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + headR * 0.56, headCY + headR * 0.3, headR * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(43,37,64,.75)';
    ctx.font = `800 ${headR * 0.62}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(opts.nick || '?').trim().charAt(0).toUpperCase() || '?', x, headCY + headR * 0.52);
  }

  // coroa do campeão
  if (opts.crown) {
    const bounce = Math.abs(Math.sin(t * 3.1 + seed * 8)) * 3.5 * u;
    drawCrown(ctx, x + headR * 0.18, headCY - headR * 1.02, headR * 1.25, bounce);
  }

  ctx.restore(); // desfaz squash & stretch
  ctx.restore(); // desfaz alpha global

  // etiqueta flutuante com o nome (acompanha o salto, sem sobrepor a cabeça)
  if (opts.name) {
    const fontPx = opts.labelPx || Math.max(10, h * 0.145);
    const labelTop = (headCY - headR) - jump * 0 - 6 * u - (opts.crown ? headR * 0.55 : 0);
    drawLabel(ctx, opts.name, x, labelTop, fontPx, Math.max(64, h * 1.5));
  }
}

