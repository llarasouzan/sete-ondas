import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JUMP_SECONDS, WISHES, cleanWord, clears, clockText, decodeWord, encodeWord, years } from '../js/ritual.js';
import { Fireworks, MAX, hexToRgb, splitLines } from '../js/fireworks.js';

test('são sete ondas, com cores diferentes', () => assert.equal(new Set(WISHES.map((w) => w.color)).size, 7));
test('o ano vira na hora certa', () => {
  const before = years(new Date(2026, 11, 31, 23, 59, 59));
  assert.deepEqual([before.old, before.next, before.target], [2026, 2027, new Date(2027, 0, 1).getTime()]);
  const after = years(new Date(2027, 0, 1));
  assert.deepEqual([after.old, after.next, after.target], [2026, 2027, null]);
  assert.equal(years(new Date(2027, 0, 16)).next, 2028);
});
test('a contagem é legível', () => {
  assert.equal(clockText(1000 * (2 * 86400 + 3 * 3600 + 4 * 60 + 5), 2027), '2 dias e 03:04:05 para 2027');
  assert.equal(clockText(86400000, 2027), '1 dia e 00:00:00 para 2027');
  assert.equal(clockText(9500, 2027), '00:00:10 para 2027');
});
test('só passa quem está no ar, e errar ajuda', () => {
  assert.equal(clears(JUMP_SECONDS / 2), true);
  assert.equal(clears(-1), false);
  assert.equal(clears(JUMP_SECONDS + 0.1, 5), false);
  assert.equal(clears(0.05), false);
  assert.equal(clears(0.05, 2), true);
});
test('a palavra sobrevive ao link e perde o que não cabe', () => {
  assert.equal(decodeWord(`#${encodeWord('Vó Ângela!')}`), 'Vó Ângela!');
  assert.equal(cleanWord('<b>oi</b> 🎆'), 'boib');
  assert.equal(cleanWord('a'.repeat(50)).length, 12);
  for (const bad of ['', null, '#outra', '#ceu=%E0%A4%A']) assert.equal(decodeWord(bad), '');
});
test('os fogos sobem, estouram, somem e respeitam o limite', () => {
  let booms = 0;
  const f = new Fireworks({ onBoom: () => booms++ });
  for (let i = 0; i < 80; i++) f.launch(0, 0.8, WISHES[i % 7].color, WISHES[i % 7].shape);
  for (let i = 0; i < 70; i++) f.step(1 / 60);
  assert.equal(booms, 80);
  assert.ok(f.fill() > 0 && f.sparks.length < MAX);
  for (let i = 0; i < 400; i++) f.step(1 / 60);
  assert.equal(f.fill(), 0);
  assert.deepEqual(hexToRgb('#ff0000'), [1, 0, 0]);
});
test('no celular a frase quebra perto do meio', () => {
  assert.deepEqual(splitLines('Saudade não', true), ['Saudade', 'não']);
  assert.deepEqual(splitLines('Saudade não', false), ['Saudade não']);
  assert.deepEqual(splitLines('2027', true), ['2027']);
});
