import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText, isPromptFile } from '../src/detector.ts';
import { countScripts, scriptRatios } from '../src/scripts.ts';

test('counts Latin and Cyrillic letters', () => {
  const counts = countScripts('hello привет');
  assert.equal(counts.Latin, 5);
  assert.equal(counts.Cyrillic, 6);
});

test('flags lines above the ratio threshold', () => {
  const [line] = analyzeText('hello привет', 0.2);
  assert.equal(line.totalLetters, 11);
  assert.equal(line.mixed, true);
  assert.deepEqual(line.mixedScripts, ['Cyrillic', 'Latin']);
});

test('respects a higher threshold', () => {
  const [line] = analyzeText('hello привет', 0.6);
  assert.equal(line.mixed, false);
});

test('ignores punctuation and numbers', () => {
  const [line] = analyzeText('1234 !!!', 0.2);
  assert.equal(line.totalLetters, 0);
  assert.equal(line.mixed, false);
  assert.equal(line.dominant, null);
});

test('keeps empty lines but marks them empty', () => {
  const lines = analyzeText('hello\n\nпривет', 0.2);
  assert.equal(lines.length, 3);
  assert.equal(lines[1].totalLetters, 0);
  assert.equal(lines[1].mixed, false);
});

test('script ratios sort by count', () => {
  const ratios = scriptRatios(countScripts('abc де'));
  assert.deepEqual(ratios.map((entry) => entry.script), ['Latin', 'Cyrillic']);
});

test('recognises prompt extensions', () => {
  assert.equal(isPromptFile('prompts/a.md'), true);
  assert.equal(isPromptFile('src/a.ts'), false);
});
