// Desenho no canvas: frutas procedurais, pedaços, suco, rastros, textos.
import { W, H } from './core.js';

export const FONT = '"Lilita One", "Arial Black", "Segoe UI Black", sans-serif';

// Cores de casca, polpa e suco de cada fruta (desenhadas em código).
const LOOK = {
  laranja:  { skin: ['#ffb347', '#f47b10'], flesh: '#ffc04d', ring: '#fff1c9', juice: '#ff9d1c' },
  melancia: { skin: ['#5fd068', '#1f7a35'], flesh: '#ff4d5e', ring: '#eaffd9', juice: '#ff3355', scale: 1.15 },
  maca:     { skin: ['#ff6b6b', '#c4142b'], flesh: '#fff3cf', ring: '#ffe7a8', juice: '#ffe9a0' },
  kiwi:     { skin: ['#b58b5a', '#6e4b26'], flesh: '#8fdc3c', ring: '#e8ffc4', juice: '#8fdc3c' },
  uva:      { skin: ['#b57cff', '#5b1fa8'], flesh: '#d9f28d', ring: '#f2ffd0', juice: '#a35cff' },
  coco:     { skin: ['#9a6a42', '#4f321b'], flesh: '#fffaf0', ring: '#ffffff', juice: '#f4f1e8' },
  limao:    { skin: ['#e9ff6b', '#8fc420'], flesh: '#f4ffb0', ring: '#ffffff', juice: '#e5ff6b' },
  pessego:  { skin: ['#ffc2a0', '#ff6f61'], flesh: '#ffd27a', ring: '#ffeec2', juice: '#ffb36b' },
};

const sprites = new Map();
function sprite(type, r, part) {
  const key = type + part + Math.round(r);
  if (sprites.has(key)) return sprites.get(key);
  const pad = 14, s = Math.ceil(r * 2 + pad * 2);
  const c = document.createElement('canvas'); c.width = c.height = s;
  const x = c.getContext('2d');
  x.translate(s / 2, s / 2);
  part === 'skin' ? drawSkin(x, type, r) : drawFlesh(x, type, r);
  sprites.set(key, c);
  return c;
}

function ball(x, r, c0, c1) {
  const g = x.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
}

function shine(x, r) {
  x.fillStyle = 'rgba(255,255,255,0.45)';
  x.beginPath(); x.ellipse(-r * 0.35, -r * 0.45, r * 0.28, r * 0.15, -0.6, 0, Math.PI * 2); x.fill();
}

function leaf(x, r, color = '#3fbf4a') {
  x.fillStyle = '#5a3a1a'; x.fillRect(-3, -r - 12, 6, 16);
  x.fillStyle = color;
  x.beginPath(); x.ellipse(14, -r - 6, 16, 7, -0.5, 0, Math.PI * 2); x.fill();
}

function drawSkin(x, type, r) {
  if (type === 'bomb') return drawBomb(x, r);
  const L = LOOK[type];
  x.lineWidth = 5; x.strokeStyle = 'rgba(30,10,30,0.55)';
  if (type === 'uva') {
    const pts = [[0, -0.45], [-0.45, -0.2], [0.45, -0.2], [-0.25, 0.25], [0.25, 0.25], [0, 0.62], [0, 0]];
    for (const [px, py] of pts) {
      x.save(); x.translate(px * r, py * r); ball(x, r * 0.42, L.skin[0], L.skin[1]); x.stroke(); shine(x, r * 0.42); x.restore();
    }
    leaf(x, r * 0.8, '#58c94a');
    return;
  }
  if (type === 'limao') { x.save(); x.scale(1.15, 0.9); }
  ball(x, r, L.skin[0], L.skin[1]);
  x.stroke();
  if (type === 'melancia') {
    x.save(); x.clip(); x.strokeStyle = 'rgba(15,70,25,0.8)'; x.lineWidth = r * 0.14;
    for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(i * r * 0.42, 0, r * 0.12, r * 1.05, 0, 0, Math.PI * 2); x.stroke(); }
    x.restore();
  }
  if (type === 'laranja' || type === 'limao') {
    x.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = (i % 7) / 7 * r * 0.85; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, 2.5, 0, 7); x.fill(); }
  }
  if (type === 'kiwi' || type === 'coco') {
    x.strokeStyle = 'rgba(40,20,5,0.35)'; x.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const a = i * 0.9, d = r * (0.3 + (i % 5) * 0.15); x.beginPath(); x.moveTo(Math.cos(a) * d, Math.sin(a) * d); x.lineTo(Math.cos(a) * (d + 7), Math.sin(a) * (d + 7)); x.stroke(); }
  }
  if (type === 'coco') { x.fillStyle = '#2c1a0c'; for (const [a, b] of [[-0.2, -0.25], [0.2, -0.25], [0, 0.05]]) { x.beginPath(); x.arc(a * r, b * r, r * 0.09, 0, 7); x.fill(); } }
  if (type === 'pessego') { x.strokeStyle = 'rgba(180,50,50,0.35)'; x.lineWidth = 4; x.beginPath(); x.arc(r * 0.9, 0, r * 0.95, Math.PI * 0.75, Math.PI * 1.25); x.stroke(); }
  shine(x, r);
  if (type === 'limao') x.restore();
  if (type === 'maca' || type === 'laranja' || type === 'pessego') leaf(x, r);
}

function drawFlesh(x, type, r) {
  const L = LOOK[type];
  if (!L) return;
  ball(x, r, L.skin[0], L.skin[1]);
  x.fillStyle = L.ring; x.beginPath(); x.arc(0, 0, r * 0.9, 0, 7); x.fill();
  x.fillStyle = L.flesh; x.beginPath(); x.arc(0, 0, r * 0.8, 0, 7); x.fill();
  if (type === 'laranja' || type === 'limao') {
    x.strokeStyle = L.ring; x.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); x.stroke(); }
  }
  if (type === 'melancia' || type === 'kiwi') {
    x.fillStyle = type === 'kiwi' ? '#1d1d0f' : '#2a1010';
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, d = r * (type === 'kiwi' ? 0.35 : 0.5 + (i % 2) * 0.15); x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d, 3, 6, a, 0, 7); x.fill(); }
    if (type === 'kiwi') { x.fillStyle = '#f5ffd8'; x.beginPath(); x.arc(0, 0, r * 0.2, 0, 7); x.fill(); }
  }
  if (type === 'pessego') { x.fillStyle = '#a0522d'; x.beginPath(); x.ellipse(0, 0, r * 0.28, r * 0.38, 0, 0, 7); x.fill(); }
  if (type === 'maca') { x.fillStyle = '#3a2210'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 8, 0, 4, 8, 0, 0, 7); x.fill(); } }
}

function drawBomb(x, r) {
  ball(x, r, '#5b5f73', '#101018');
  x.lineWidth = 5; x.strokeStyle = '#ff3b4f'; x.stroke();
  x.fillStyle = '#2b2d3a'; x.fillRect(-r * 0.25, -r - 10, r * 0.5, 16);
  // caveira simples, para ficar claro que é perigo
  x.fillStyle = '#ffffff';
  x.beginPath(); x.arc(0, -r * 0.05, r * 0.38, 0, 7); x.fill();
  x.fillRect(-r * 0.2, r * 0.2, r * 0.4, r * 0.22);
  x.fillStyle = '#101018';
  for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 0.15, -r * 0.08, r * 0.1, 0, 7); x.fill(); }
  shine(x, r);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pieces = []; this.particles = []; this.stains = []; this.popups = [];
    this.trails = new Map();
    this.shake = 0; this.flash = 0;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const c = this.canvas;
    c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr);
    this.scale = Math.min(c.width / W, c.height / H);
    this.ox = (c.width - W * this.scale) / 2; this.oy = (c.height - H * this.scale) / 2;
    this.dpr = dpr;
  }

  toLogical(cx, cy) {
    return { x: (cx * this.dpr - this.ox) / this.scale, y: (cy * this.dpr - this.oy) / this.scale };
  }

  begin(video) {
    const x = this.ctx, c = this.canvas;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#120b26'; x.fillRect(0, 0, c.width, c.height);
    const sh = this.shake > 0 ? this.shake * 18 : 0;
    x.setTransform(this.scale, 0, 0, this.scale, this.ox + (Math.random() - 0.5) * sh, this.oy + (Math.random() - 0.5) * sh);
    if (video && video.readyState >= 2) {
      const vw = video.videoWidth, vh = video.videoHeight;
      const s = Math.max(W / vw, H / vh), dw = vw * s, dh = vh * s;
      x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
      x.translate(W, 0); x.scale(-1, 1); // espelho
      x.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
      x.restore();
      x.fillStyle = 'rgba(20,8,45,0.38)'; x.fillRect(0, 0, W, H);
    } else {
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#2a1260'); g.addColorStop(0.6, '#7a2b7a'); g.addColorStop(1, '#ff7a59');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(W / 2, H * 1.1); x.arc(W / 2, H * 1.1, H * 1.3, Math.PI + i * 0.26, Math.PI + i * 0.26 + 0.12); x.fill(); }
    }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,25,0.55)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.flash = Math.max(0, this.flash - dt * 2);
    for (const p of this.pieces) { p.vy += 1350 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; }
    this.pieces = this.pieces.filter((p) => p.y < H + 200);
    for (const p of this.particles) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const s of this.stains) s.life -= dt;
    this.stains = this.stains.filter((s) => s.life > 0);
    for (const p of this.popups) { p.life -= dt; p.y -= 60 * dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  sliceFx(o, angle) {
    const L = LOOK[o.type];
    const nx = -Math.sin(angle), ny = Math.cos(angle);
    for (const side of [-1, 1]) {
      this.pieces.push({ type: o.type, r: o.r, x: o.x, y: o.y, angle, side, rot: 0, spin: side * (2 + Math.random() * 2),
        vx: o.vx * 0.5 + nx * side * 220, vy: Math.min(o.vy, 0) * 0.3 + ny * side * 220 - 150 });
    }
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, sp = 150 + Math.random() * 600;
      this.particles.push({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 150, life: 0.4 + Math.random() * 0.5, size: 4 + Math.random() * 9, color: L.juice });
    }
    this.stains.push({ x: o.x, y: o.y, r: o.r * 1.4, color: L.juice, life: 2.5, seed: Math.random() * 10 });
  }

  bombFx(o) {
    this.shake = 1; this.flash = 1;
    for (let i = 0; i < 50; i++) {
      const a = Math.random() * Math.PI * 2, sp = 200 + Math.random() * 900;
      this.particles.push({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.6, size: 5 + Math.random() * 12, color: i % 3 ? '#ffb020' : '#ff3b2f' });
    }
  }

  popup(text, x, y, color = '#fff', size = 64, life = 1) {
    this.popups.push({ text, x, y, color, size, life, max: life });
  }

  // Rastros: guarda pontos recentes de cada lâmina e desenha uma fita.
  feedTrails(blades, now) {
    const ids = new Set();
    for (const b of blades) {
      ids.add(b.id);
      let tr = this.trails.get(b.id);
      if (!tr) { tr = { pts: [], hue: b.id.includes('Left') ? 190 : b.id.includes('Right') ? 330 : 50 }; this.trails.set(b.id, tr); }
      const last = tr.pts[tr.pts.length - 1];
      if (!last || last.x !== b.x || last.y !== b.y) tr.pts.push({ x: b.x, y: b.y, t: now });
      tr.alive = now;
    }
    for (const [id, tr] of this.trails) {
      tr.pts = tr.pts.filter((p) => now - p.t < 0.16);
      if (!ids.has(id) && now - tr.alive > 0.3) this.trails.delete(id);
      tr.present = ids.has(id);
    }
  }

  drawTrails() {
    const x = this.ctx;
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const tr of this.trails.values()) {
      const p = tr.pts;
      if (p.length > 1) {
        x.globalCompositeOperation = 'lighter';
        for (let i = 1; i < p.length; i++) {
          const k = i / p.length;
          x.strokeStyle = `hsla(${tr.hue},100%,60%,${0.35 * k})`; x.lineWidth = 34 * k;
          x.beginPath(); x.moveTo(p[i - 1].x, p[i - 1].y); x.lineTo(p[i].x, p[i].y); x.stroke();
          x.strokeStyle = `rgba(255,255,255,${0.95 * k})`; x.lineWidth = 12 * k;
          x.beginPath(); x.moveTo(p[i - 1].x, p[i - 1].y); x.lineTo(p[i].x, p[i].y); x.stroke();
        }
        x.globalCompositeOperation = 'source-over';
      }
      const h = p[p.length - 1];
      if (h && tr.present) {
        x.fillStyle = `hsla(${tr.hue},100%,70%,0.35)`; x.beginPath(); x.arc(h.x, h.y, 26, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(h.x, h.y, 10, 0, 7); x.fill();
      }
    }
    x.restore();
  }

  drawStains() {
    const x = this.ctx;
    for (const s of this.stains) {
      x.globalAlpha = Math.min(1, s.life) * 0.55; x.fillStyle = s.color;
      x.beginPath(); x.arc(s.x, s.y, s.r * 0.6, 0, 7); x.fill();
      for (let i = 0; i < 7; i++) { const a = s.seed + i * 0.9, d = s.r * (0.6 + (i % 3) * 0.25); x.beginPath(); x.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, s.r * 0.12, 0, 7); x.fill(); }
    }
    x.globalAlpha = 1;
  }

  drawObjects(objs) {
    const x = this.ctx;
    for (const o of objs) {
      if (o.delay > 0) continue;
      const scale = LOOK[o.type]?.scale || 1, r = o.r * scale;
      const sp = sprite(o.type, r, 'skin');
      x.save(); x.translate(o.x, o.y); x.rotate(o.rot);
      x.drawImage(sp, -sp.width / 2, -sp.height / 2);
      x.restore();
      if (o.kind === 'bomb') { // pavio aceso
        const fx = o.x + Math.sin(o.rot) * r, fy = o.y - Math.cos(o.rot) * r;
        x.fillStyle = Math.random() < 0.5 ? '#ffd23f' : '#ff6a00';
        x.beginPath(); x.arc(fx, fy, 8 + Math.random() * 8, 0, 7); x.fill();
      }
    }
  }

  drawPieces() {
    const x = this.ctx;
    for (const p of this.pieces) {
      const r = p.r * (LOOK[p.type]?.scale || 1);
      const skin = sprite(p.type, r, 'skin'), flesh = sprite(p.type, r, 'flesh');
      x.save(); x.translate(p.x, p.y); x.rotate(p.angle + p.rot);
      x.beginPath(); x.rect(-r - 20, p.side < 0 ? -r - 20 : 0, r * 2 + 40, r + 20); x.clip();
      x.rotate(-p.angle);
      x.drawImage(skin, -skin.width / 2, -skin.height / 2);
      x.drawImage(flesh, -flesh.width / 2, -flesh.height / 2);
      x.restore();
    }
  }

  drawParticles() {
    const x = this.ctx;
    for (const p of this.particles) { x.globalAlpha = Math.min(1, p.life * 2); x.fillStyle = p.color; x.beginPath(); x.arc(p.x, p.y, p.size, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }

  drawPopups() {
    for (const p of this.popups) {
      const k = p.life / p.max, pop = 1 + Math.max(0, (k - 0.85) * 3);
      this.text(p.text, p.x, p.y, p.size * pop, p.color, 'center', Math.min(1, k * 2));
    }
  }

  drawFlash() {
    if (this.flash <= 0) return;
    const x = this.ctx; x.fillStyle = `rgba(255,240,220,${this.flash * 0.7})`; x.fillRect(0, 0, W, H);
  }

  text(str, tx, ty, size, color = '#fff', align = 'center', alpha = 1, stroke = '#1b0a33') {
    const x = this.ctx;
    x.save(); x.globalAlpha = alpha;
    x.font = `${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = Math.max(6, size * 0.16); x.strokeStyle = stroke;
    if (stroke) x.strokeText(str, tx, ty); x.fillStyle = color; x.fillText(str, tx, ty);
    x.restore();
  }

  // Botão redondo acionado por mão parada em cima (com anel de progresso) ou clique.
  hoverButton(b, label, color = '#ffc93c') {
    const x = this.ctx, pulse = 1 + Math.sin(performance.now() / 300) * 0.03;
    x.save(); x.translate(b.x, b.y); x.scale(pulse, pulse);
    x.fillStyle = 'rgba(27,10,51,0.6)'; x.beginPath(); x.arc(0, 0, b.r + 18, 0, 7); x.fill();
    x.fillStyle = b.hover ? '#fff' : color; x.beginPath(); x.arc(0, 0, b.r, 0, 7); x.fill();
    x.lineWidth = 16; x.strokeStyle = '#ff4f7b'; x.lineCap = 'round';
    if (b.progress > 0) { x.beginPath(); x.arc(0, 0, b.r + 9, -Math.PI / 2, -Math.PI / 2 + b.progress * Math.PI * 2); x.stroke(); }
    x.restore();
    this.text(label, b.x, b.y + 4, 58, '#1b0a33', 'center', 1, null);
  }
}
