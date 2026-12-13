import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, W, H, HoverButton, mapHandPoint } from '../src/core.js';

const noSpawn = { spawn: false };

function fruitAt(g, x, y, kind = 'fruit') {
  const o = g.addObject({ kind, x, y, vx: 0, vy: 0, r: 60, type: 'laranja' });
  o.frozen = true; // sem gravidade, para testes de corte
  return o;
}

// Simula uma lâmina indo de (x1,y1) a (x2,y2) em `secs` segundos, em passos.
function swipe(g, id, x1, y1, x2, y2, secs, t0 = g.time, steps = 6, player = 0) {
  const ev = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps, t = t0 + secs * k;
    ev.push(...g.update(1 / 60, [{ id, player, x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k, t }]));
  }
  return ev;
}

test('partida termina após a duração', () => {
  const g = createGame({ duration: 60, ...noSpawn });
  let ended = false;
  for (let i = 0; i < 60 * 61; i++) for (const e of g.update(1 / 60, [])) if (e.type === 'end') ended = true;
  assert.equal(ended, true);
  assert.equal(g.phase, 'over');
  assert.equal(g.timeLeft, 0);
});

test('lançamento e queda: objetos sobem e depois saem por baixo', () => {
  const g = createGame({ duration: 60, seed: 3 });
  let maxObjs = 0, minY = Infinity;
  for (let i = 0; i < 60 * 4; i++) {
    g.update(1 / 60, []);
    maxObjs = Math.max(maxObjs, g.objects.length);
    for (const o of g.objects) minY = Math.min(minY, o.y);
  }
  assert.ok(maxObjs > 0, 'deveria lançar objetos');
  assert.ok(minY < H * 0.6, 'deveria subir até a parte de cima');
  const g2 = createGame({ duration: 60, ...noSpawn });
  g2.addObject({ kind: 'fruit', x: 800, y: H + 50, vx: 0, vy: -1500, r: 50, type: 'kiwi' });
  for (let i = 0; i < 60 * 5; i++) g2.update(1 / 60, []);
  assert.equal(g2.objects.length, 0, 'objeto que caiu deve sumir');
});

test('corte rápido soma 10 pontos', () => {
  const g = createGame(noSpawn);
  fruitAt(g, 800, 450);
  const ev = swipe(g, 'a', 500, 450, 1100, 450, 0.2);
  assert.ok(ev.some((e) => e.type === 'slice'));
  assert.equal(g.players[0].score, 10);
  assert.equal(g.objects.filter((o) => !o.sliced).length, 0);
});

test('movimento lento não corta', () => {
  const g = createGame(noSpawn);
  fruitAt(g, 800, 450);
  swipe(g, 'a', 700, 450, 900, 450, 2.0, g.time, 60);
  assert.equal(g.players[0].score, 0);
});

test('sem teletransporte: sumir e reaparecer não corta', () => {
  const g = createGame(noSpawn);
  fruitAt(g, 800, 450);
  g.update(1 / 60, [{ id: 'a', player: 0, x: 300, y: 450, t: 1 }]);
  g.update(1 / 60, []); // mão sumiu
  g.update(1 / 60, [{ id: 'a', player: 0, x: 1300, y: 450, t: 1.05 }]);
  assert.equal(g.players[0].score, 0);
  // salto enorme com intervalo grande também não corta
  g.update(1 / 60, [{ id: 'b', player: 0, x: 300, y: 450, t: 2 }]);
  g.update(1 / 60, [{ id: 'b', player: 0, x: 1300, y: 450, t: 2.5 }]);
  assert.equal(g.players[0].score, 0);
});

test('combo: 3 frutas num golpe dão bônus', () => {
  const g = createGame(noSpawn);
  fruitAt(g, 500, 450); fruitAt(g, 800, 450); fruitAt(g, 1100, 450);
  const ev = swipe(g, 'a', 300, 450, 1300, 450, 0.25, g.time, 10);
  for (let i = 0; i < 40; i++) ev.push(...g.update(1 / 60, []));
  const combo = ev.find((e) => e.type === 'combo');
  assert.ok(combo, 'deveria ter combo');
  assert.equal(combo.count, 3);
  assert.equal(combo.bonus, 30);
  assert.equal(g.players[0].score, 60);
  assert.equal(g.players[0].bestCombo, 3);
});

test('bomba tira 30 pontos, não fica negativo, zera combo', () => {
  const g = createGame(noSpawn);
  fruitAt(g, 500, 450); fruitAt(g, 800, 450, 'bomb');
  const ev = swipe(g, 'a', 300, 450, 1000, 450, 0.2);
  assert.ok(ev.some((e) => e.type === 'bomb'));
  assert.equal(g.players[0].score, 0);
  for (let i = 0; i < 40; i++) ev.push(...g.update(1 / 60, []));
  assert.ok(!ev.some((e) => e.type === 'combo'));
  const g2 = createGame(noSpawn);
  g2.players[0].score = 100;
  fruitAt(g2, 800, 450, 'bomb');
  swipe(g2, 'a', 500, 450, 1100, 450, 0.2);
  assert.equal(g2.players[0].score, 70);
});

test('dois jogadores têm placares separados', () => {
  const g = createGame({ players: 2, ...noSpawn });
  fruitAt(g, 400, 300); fruitAt(g, 1200, 300);
  swipe(g, 'p1', 200, 300, 600, 300, 0.15, g.time, 6, 0);
  swipe(g, 'p2', 1000, 300, 1400, 300, 0.15, g.time, 6, 1);
  assert.equal(g.players.length, 2);
  assert.equal(g.players[0].score, 10);
  assert.equal(g.players[1].score, 10);
});

test('espelhamento: x da câmera é invertido', () => {
  // vídeo 16:9 ocupando a tela inteira
  const p = mapHandPoint({ x: 0.2, y: 0.5 }, 1280, 720);
  assert.ok(Math.abs(p.x - W * 0.8) < 1);
  assert.ok(Math.abs(p.y - H * 0.5) < 1);
  // vídeo 4:3 é cortado em cima/baixo (cover)
  const q = mapHandPoint({ x: 0.5, y: 0.0 }, 640, 480);
  assert.ok(q.y < 0);
});

test('botão por mão: aciona após ~1 s parado em cima', () => {
  const b = new HoverButton(800, 600, 150, 1.0);
  let fired = false;
  for (let i = 0; i < 30; i++) fired = b.update(1 / 60, [{ x: 800, y: 600 }]) || fired;
  assert.equal(fired, false);
  for (let i = 0; i < 35; i++) fired = b.update(1 / 60, [{ x: 810, y: 590 }]) || fired;
  assert.equal(fired, true);
  const c = new HoverButton(800, 600, 150, 1.0);
  for (let i = 0; i < 120; i++) fired = c.update(1 / 60, [{ x: 100, y: 100 }]);
  assert.equal(fired, false);
  assert.equal(c.progress, 0);
});
