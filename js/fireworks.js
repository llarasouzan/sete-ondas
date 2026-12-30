// Simulação dos fogos. Unidade: altura da tela = 1; x = 0 no centro, y = 0 embaixo.
export const MAX = 9000;
const STRIDE = 7; // x, y, tamanho, r, g, b, a

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export class Fireworks {
  constructor({ onLaunch, onBoom }) {
    this.sparks = [];
    this.rockets = [];
    this.data = new Float32Array(MAX * STRIDE);
    this.glow = [0, 0, 0];
    this.onLaunch = onLaunch;
    this.onBoom = onBoom;
  }

  launch(x, y, color, shape = 'peony', size = 1, text = null) {
    this.rockets.push({ x: x + (Math.random() - 0.5) * 0.12, y: 0.42, tx: x, ty: y, t: 0, life: 0.75 + Math.random() * 0.2, color, shape, size, text });
    this.onLaunch?.();
  }

  spark(x, y, vx, vy, color, life, extra) {
    if (this.sparks.length < MAX - 400) this.sparks.push({ x, y, vx, vy, color, life, t: 0, size: 1, gravity: 0.1, drag: 1.7, ...extra });
  }

  explode({ tx: x, ty: y, color, shape, size, text }) {
    const rgb = hexToRgb(color);
    this.onBoom?.(size);
    for (let i = 0; i < 3; i++) this.glow[i] = Math.min(1, this.glow[i] + rgb[i] * 0.55 * size);
    if (text) return this.explodeText(x, y, text);
    const white = [1, 0.97, 0.88];
    if (shape === 'heart' || shape === 'ring') {
      const n = 150;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const [vx, vy] = shape === 'ring'
          ? [Math.cos(a) * 0.34, Math.sin(a) * 0.34]
          : [16 * Math.sin(a) ** 3 * 0.021, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.021];
        for (const k of shape === 'ring' ? [1, 0.55] : [1, 0.94]) this.spark(x, y, vx * k * size, vy * k * size, k < 0.6 ? white : rgb, 1.7 + Math.random() * 0.4, { gravity: 0.05 });
      }
      return;
    }
    const n = shape === 'willow' ? 190 : 230;
    for (let i = 0; i < n; i++) {
      // Direções na esfera, projetadas: dão volume à flor.
      const z = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      const inner = shape === 'double' && i % 3 === 0;
      const v = (inner ? 0.2 : 0.4) * size * (0.9 + Math.random() * 0.15);
      this.spark(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v, inner ? white : rgb,
        shape === 'willow' ? 2.4 + Math.random() : 1.3 + Math.random() * 0.7,
        shape === 'willow' ? { gravity: 0.13, drag: 1.4 } : {});
    }
  }

  explodeText(x, y, { points, dot, colors, hold }) {
    points.forEach(([px, py]) => {
      const color = hexToRgb(colors[Math.floor(Math.random() * colors.length)]);
      this.spark(x, y, 0, 0, color, hold + Math.random() * 0.7, { from: [x, y], to: [x + px, y + py], size: dot, gravity: 0.09 });
    });
  }

  get writing() { return this.sparks.some((s) => s.to) || this.rockets.some((r) => r.text); }

  step(dt) {
    this.rockets = this.rockets.filter((r) => {
      r.t += dt / r.life;
      const k = 1 - (1 - Math.min(1, r.t)) ** 2;
      r.px = r.x + (r.tx - r.x) * k;
      r.py = r.y + (r.ty - r.y) * k;
      if (r.t < 1) return true;
      this.explode(r);
      return false;
    });
    this.sparks = this.sparks.filter((s) => {
      s.t += dt;
      if (s.t >= s.life) return false;
      if (s.to && s.t < s.life - 0.8) {
        const k = 1 - Math.exp(-s.t * 5);
        s.x = s.from[0] + (s.to[0] - s.from[0]) * k;
        s.y = s.from[1] + (s.to[1] - s.from[1]) * k;
      } else {
        const drag = Math.exp(-s.drag * dt);
        s.vx *= drag;
        s.vy = s.vy * drag - s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      return true;
    });
    const fade = Math.exp(-dt * 2.6);
    this.glow = this.glow.map((g) => g * fade);
  }

  /** Preenche o buffer da GPU e devolve quantos pontos desenhar. */
  fill() {
    let i = 0;
    const put = (x, y, size, c, a) => {
      if (i < MAX) this.data.set([x, y, size, c[0], c[1], c[2], a], i++ * STRIDE);
    };
    for (const r of this.rockets) if (r.px !== undefined) put(r.px, r.py, 1, [1, 0.8, 0.5], 0.9);
    for (const s of this.sparks) {
      const left = 1 - s.t / s.life;
      const twinkle = s.to ? 0.75 + 0.25 * Math.sin(s.t * 17 + s.to[0] * 90) : left < 0.35 && Math.random() < 0.35 ? 0.2 : 1;
      put(s.x, s.y, s.size * (0.55 + 0.45 * left), s.color, Math.min(1, left * 2.2) * twinkle);
    }
    return i;
  }
}

/** Em telas estreitas, divide a frase no espaço mais perto do meio. */
export function splitLines(text, narrow) {
  const spaces = [...text.matchAll(/ /g)].map((m) => m.index);
  if (!narrow || !spaces.length) return [text];
  const cut = spaces.reduce((a, b) => (Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a));
  return [text.slice(0, cut), text.slice(cut + 1)];
}

/** Transforma linhas de texto em pontos, cabendo na largura e altura dadas. */
export function textPoints(lines, maxWidth, maxHeight, budget = 950) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d', { willReadFrequently: true });
  const font = '200px Shrikhand, serif';
  g.font = font;
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 40;
  const h = 90 + lines.length * 210;
  c.width = w;
  c.height = h;
  g.font = font;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  lines.forEach((l, i) => g.fillText(l, w / 2, 155 + i * 210));
  const { data } = g.getImageData(0, 0, w, h);
  const inside = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (data[(y * w + x) * 4 + 3] > 128) inside.push([x, y]);
  const scale = Math.min(maxWidth / w, maxHeight / (h - 70));
  // Grade regular com leve ruído: legível, mas com cara de fogos.
  const step = Math.max(3, Math.sqrt((inside.length * 4) / budget));
  const seen = new Set();
  const points = [];
  for (const [x, y] of inside) {
    const key = `${Math.floor(x / step)}:${Math.floor(y / step)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    points.push([(x - w / 2 + (Math.random() - 0.5) * step * 0.55) * scale, (h / 2 - y + (Math.random() - 0.5) * step * 0.55) * scale]);
  }
  // Pontos do tamanho do espaço entre eles: letra pequena não vira borrão.
  return { points, dot: Math.min(1.6, Math.max(0.45, (step * scale) / 0.0066)) };
}
