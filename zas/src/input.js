// Entradas: mãos pela webcam (MediaPipe) ou mouse/toque.
// Ambas entregam "lâminas": [{ id, player, x, y, t }] em coordenadas lógicas.

import { mapHandPoint } from './core.js';

export class PointerInput {
  constructor(canvas, toLogical) {
    this.p = null;
    const move = (e) => {
      const { x, y } = toLogical(e.clientX, e.clientY);
      this.p = { id: 'ponteiro', player: 0, x, y, t: performance.now() / 1000 };
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', move);
    canvas.addEventListener('pointerleave', () => { this.p = null; });
  }
  blades() {
    if (this.p && performance.now() / 1000 - this.p.t > 1.5) this.p = null;
    return this.p ? [this.p] : [];
  }
}

export class HandInput {
  constructor({ maxHands = 2, assignPlayer = () => 0 } = {}) {
    this.maxHands = maxHands;
    this.assignPlayer = assignPlayer; // futuro: dividir a tela entre 2 jogadores
    this.video = document.createElement('video');
    this.video.playsInline = true;
    this.video.muted = true;
    this.current = [];
    this.smooth = new Map();
    this.lastVideoTime = -1;
  }

  async init(onStatus = () => {}) {
    onStatus('Abrindo a câmera…');
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user', frameRate: { ideal: 60 } },
      audio: false,
    });
    this.video.srcObject = stream;
    await this.video.play();

    onStatus('Carregando o rastreador de mãos…');
    const base = new URL('../vendor/', import.meta.url).href;
    const { FilesetResolver, HandLandmarker } = await import(base + 'vision_bundle.mjs');
    const fileset = await FilesetResolver.forVisionTasks(base + 'wasm');
    const make = (delegate) => HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate },
      runningMode: 'VIDEO',
      numHands: this.maxHands,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    try { this.landmarker = await make('GPU'); } catch { this.landmarker = await make('CPU'); }
    onStatus('');
  }

  get ready() { return !!this.landmarker && this.video.readyState >= 2; }

  // Roda a detecção se houver um quadro novo da câmera.
  poll() {
    if (!this.ready) return;
    const v = this.video;
    if (v.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = v.currentTime;
    const now = performance.now();
    const res = this.landmarker.detectForVideo(v, now);
    const t = now / 1000;
    const out = [];
    const used = new Set();
    (res.landmarks || []).forEach((lm, i) => {
      const label = res.handedness?.[i]?.[0]?.categoryName || 'Mao';
      let id = 'mao-' + label;
      if (used.has(id)) id += '-' + i;
      used.add(id);
      // Ponto entre o centro da palma (9) e a ponta do indicador (8).
      const raw = { x: (lm[9].x + lm[8].x) / 2, y: (lm[9].y + lm[8].y) / 2 };
      const p = mapHandPoint(raw, v.videoWidth, v.videoHeight);
      const prev = this.smooth.get(id);
      const a = 0.7; // suavização leve, sem matar a velocidade
      const s = prev ? { x: prev.x + (p.x - prev.x) * a, y: prev.y + (p.y - prev.y) * a } : p;
      this.smooth.set(id, s);
      out.push({ id, player: this.assignPlayer(s), x: s.x, y: s.y, t });
    });
    for (const k of [...this.smooth.keys()]) if (!used.has(k)) this.smooth.delete(k);
    this.current = out;
  }

  blades() { return this.current; }
}
