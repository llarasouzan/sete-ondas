// A pessoa de branco, vista de costas, desenhada com linhas simples.
import { FEET } from './world.js';

export function drawFigure(canvas, { lift, cheer, time, night, splash }) {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, w, h);
  const u = Math.min(h * 0.24, w * 0.5) / 100; // a pessoa tem 100 unidades de altura
  const ground = h * (1 - FEET + 0.012);
  const tone = (day, dark) => day.map((c, i) => Math.round(c + (dark[i] - c) * night)).join(',');
  const skin = `rgb(${tone([150, 92, 62], [104, 66, 60])})`;
  const cloth = `rgb(${tone([255, 246, 236], [214, 222, 246])})`;
  const fold = `rgb(${tone([232, 200, 186], [160, 172, 212])})`;
  const hair = `rgb(${tone([44, 26, 30], [22, 16, 30])})`;

  // Sombra e anéis na água.
  g.save();
  g.translate(w / 2, ground);
  g.fillStyle = `rgba(10,14,40,${0.35 * (1 - lift * 0.6)})`;
  g.beginPath();
  g.ellipse(0, 0, u * (17 - lift * 6), u * 2.6, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = `rgba(255,250,245,${0.5 * (1 - lift)})`;
  g.lineWidth = u * 0.7;
  const ring = (time * 0.6) % 1;
  g.beginPath();
  g.ellipse(0, 0, u * (13 + ring * 14), u * (2 + ring * 2.6), 0, 0, Math.PI * 2);
  g.globalAlpha = 1 - ring;
  g.stroke();
  g.globalAlpha = 1;
  if (splash > 0) {
    g.fillStyle = `rgba(245,250,255,${splash})`;
    for (let i = 0; i < 22; i++) {
      const a = (i / 21) * Math.PI;
      const r = u * (14 + (1 - splash) * 40) * (0.7 + ((i * 7) % 5) * 0.12);
      g.beginPath();
      g.arc(Math.cos(a) * r, -Math.sin(a) * r * 0.8 + (1 - splash) ** 2 * u * 30, u * (1 + (i % 3) * 0.5), 0, Math.PI * 2);
      g.fill();
    }
  }
  g.translate(0, -lift * u * 34);
  const sway = Math.sin(time * 1.3) * 0.8;
  g.lineCap = g.lineJoin = 'round';
  const line = (color, width, pts) => {
    g.strokeStyle = color;
    g.lineWidth = u * width;
    g.beginPath();
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * u, -y * u));
    g.stroke();
  };
  // Pernas dobram no pulo.
  const bend = lift * 9;
  for (const s of [-1, 1]) line(skin, 5.4, [[s * 5, 42], [s * (5.5 + bend * 0.7), 22 + bend * 0.5], [s * (5 + bend * 0.2), 2 + bend * 1.3]]);
  // Braços: soltos, ou para o alto na festa.
  const up = Math.max(lift, cheer);
  for (const s of [-1, 1]) {
    const wave = cheer * Math.sin(time * 6 + s) * 3;
    line(skin, 4.4, [[s * 10, 71], [s * (15 + up * 5), 58 + up * 20], [s * (16 + up * 4 + wave), 45 + up * 53]]);
  }
  // Vestido branco.
  g.fillStyle = cloth;
  g.beginPath();
  g.moveTo(-10.5 * u, -74 * u);
  g.quadraticCurveTo(0, -78 * u, 10.5 * u, -74 * u);
  g.quadraticCurveTo(8 * u, -60 * u, 9 * u, -55 * u);
  g.quadraticCurveTo((17 + lift * 6 + sway) * u, -44 * u, (18 + lift * 9 + sway) * u, (-31 - lift * 5) * u);
  g.quadraticCurveTo(sway * u, (-26 - lift * 2) * u, (-18 - lift * 9 + sway) * u, (-31 - lift * 5) * u);
  g.quadraticCurveTo((-17 - lift * 6 + sway) * u, -44 * u, -9 * u, -55 * u);
  g.quadraticCurveTo(-8 * u, -60 * u, -10.5 * u, -74 * u);
  g.fill();
  for (const s of [-1, 0, 1]) line(fold, 0.9, [[s * 3.5, 53], [s * 8 + sway, 33]]);
  line(fold, 1.4, [[-8.6, 56], [8.6, 56]]);
  // Cabeça, coque e flores.
  line(skin, 5, [[0, 74], [0, 80]]);
  g.fillStyle = hair;
  for (const [x, y, r] of [[0, 87, 8.4], [0, 97, 4.6]]) { g.beginPath(); g.arc(x * u, -y * u, r * u, 0, Math.PI * 2); g.fill(); }
  ['#ffd34d', '#ff74b8', '#ffffff', '#ff74b8', '#ffd34d'].forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc((i - 2) * 3.1 * u, (-92.5 + Math.abs(i - 2) * 0.9) * u, 1.7 * u, 0, Math.PI * 2);
    g.fill();
  });
  g.restore();
}
