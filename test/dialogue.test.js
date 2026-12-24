import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDialogue } from '../src/dialogue.js';
import { STAGES } from '../src/jerry.js';

const talk = parseDialogue(readFileSync(new URL('../docs/dialogue.md', import.meta.url), 'utf8'));

test('dialogue.md has every conversation the game needs', () => {
  const levels = [1, 2, 3, 4, 5].map((n) => `before_level${n}`);
  const keys = [...levels, 'before_title', 'level5_intro', 'level6_intro', 'level6_outro', 'level6_taunts'];
  for (const n of [1, 2, 3, 4]) keys.push(`level${n}_intro`, `level${n}_outro`);
  for (const key of keys) assert.ok(talk[key]?.length > 0, `${key} is missing`);
});

test('Jerry has a taunt for each of his attacks', () => {
  assert.equal(talk.level6_taunts.length, STAGES.flat().length);
});

test('everything can be shown in the game font', () => {
  const words = Object.values(talk).flat().map((line) => line.text ?? line);
  for (const line of words) assert.match(line, /^[ -~]+$/);
});

test('each kind of heading and line is read correctly', () => {
  const script = '# Title\n## Black screen:\nMay 2025: they meet…\n## Level 1:\nNate: It’s 5:00!\n## level 1 ENDING\nNate: Bye\nTaunt 1: Ha!\n## Black screen\nThe end';
  assert.deepEqual(parseDialogue(script), {
    before_level1: ['May 2025: they meet...'],
    level1_intro: [{ name: 'Nate', text: "It's 5:00!" }],
    level1_outro: [{ name: 'Nate', text: 'Bye' }],
    level1_taunts: ['Ha!'],
    before_title: ['The end'],
  });
  assert.throws(() => parseDialogue('## Level 1\nno speaker here'));
  assert.throws(() => parseDialogue('## Somewhere else'));
});
