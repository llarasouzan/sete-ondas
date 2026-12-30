import { WISHES, cleanWord, clears, clockText, decodeWord, encodeWord, jumpHeight, years } from './ritual.js';
import { Fireworks, splitLines, textPoints } from './fireworks.js';
import { HORIZON, World } from './world.js';
import { drawFigure } from './figure.js';
import { Sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const { Toast } = window.bootstrap;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sound = new Sound();
const fireworks = new Fireworks({ onLaunch: () => sound.launch(), onBoom: (size) => sound.boom(size) });
const ALL = WISHES.map((w) => w.color);
const when = years(new Date());

function toast(message) {
  $('toast').querySelector('.toast-body').textContent = message;
  Toast.getOrCreateInstance($('toast'), { delay: 3500 }).show();
}

let world = null;
try { world = new World($('world')); } catch (error) {
  console.error(error);
  toast('Seu navegador não conseguiu abrir a praia. Ative a aceleração gráfica ou tente em outro.');
}

/* ---------- Atos ---------- */

let act = 'sand';
function show(next) {
  act = next;
  document.body.dataset.act = next;
  for (const section of document.querySelectorAll('.act')) section.hidden = section.id !== `act-${next}`;
  document.querySelector(`#act-${next} h1`).focus({ preventScroll: true });
  document.querySelector('meta[name="theme-color"]').content = next === 'sand' ? '#e8b77c' : '#14183a';
}
async function wash(change) {
  $('foam').classList.add('on');
  await wait(750);
  change();
  await wait(150);
  $('foam').classList.remove('on');
}

/* ---------- 1. Areia ---------- */

$('sandTitle').textContent = `O que fica em ${when.old}?`;
let last = null;
let washing = null;
const place = (e) => {
  const box = $('world').getBoundingClientRect();
  return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
};
const written = () => { $('btnWave').disabled = false; };

$('world').addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  sound.unlock();
  const [x, y] = place(e);
  if (act === 'sand' && !washing) {
    last = [x, y];
    $('world').setPointerCapture(e.pointerId);
    world?.stroke(x, y, x, y);
    written();
  } else if (act === 'jump') jump();
  else if (act === 'sky') {
    const wish = WISHES[Math.floor(Math.random() * WISHES.length)];
    fireworks.launch((x - 0.5) * aspect(), Math.max(HORIZON + 0.14, 1 - y), wish.color, wish.shape);
  }
});
$('world').addEventListener('pointermove', (e) => {
  if (!last || act !== 'sand' || washing) return;
  const [x, y] = place(e);
  world?.stroke(...last, x, y);
  last = [x, y];
});
for (const type of ['pointerup', 'pointercancel']) $('world').addEventListener(type, () => { last = null; });

$('sandForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('leave').value.trim();
  if (!text || washing) return $('leave').focus();
  await document.fonts.load('40px "Caveat Brush"', text).catch(() => {});
  world?.write(text);
  written();
});
$('btnWave').addEventListener('click', async () => {
  if (washing) return;
  await sound.unlock().catch(() => {});
  sound.wave();
  washing = { t: 0 };
  $('sandHead').classList.add('quiet');
  $('sandForm').classList.add('quiet');
  $('btnWave').disabled = true;
});

function stepSand(dt, now) {
  const s = world.state;
  const rest = 0.93 + (still.matches ? 0 : Math.sin(now * 0.7) * 0.018);
  if (!washing) {
    s.front = rest;
    s.reach = Math.min(rest, 0.9);
    return;
  }
  washing.t += dt / 5.2;
  const { t } = washing;
  // Vem rápida, para um instante e volta devagar.
  const cover = t < 0.36 ? 1 - (1 - t / 0.36) ** 2.4 : t < 0.46 ? 1 : 1 - ((t - 0.46) / 0.54) ** 1.7;
  s.front = rest + (0.1 - rest) * Math.max(0, cover);
  s.reach = Math.min(s.reach, s.front);
  world.washSand(s.front, Math.min(1, dt * 3.2));
  if (t >= 0.74 && !washing.told) {
    washing.told = true;
    $('sandHead').classList.remove('quiet');
    $('sandHead').classList.add('gone');
    $('sandTitle').textContent = 'O mar levou.';
    $('sandHint').textContent = 'Agora, os pedidos.';
  }
  if (t >= 1 && !washing.done) {
    washing.done = true;
    setTimeout(() => wash(startJump), 1300);
  }
}

/* ---------- 2. Sete ondas ---------- */

$('tally').innerHTML = WISHES.map((w) => `<li style="--c:${w.color}"><svg viewBox="0 0 60 26" aria-hidden="true"><path d="M4 16c9-12 17-12 26 0s17 12 26 0"/></svg><span class="visually-hidden"></span></li>`).join('');
$('wishes').innerHTML = WISHES.map((w) => `<li style="--c:${w.color}"><i></i>${w.name}</li>`).join('');

const run = { count: 0, misses: 0, p: 0, jumped: -9, judged: false, splash: 0, over: false };
let clock = 0;
let cheer = 0;

function startJump() {
  if (act === 'sky') return;
  Object.assign(run, { count: 0, misses: 0, p: -0.25, jumped: -9, judged: false, splash: 0, over: false });
  washing = null;
  $('jumpHead').classList.remove('quiet');
  for (const li of $('tally').children) { li.className = ''; li.lastChild.textContent = ''; }
  if (world) world.state.night = 0;
  show('jump');
}
function jump() {
  if (act !== 'jump' || run.over || clock - run.jumped < 0.7) return;
  run.jumped = clock;
  sound.hop();
}
function say(text, small = false) {
  const el = $('wish');
  el.textContent = text;
  el.className = `wish${small ? ' small' : ''}`;
  void el.offsetWidth; // reinicia a animação
  el.classList.add('show');
}

function judge() {
  run.judged = true;
  if (!clears(clock - run.jumped, run.misses)) {
    run.misses += 1;
    run.splash = 1;
    sound.splash();
    say('Essa pegou você. Lá vem outra.', true);
    return;
  }
  const wish = WISHES[run.count];
  const li = $('tally').children[run.count];
  li.classList.add('done');
  li.lastChild.textContent = wish.name;
  sound.wish(run.count);
  say(wish.name);
  const side = run.count % 2 ? 1 : -1;
  const spread = Math.min(0.55, aspect() * 0.28);
  fireworks.launch(side * spread * (0.6 + Math.random() * 0.4), 0.74 + Math.random() * 0.1, wish.color, wish.shape, 0.95);
  run.count += 1;
  run.misses = 0;
  $('jumpHead').classList.add('quiet');
  if (run.count === WISHES.length) {
    run.over = true;
    setTimeout(() => { if (act === 'jump') startSky(); }, 2600);
  }
}

function stepJump(dt) {
  const s = world.state;
  const target = run.count / WISHES.length;
  s.night += (target - s.night) * (1 - Math.exp(-dt * 0.9));
  if (!run.over || run.p < 1.4) run.p += dt / Math.max(2.1, 3.3 - run.count * 0.13 + run.misses * 0.3);
  if (run.p >= 1 && !run.judged && !run.over) judge();
  if (run.p > 1.45 && !run.over) { run.p = -0.12; run.judged = false; }
  s.wave = Math.max(0, run.p);
}
$('btnJump').addEventListener('click', () => { sound.unlock(); jump(); });

/* ---------- 3. Céu ---------- */

const aspect = () => $('world').clientWidth / $('world').clientHeight;
let showUntil = 0;
let nextShell = 0;

async function writeSky(text, hold = 4.2) {
  await document.fonts.load('40px Shrikhand', text).catch(() => {});
  const narrow = aspect() < 0.9;
  const shape = textPoints(splitLines(text, narrow), Math.min(1.5, aspect() * 0.9), narrow ? 0.24 : 0.27);
  fireworks.launch(0, narrow ? 0.72 : 0.76, '#ffffff', 'peony', 1, { ...shape, hold, colors: ['#ffd34d', '#ffb52e', '#ffe9a8', '#ffd34d'] });
}
function startSky(word = '') {
  run.over = true;
  cheer = 1;
  show('sky');
  const title = word || `Feliz ${when.next}!`;
  $('skyTitle').textContent = title;
  sound.chord();
  writeSky(word || String(when.next), 5);
  showUntil = clock + 14;
  nextShell = clock + 3;
}
function stepSky(dt) {
  const s = world.state;
  s.night += (1 - s.night) * (1 - Math.exp(-dt * 1.5));
  s.wave = 0;
  cheer = clock < showUntil ? 1 : Math.max(0, cheer - dt * 0.5);
  if (clock > nextShell) {
    const party = clock < showUntil;
    const wish = WISHES[Math.floor(Math.random() * WISHES.length)];
    const edge = fireworks.writing ? 0.5 + Math.random() * 0.45 : Math.random() * 0.9;
    // Em tela estreita não há lado livre: os fogos ficam baixos e pequenos enquanto há letras no céu.
    const low = fireworks.writing && aspect() < 0.9;
    const size = low ? 0.4 : party ? 0.9 : 0.65;
    fireworks.launch((Math.random() < 0.5 ? -1 : 1) * edge * aspect() * 0.45, low ? 0.53 : 0.66 + Math.random() * 0.22, wish.color, wish.shape, size);
    nextShell = clock + (still.matches ? 2.5 : party ? 0.45 + Math.random() * 0.5 : 3.5 + Math.random() * 3);
  }
}

$('skyForm').addEventListener('submit', (e) => {
  e.preventDefault();
  sound.unlock();
  const word = cleanWord($('word').value);
  if (!word) return $('word').focus();
  writeSky(word);
});
$('btnShare').addEventListener('click', async () => {
  const url = new URL(location.href);
  const word = cleanWord($('word').value) || `Feliz ${when.next}!`;
  url.search = '';
  url.hash = encodeWord(word);
  try {
    await navigator.clipboard.writeText(url.href);
    toast(`Link copiado. Quem abrir vai ver “${word}” no céu.`);
  } catch { window.prompt('Copie o link:', url.href); }
});
$('btnPhoto').addEventListener('click', () => {
  if (!world) return;
  draw(0);
  const src = $('world');
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const g = out.getContext('2d');
  g.drawImage(src, 0, 0);
  g.drawImage($('figure'), 0, 0, out.width, out.height);
  out.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sete-ondas-${when.next}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast('Foto salva.');
  });
});
$('btnAgain').addEventListener('click', () => wash(() => {
  history.replaceState(null, '', location.pathname + location.search);
  cheer = 0;
  washing = null;
  $('sandHead').classList.remove('quiet', 'gone');
  $('sandForm').classList.remove('quiet');
  $('sandTitle').textContent = `O que fica em ${when.old}?`;
  $('sandHint').textContent = 'Escreva na areia com o dedo ou o mouse. Depois, deixe o mar levar.';
  $('leave').value = '';
  $('btnWave').disabled = true;
  world?.clearSand();
  if (world) world.state.reach = 0.9;
  show('sand');
}));

/* ---------- Relógio da virada ---------- */

let shown = '';
let digit = 0;
let turned = !when.target;
function tickClock() {
  let text = `Feliz ${when.next}!`;
  if (!turned) {
    const ms = when.target - Date.now();
    text = clockText(ms, when.next);
    const n = Math.ceil(ms / 1000);
    if (n <= 10 && n >= 1 && n !== digit) {
      digit = n;
      $('big').textContent = n;
      $('big').classList.remove('show');
      void $('big').offsetWidth;
      $('big').classList.add('show');
      sound.tone(n === 1 ? 880 : 587.33, 0, 0.2, 0.5);
    }
    if (ms <= 0) {
      turned = true;
      text = `Feliz ${when.next}!`;
      startSky();
      showUntil = clock + 45;
    }
  }
  if (text !== shown) { shown = text; $('clock').textContent = text; }
}

/* ---------- Comandos gerais ---------- */

$('btnSound').addEventListener('click', () => {
  sound.unlock();
  const on = sound.toggle();
  $('btnSound').setAttribute('aria-pressed', on);
  $('btnSound').querySelector('i').className = `bi ${on ? 'bi-volume-up' : 'bi-volume-mute'}`;
});
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || act !== 'jump' || document.querySelector('.modal.show')) return;
  if (e.target.matches('button:not(#btnJump)')) return;
  e.preventDefault();
  if (!e.repeat) { sound.unlock(); jump(); }
});
// Espaço já pulou no keydown; evita o clique extra ao soltar.
addEventListener('keyup', (e) => { if (e.code === 'Space' && act === 'jump' && e.target.id === 'btnJump') e.preventDefault(); });

/* ---------- Laço ---------- */

function draw(dt) {
  if (!world.resize()) return;
  if (act === 'sand') {
    world.drawSand();
    $('figure').style.visibility = 'hidden';
    return;
  }
  const lift = jumpHeight(clock - run.jumped);
  world.state.hop = still.matches ? 0 : lift;
  world.drawSea(fireworks, dt, fireworks.writing ? 0.86 : 0.92);
  $('figure').style.visibility = 'visible';
  drawFigure($('figure'), { lift, cheer, time: clock, night: world.state.night, splash: run.splash });
}

let before = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - before) / 1000);
  before = now;
  clock += dt;
  tickClock();
  if (world) {
    world.time += still.matches ? dt * 0.3 : dt;
    if (act === 'sand') stepSand(dt, clock);
    if (act === 'jump') stepJump(dt);
    if (act === 'sky') stepSky(dt);
    if (act === 'gift') { world.state.night = 1; world.state.wave = 0; }
    fireworks.step(dt);
    if (still.matches) fireworks.glow = fireworks.glow.map((g) => g * 0.3);
    run.splash = Math.max(0, run.splash - dt * 1.4);
    draw(dt);
  }
  requestAnimationFrame(loop);
}

const gift = decodeWord(location.hash);
if (gift) {
  show('gift');
  $('btnAgain').textContent = 'Minha vez';
  $('btnSee').addEventListener('click', async () => {
    await sound.unlock().catch(() => {});
    startSky(gift);
  });
}
addEventListener('hashchange', () => { if (decodeWord(location.hash)) location.reload(); });
requestAnimationFrame(loop);
