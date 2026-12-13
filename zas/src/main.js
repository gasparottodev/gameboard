// Orquestra telas, entrada, jogo, desenho e som.
import { createGame, HoverButton, W, H, CONFIG } from './core.js';
import { Renderer } from './render.js';
import { PointerInput, HandInput } from './input.js';
import { Sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const DURATION = Number(params.get('dur')) || 60;
const PLAYERS = 1; // v1. Para 2 jogadores: PLAYERS = 2 e assignPlayer pela metade da tela.

const canvas = document.getElementById('tela');
const bootEl = document.getElementById('inicio');
const statusEl = document.getElementById('status');
const R = new Renderer(canvas);
const sfx = new Sfx();
const pointer = new PointerInput(canvas, (x, y) => R.toLogical(x, y));
let hands = null;

let state = 'boot';
let game = null;
let stateT = 0;
let paused = false;
let lastCount = 0;
let record = 0;
try { record = Number(localStorage.getItem('zas.recorde')) || 0; } catch {}

const playBtn = new HoverButton(W / 2, H * 0.68, 120, 1.0);
const againBtn = new HoverButton(W / 2, H * 0.8, 110, 1.0);

function blades() {
  const hb = hands ? hands.blades() : [];
  return hb.length ? hb : pointer.blades();
}

function setState(s) { state = s; stateT = 0; }

async function boot() {
  if (state !== 'boot') return;
  sfx.unlock();
  document.documentElement.requestFullscreen?.().catch(() => {});
  bootEl.querySelector('button').disabled = true;
  if (params.get('entrada') !== 'mouse' && navigator.mediaDevices?.getUserMedia) {
    try {
      hands = new HandInput({ maxHands: 2 * PLAYERS, assignPlayer: () => 0 });
      await hands.init((m) => { statusEl.textContent = m; });
    } catch (err) {
      console.warn('Câmera indisponível, usando mouse:', err);
      hands = null;
      statusEl.textContent = 'Sem câmera: jogando com o mouse.';
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  bootEl.hidden = true;
  statusEl.textContent = '';
  setState('menu');
}
bootEl.querySelector('button').addEventListener('click', boot);

addEventListener('keydown', (e) => {
  if (state === 'boot' && (e.key === 'Enter' || e.key === ' ')) return boot();
  if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && state === 'playing') paused = !paused;
  if (e.key === 'Enter' && (state === 'menu' || (state === 'results' && stateT > 1.5))) startCountdown();
});
canvas.addEventListener('click', (e) => {
  const p = R.toLogical(e.clientX, e.clientY);
  if (state === 'menu' && playBtn.contains(p.x, p.y)) startCountdown();
  if (state === 'results' && stateT > 1.5 && againBtn.contains(p.x, p.y)) startCountdown();
  if (paused) paused = false;
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') paused = true; });

function startCountdown() {
  sfx.unlock();
  game = createGame({ players: PLAYERS, duration: DURATION });
  lastCount = 4;
  lastTick = -1;
  setState('countdown');
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'slice') {
      R.sliceFx(e.obj, e.angle);
      R.popup('+' + e.points, e.obj.x, e.obj.y - 40, '#fff', 54, 0.7);
      sfx.slice(e.comboCount);
    } else if (e.type === 'bomb') {
      R.bombFx(e.obj);
      R.popup('-' + e.penalty, e.obj.x, e.obj.y - 40, '#ff4d5e', 90, 1.1);
      sfx.bomb();
    } else if (e.type === 'combo') {
      const cx = Math.min(W - 300, Math.max(300, e.x)), cy = Math.min(H - 150, Math.max(200, e.y - 100));
      R.popup(`COMBO x${e.count}`, cx, cy, '#ffc93c', 96, 1.4);
      R.popup('+' + e.bonus, cx, cy + 90, '#7dffb0', 70, 1.4);
      sfx.combo(e.count);
    } else if (e.type === 'end') {
      sfx.stopMusic(); sfx.end();
      const s = game.players[0].score;
      game.newRecord = s > record;
      if (game.newRecord) { record = s; try { localStorage.setItem('zas.recorde', String(s)); } catch {} }
      setState('results');
    }
  }
}

function drawHud() {
  const p = game.players[0];
  R.text(String(p.score), 50, 80, 110, '#fff', 'left');
  R.text('pontos', 54, 150, 40, '#ffc93c', 'left');
  const t = Math.ceil(game.timeLeft), low = t <= 10;
  const x = R.ctx, cx = W - 110, cy = 100;
  x.fillStyle = 'rgba(27,10,51,0.65)'; x.beginPath(); x.arc(cx, cy, 78, 0, 7); x.fill();
  x.lineWidth = 14; x.strokeStyle = low ? '#ff4d5e' : '#7dffb0'; x.lineCap = 'round';
  x.beginPath(); x.arc(cx, cy, 70, -Math.PI / 2, -Math.PI / 2 + (game.timeLeft / game.duration) * Math.PI * 2); x.stroke();
  R.text(String(t), cx, cy + 4, low ? 84 : 72, low ? '#ff4d5e' : '#fff');
}

function drawTitle() {
  const bob = Math.sin(performance.now() / 500) * 8;
  R.text('Zás!', W / 2, H * 0.26 + bob, 230, '#ffc93c');
  R.text('Corte as frutas com as mãos. Fuja das bombas!', W / 2, H * 0.45, 46, '#fff');
}

let last = performance.now();
let lastTick = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stateT += dt;
  if (hands) hands.poll();
  const bl = blades();
  R.feedTrails(bl, now / 1000);

  R.begin(hands?.video);

  if (state === 'menu') {
    R.drawStains(); R.drawParticles();
    drawTitle();
    if (playBtn.update(dt, bl)) startCountdown();
    R.hoverButton(playBtn, 'JOGAR');
    R.text(hands ? 'Pare a mão sobre o botão' : 'Clique no botão', W / 2, H * 0.68 + 175, 38, '#fff');
    if (record) R.text(`Recorde: ${record}`, W / 2, H - 40, 40, '#7dffb0');
  } else if (state === 'countdown') {
    const n = 3 - Math.floor(stateT / 0.8);
    if (n !== lastCount) { lastCount = n; sfx.tick(n <= 0); }
    if (n > 0) R.text(String(n), W / 2, H / 2, 260 - (stateT % 0.8) * 80, '#fff');
    else R.text('Zás!', W / 2, H / 2, 240, '#ffc93c');
    if (stateT > 3.2) { setState('playing'); sfx.startMusic(); }
  } else if (state === 'playing') {
    if (!paused) {
      const events = game.update(dt, bl);
      handleEvents(events);
      for (const b of game.blades.values()) if (b.speed > CONFIG.sliceSpeed) sfx.whoosh(b.speed);
      const t = Math.ceil(game.timeLeft);
      if (t <= 5 && t !== lastTick && t > 0) { lastTick = t; sfx.tick(false); }
    }
    R.drawStains();
    R.drawObjects(game.objects);
    R.drawPieces(); R.drawParticles(); R.drawPopups();
    if (state === 'playing') drawHud();
    if (paused) {
      R.ctx.fillStyle = 'rgba(20,8,45,0.6)'; R.ctx.fillRect(0, 0, W, H);
      R.text('Pausado', W / 2, H / 2 - 40, 140, '#fff');
      R.text('Aperte P ou clique para continuar', W / 2, H / 2 + 80, 44, '#ffc93c');
    }
  }
  if (state === 'results') {
    R.drawPieces(); R.drawParticles(); R.drawPopups();
    const p = game.players[0];
    R.ctx.fillStyle = 'rgba(20,8,45,0.55)'; R.ctx.fillRect(0, 0, W, H);
    R.text('Fim de jogo!', W / 2, H * 0.14, 110, '#ffc93c');
    R.text(String(p.score), W / 2, H * 0.36, 200, '#fff');
    R.text(game.newRecord ? 'Novo recorde!' : `Recorde: ${record}`, W / 2, H * 0.52, 56, game.newRecord ? '#7dffb0' : '#fff');
    R.text(`${p.sliced} ${p.sliced === 1 ? 'fruta' : 'frutas'} · maior combo ${p.bestCombo || '-'} · ${p.bombs} ${p.bombs === 1 ? 'bomba' : 'bombas'}`, W / 2, H * 0.62, 44, '#fff');
    if (stateT > 1.5) {
      if (againBtn.update(dt, bl)) startCountdown();
      R.hoverButton(againBtn, 'DE NOVO');
    }
  }

  R.update(dt);
  R.drawTrails();
  R.drawFlash();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Ganchos para testes automatizados.
window.zas = {
  get state() { return state; },
  get game() { return game; },
  get usingHands() { return !!hands; },
  boot, startCountdown,
  toClient: (x, y) => ({ x: (x * R.scale + R.ox) / R.dpr, y: (y * R.scale + R.oy) / R.dpr }),
};
