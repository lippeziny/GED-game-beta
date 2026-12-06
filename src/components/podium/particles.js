// Sistema de partículas do pódio: confetes contínuos, fogos de artifício,
// serpentinas e brilhos. Tudo limitado (máximos por sistema) para não pesar
// em celulares nem no serviço gratuito — roda 100% no navegador.

export const CONFETTI_COLORS = ['#ffc93c', '#ff5d8f', '#39d0d8', '#7b2ff7', '#5cff9d', '#ff8a3d', '#ffffff'];

const rand = (a, b) => a + Math.random() * (b - a);

export class ParticleSystem {
  constructor({ maxConfetti = 110, maxFireworks = 5 } = {}) {
    this.maxConfetti = maxConfetti;
    this.maxFireworks = maxFireworks;
    this.confetti = [];
    this.rockets = []; // fogos subindo
    this.sparks = []; // explosões
    this.streamers = [];
    this.glints = [];
  }

  reset() { this.confetti.length = 0; this.rockets.length = 0; this.sparks.length = 0; this.streamers.length = 0; this.glints.length = 0; }

  spawnConfetti(w, h, count = 1) {
    for (let i = 0; i < count && this.confetti.length < this.maxConfetti; i += 1) {
      this.confetti.push({
        x: rand(0, w), y: rand(-30, -4), vx: rand(-14, 14), vy: rand(38, 95),
        rot: rand(0, Math.PI * 2), vr: rand(-3.4, 3.4), w: rand(5, 9), h: rand(3, 6),
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        sway: rand(0, Math.PI * 2),
      });
    }
  }

  launchFirework(w, h) {
    if (this.rockets.length >= this.maxFireworks) return;
    const x = rand(w * 0.08, w * 0.92);
    this.rockets.push({
      x, y: h * rand(0.52, 0.62), targetY: h * rand(0.1, 0.34), vy: rand(-260, -190),
      hue: Math.floor(rand(0, 360)), trail: [],
    });
  }

  explode(x, y, hue) {
    const n = 26;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + rand(-0.1, 0.1);
      const sp = rand(45, 150);
      this.sparks.push({
        x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: rand(0.55, 0.95), hue: hue + rand(-18, 18), size: rand(1.4, 2.8),
      });
    }
    if (this.streamers.length < 60) {
      for (let i = 0; i < 8; i += 1) {
        this.streamers.push({
          x: x + rand(-16, 16), y, vx: rand(-70, 70), vy: rand(-165, -60),
          rot: rand(0, 6.28), vr: rand(-6, 6), len: rand(10, 20), hue: hue + rand(-30, 30),
        });
      }
    }
    if (this.sparks.length > 420) this.sparks.splice(0, this.sparks.length - 420);
  }

  glint(x, y, scale = 1) {
    if (this.glints.length < 40) this.glints.push({ x: x + rand(-24, 24), y: y + rand(-24, 24), life: 1, scale: rand(0.7, 1.3) * scale });
  }

  update(dt, w, h) {
    // confetes caindo com balanço lateral
    this.spawnConfetti(w, h, Math.random() < 0.5 ? 1 : 0);
    for (const c of this.confetti) {
      c.sway += dt * 2.4;
      c.x += (c.vx + Math.sin(c.sway) * 22) * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    }
    this.confetti = this.confetti.filter((c) => c.y < h + 24 && c.x > -30 && c.x < w + 30);
    // fogos subindo (com rastro) e explodindo no alvo
    for (const r of this.rockets) {
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 7) r.trail.shift();
      r.y += r.vy * dt; r.vy += 130 * dt;
    }
    const boom = this.rockets.filter((r) => r.y <= r.targetY || r.vy >= -40);
    for (const r of boom) this.explode(r.x, r.y, r.hue);
    if (boom.length) this.rockets = this.rockets.filter((r) => !boom.includes(r));
    // faíscas com gravidade e arrasto
    for (const s of this.sparks) {
      s.px = s.x; s.py = s.y;
      s.life -= s.decay * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vy += 62 * dt; s.vx *= (1 - 0.55 * dt); s.vy *= (1 - 0.18 * dt);
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    // serpentinas
    for (const s of this.streamers) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vy += 210 * dt; s.vx *= (1 - 1.1 * dt);
      s.rot += s.vr * dt;
    }
    this.streamers = this.streamers.filter((s) => s.y < h + 30);
    // brilhos piscando
    for (const g of this.glints) g.life -= dt * 1.7;
    this.glints = this.glints.filter((g) => g.life > 0);
  }

  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      const squish = Math.abs(Math.cos(c.rot * 1.7)) * 0.7 + 0.3;
      ctx.fillRect(-c.w / 2, (-c.h * squish) / 2, c.w, c.h * squish);
      ctx.restore();
    }
  }

  drawFireworks(ctx) {
    for (const r of this.rockets) {
      ctx.strokeStyle = 'hsla(48,100%,78%,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      r.trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineCap = 'round';
    for (const s of this.sparks) {
      ctx.strokeStyle = `hsla(${s.hue},100%,${62 + s.life * 18}%,${Math.max(0, s.life)})`;
      ctx.lineWidth = s.size;
      ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    ctx.lineWidth = 2;
    for (const s of this.streamers) {
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.rot);
      ctx.strokeStyle = `hsl(${s.hue},95%,68%)`;
      ctx.beginPath();
      ctx.moveTo(-s.len / 2, 0);
      ctx.quadraticCurveTo(0, Math.sin(s.rot * 3) * 3, s.len / 2, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawGlints(ctx, t = 0) {
    for (const g of this.glints) {
      const a = Math.max(0, Math.min(1, g.life));
      const r = 7 * g.scale * (0.6 + 0.4 * Math.sin(t * 9 + g.x));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g.x - r, g.y); ctx.lineTo(g.x + r, g.y);
      ctx.moveTo(g.x, g.y - r); ctx.lineTo(g.x, g.y + r);
      ctx.stroke();
      ctx.fillStyle = '#fff7d6';
      ctx.beginPath(); ctx.arc(g.x, g.y, r * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}
