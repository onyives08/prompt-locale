import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeText } from '../src/detector.ts';

test('a script exactly at the threshold counts', () => {
  const [line] = analyzeText('abcd привет', 0.4);
  assert.equal(line.mixed, true);
  assert.deepEqual(line.mixedScripts, ['Cyrillic', 'Latin']);
});

test('a script just below the threshold is ignored', () => {
  const [line] = analyzeText('abcd привет', 0.41);
  assert.equal(line.mixed, false);
});
