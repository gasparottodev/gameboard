// Núcleo do jogo: lógica pura, sem DOM. Coordenadas lógicas 1600x900.
// Pronto para N jogadores: cada lâmina (mão/mouse) pertence a um jogador.

export const W = 1600;
export const H = 900;

export const CONFIG = {
  gravity: 1350,          // px/s²
  sliceSpeed: 1100,       // px/s mínimos para cortar
  maxSampleGap: 0.2,      // s: intervalo maior que isso não forma segmento
  maxJump: 500,           // px: salto maior que isso num único passo é descartado
  comboWindow: 0.35,      // s entre cortes para manter o combo
  comboMin: 3,
  fruitPoints: 10,
  comboBonusPerFruit: 10,
  bombPenalty: 30,
};

export const FRUIT_TYPES = ['laranja', 'melancia', 'maca', 'kiwi', 'uva', 'coco', 'limao', 'pessego'];

// Gerador pseudoaleatório com semente (mulberry32), para testes reproduzíveis.
export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Converte um ponto normalizado da câmera (0..1) para coordenadas lógicas,
// espelhando no eixo x e considerando o vídeo em "cover" na tela 16:9.
export function mapHandPoint(lm, videoW, videoH) {
  const scale = Math.max(W / videoW, H / videoH);
  const dw = videoW * scale, dh = videoH * scale;
  const ox = (W - dw) / 2, oy = (H - dh) / 2;
  return { x: ox + (1 - lm.x) * dw, y: oy + lm.y * dh };
}

// Distância de um ponto (px,py) ao segmento (ax,ay)-(bx,by).
export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t - px, cy = ay + dy * t - py;
  return Math.sqrt(cx * cx + cy * cy);
}

export function createGame(opts = {}) {
  const {
    players = 1,
    duration = 60,
    seed = Date.now(),
    spawn = true,
  } = opts;
  const rand = rng(seed);
  let nextId = 1;

  const g = {
    phase: 'playing',
    duration,
    timeLeft: duration,
    time: 0,
    objects: [],
    players: Array.from({ length: players }, (_, i) => ({
      index: i, score: 0, sliced: 0, bombs: 0, bestCombo: 0,
    })),
    blades: new Map(), // id -> { player, last:{x,y,t}, speed, combo:{count,lastT,points} }
    spawnTimer: 0.6,

    addObject(o) {
      const obj = {
        id: nextId++, kind: 'fruit', r: 55, type: 'laranja', rot: 0,
        spin: (rand() - 0.5) * 6, sliced: false, frozen: false, ...o,
      };
      g.objects.push(obj);
      return obj;
    },

    update(dt, inputs) {
      const events = [];
      if (g.phase !== 'playing') return events;
      g.time += dt;
      g.timeLeft = Math.max(0, g.timeLeft - dt);

      if (spawn) spawnStep(dt, events);
      moveObjects(dt);
      handleBlades(inputs, events);
      flushCombos(events);

      if (g.timeLeft <= 0) {
        g.phase = 'over';
        for (const b of g.blades.values()) finishCombo(b, events);
        events.push({ type: 'end' });
      }
      return events;
    },
  };

  // Dificuldade sobe com o tempo: mais objetos por onda e mais bombas.
  function spawnStep(dt, events) {
    g.spawnTimer -= dt;
    if (g.spawnTimer > 0) return;
    const p = 1 - g.timeLeft / g.duration; // 0..1
    g.spawnTimer = 1.5 - p * 0.65 + rand() * 0.4;
    const count = 1 + Math.floor(rand() * (2 + p * 3));
    const bombChance = 0.08 + p * 0.12;
    for (let i = 0; i < count; i++) {
      const x = 250 + rand() * (W - 500);
      const isBomb = i > 0 || count === 1 ? rand() < bombChance : false;
      const o = g.addObject({
        kind: isBomb ? 'bomb' : 'fruit',
        type: isBomb ? 'bomb' : FRUIT_TYPES[Math.floor(rand() * FRUIT_TYPES.length)],
        x,
        y: H + 70,
        vx: (W / 2 - x) * (0.25 + rand() * 0.4) + (rand() - 0.5) * 120,
        vy: -(1180 + rand() * 380),
        r: isBomb ? 52 : 50 + rand() * 18,
        delay: i * 0.12,
      });
      events.push({ type: 'spawn', obj: o });
    }
  }

  function moveObjects(dt) {
    for (const o of g.objects) {
      if (o.frozen) continue;
      if (o.delay > 0) { o.delay -= dt; continue; }
      o.vy += CONFIG.gravity * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += o.spin * dt;
    }
    g.objects = g.objects.filter((o) => !o.sliced && !(o.vy > 0 && o.y - o.r > H + 20));
  }

  function handleBlades(inputs, events) {
    const seen = new Set();
    for (const inp of inputs) {
      seen.add(inp.id);
      let b = g.blades.get(inp.id);
      if (!b) {
        b = { id: inp.id, player: inp.player ?? 0, last: null, speed: 0, combo: { count: 0, lastT: 0 } };
        g.blades.set(inp.id, b);
      }
      const cur = { x: inp.x, y: inp.y, t: inp.t };
      const last = b.last;
      if (last && cur.t > last.t) {
        const dtS = cur.t - last.t;
        const dist = Math.hypot(cur.x - last.x, cur.y - last.y);
        b.speed = dist / dtS;
        if (dtS <= CONFIG.maxSampleGap && dist <= CONFIG.maxJump && b.speed >= CONFIG.sliceSpeed) {
          cutAlong(b, last, cur, events);
        }
        b.last = cur;
      } else if (!last) {
        b.last = cur;
        b.speed = 0;
      }
    }
    // Lâmina que sumiu: encerra combo e esquece a posição (evita teletransporte).
    for (const [id, b] of g.blades) {
      if (!seen.has(id)) {
        finishCombo(b, events);
        g.blades.delete(id);
      }
    }
  }

  function cutAlong(b, a, c, events) {
    const pl = g.players[b.player] ?? g.players[0];
    for (const o of g.objects) {
      if (o.sliced || o.delay > 0) continue;
      if (segDist(o.x, o.y, a.x, a.y, c.x, c.y) > o.r) continue;
      o.sliced = true;
      const angle = Math.atan2(c.y - a.y, c.x - a.x);
      if (o.kind === 'bomb') {
        pl.score = Math.max(0, pl.score - CONFIG.bombPenalty);
        pl.bombs++;
        b.combo = { count: 0, lastT: 0 };
        events.push({ type: 'bomb', obj: o, player: pl.index, angle, penalty: CONFIG.bombPenalty });
      } else {
        pl.score += CONFIG.fruitPoints;
        pl.sliced++;
        const cb = b.combo;
        cb.count = cb.count && c.t - cb.lastT <= CONFIG.comboWindow ? cb.count + 1 : 1;
        cb.lastT = c.t;
        cb.gameT = g.time;
        cb.x = o.x; cb.y = o.y;
        events.push({ type: 'slice', obj: o, player: pl.index, angle, points: CONFIG.fruitPoints, comboCount: cb.count });
      }
    }
  }

  function flushCombos(events) {
    for (const b of g.blades.values()) {
      if (b.combo.count && g.time - b.combo.gameT > CONFIG.comboWindow) finishCombo(b, events);
    }
  }

  function finishCombo(b, events) {
    const cb = b.combo;
    if (cb.count >= CONFIG.comboMin) {
      const pl = g.players[b.player] ?? g.players[0];
      const bonus = cb.count * CONFIG.comboBonusPerFruit;
      pl.score += bonus;
      pl.bestCombo = Math.max(pl.bestCombo, cb.count);
      events.push({ type: 'combo', player: pl.index, count: cb.count, bonus, x: cb.x, y: cb.y });
    }
    b.combo = { count: 0, lastT: 0 };
  }

  return g;
}

// Botão acionado por "pairar" a mão em cima. Também aceita clique (fire()).
export class HoverButton {
  constructor(x, y, r, holdSecs = 1.0) {
    Object.assign(this, { x, y, r, holdSecs, progress: 0 });
  }
  update(dt, points) {
    const over = points.some((p) => Math.hypot(p.x - this.x, p.y - this.y) <= this.r);
    this.hover = over;
    this.progress = over ? this.progress + dt / this.holdSecs : Math.max(0, this.progress - dt * 2);
    if (this.progress >= 1) { this.progress = 0; return true; }
    return false;
  }
  contains(x, y) { return Math.hypot(x - this.x, y - this.y) <= this.r; }
}
