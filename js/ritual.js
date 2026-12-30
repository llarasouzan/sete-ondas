// Regras do ritual, sem DOM: anos, contagem, pedidos, pulo e formato do link.
export const WISHES = [
  { name: 'Paz', color: '#ffffff', shape: 'peony' },
  { name: 'Saúde', color: '#4fe08a', shape: 'peony' },
  { name: 'Amor', color: '#ff74b8', shape: 'heart' },
  { name: 'Dinheiro', color: '#ffd34d', shape: 'willow' },
  { name: 'Coragem', color: '#ff4b3e', shape: 'peony' },
  { name: 'Calma', color: '#5fb4ff', shape: 'ring' },
  { name: 'Alegria', color: '#ff9a3c', shape: 'double' },
];

/** Até 15 de janeiro ainda é festa: o ano novo é o atual e não há contagem. */
export function years(now) {
  const y = now.getFullYear();
  if (now.getMonth() === 0 && now.getDate() <= 15) return { old: y - 1, next: y, target: null };
  return { old: y, next: y + 1, target: new Date(y + 1, 0, 1).getTime() };
}

export function clockText(ms, next) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const [d, h, m, sec] = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
  const pad = (n) => String(n).padStart(2, '0');
  const days = d ? `${d} ${d === 1 ? 'dia' : 'dias'} e ` : '';
  return `${days}${pad(h)}:${pad(m)}:${pad(sec)} para ${next}`;
}

export const JUMP_SECONDS = 0.85;
export const jumpHeight = (t) => (t < 0 || t > JUMP_SECONDS ? 0 : Math.sin((t / JUMP_SECONDS) * Math.PI));
/** A onda passa por baixo se os pés estiverem altos o bastante. Errar deixa a próxima mais fácil. */
export const clears = (sinceJump, misses = 0) => jumpHeight(sinceJump) > Math.max(0.05, 0.28 - misses * 0.1);

export const cleanWord = (text) => [...String(text ?? '').normalize('NFC').replace(/[^\p{L}\p{N} !?&.,'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('');
export const encodeWord = (word) => `ceu=${encodeURIComponent(cleanWord(word))}`;
export function decodeWord(hash) {
  const match = /^#?ceu=(.+)$/.exec(hash ?? '');
  if (!match) return '';
  try { return cleanWord(decodeURIComponent(match[1])); } catch { return ''; }
}
