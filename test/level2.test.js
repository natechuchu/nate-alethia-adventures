import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDialogue } from '../src/dialogue.js';
import * as rules from '../src/messages.js';

const DT = 1 / 60;

/** Repeatable random numbers, so a failure can be replayed from its seed. */
function seeded(seed) {
  let s = seed * 7919 + 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const MOVES = [{}, { left: true }, { right: true }, { jump: true }, { left: true, jump: true }, { right: true, jump: true }];

/** How long a move stays safe if nothing new is thrown. Looks 0.9 seconds ahead. */
function safety(run, move) {
  const copy = { ...run, hearts: 99, safe: 0, nextThrow: Infinity, player: { ...run.player }, messages: run.messages.map((m) => ({ ...m })) };
  for (let t = 0; t < 0.9; t += DT) {
    // Hold the direction for a moment, then stand still.
    const input = t < 0.45 ? { ...move, jump: move.jump && t === 0 } : {};
    if (rules.step(copy, input, DT).some((e) => e.type === 'hit')) return t;
  }
  return 1 - Math.abs(copy.player.x - 160) / 2000; // when all is safe, prefer the middle
}

/** Plays the level. `react` is seconds between decisions; `slip` is the chance of a random one. */
function play(seed, { react, slip, bot = true, hearts = rules.HEARTS }) {
  const run = rules.newRun(seeded(seed));
  run.hearts = hearts;
  const dice = seeded(seed + 999);
  const hits = [0, 0, 0];
  let move = {};
  let wait = 0;
  while (run.phase !== 'won' && run.phase !== 'lost') {
    let jump = false;
    if (bot && (wait -= DT) <= 0) {
      wait = react;
      move = dice() < slip ? MOVES[Math.floor(dice() * 6)] : MOVES.reduce((best, m) => (safety(run, m) > safety(run, best) ? m : best));
      jump = Boolean(move.jump);
    }
    for (const e of rules.step(run, { ...move, jump }, DT)) if (e.type === 'hit') hits[run.wave] += 1;
  }
  return { phase: run.phase, wave: run.wave, hits };
}

test('every wave can be survived with quick reactions', () => {
  let won = 0;
  for (let seed = 1; seed <= 12; seed++) won += play(seed, { react: 0.1, slip: 0 }).phase === 'won';
  console.log(`quick player: won ${won}/12`);
  assert.ok(won >= 11);
});

test('standing still loses, so the messages matter', () => {
  for (let seed = 1; seed <= 12; seed++) assert.equal(play(seed, { bot: false }).phase, 'lost');
});

test('each wave is harder than the one before', () => {
  const rate = [0, 0, 0];
  for (let seed = 1; seed <= 24; seed++) {
    play(seed, { react: 0.25, slip: 0.15, hearts: 99 }).hits.forEach((h, wave) => { rate[wave] += h / 24; });
  }
  console.log('average player, hits per wave:', rate.map((r) => r.toFixed(2)).join(', '));
  assert.ok(rate[0] < rate[1] && rate[1] < rate[2]);
});

test('waves last 40 seconds each', () => {
  assert.equal(rules.WAVE_SECONDS, 40);
  assert.equal(rules.WAVES.length, 3);
});

/** Whether a slider hits Alethia when she jumps with it `distance` away (null: she never jumps). */
function sliderHits(wave, distance) {
  const run = rules.newRun(() => 0.9);
  Object.assign(run, { phase: 'play', wave, nextThrow: Infinity });
  run.player.x = 160;
  const m = rules.throwMessage(run, 'slide');
  let jumped = distance === null;
  for (let t = 0; t < 6; t += 1 / 120) {
    const jump = !jumped && m.stage === 'sliding' && Math.abs(m.x - 160) <= distance;
    jumped ||= jump;
    if (rules.step(run, { jump }, 1 / 120).some((e) => e.type === 'hit')) return true;
  }
  return false;
}

test('sliders hit a player who stands still, and leave fair time to jump', () => {
  for (const wave of [1, 2]) {
    assert.equal(sliderHits(wave, null), true);
    let pixels = 0;
    for (let distance = 5; distance < 90; distance++) if (!sliderHits(wave, distance)) pixels += 1;
    const seconds = pixels / (55 + rules.WAVES[wave].drift);
    console.log(`wave ${wave + 1}: ${seconds.toFixed(2)}s window to jump a slider`);
    assert.ok(seconds >= 0.3);
  }
});

test('waves 2 and 3 always have at least six sliders, without long waits', () => {
  for (const wave of [1, 2]) {
    let fewest = Infinity;
    let longest = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const run = rules.newRun(seeded(seed));
      Object.assign(run, { phase: 'play', wave, hearts: Infinity });
      const dice = seeded(seed + 5000);
      let move = {};
      let count = 0;
      let last = 0;
      for (let frame = 0; run.phase === 'play'; frame++) {
        if (frame % 24 === 0) move = MOVES[Math.floor(dice() * 3)];
        const { time } = run;
        for (const e of rules.step(run, move, DT)) {
          if (e.type !== 'throw' || e.message.kind !== 'slide') continue;
          count += 1;
          longest = Math.max(longest, time - last);
          last = time;
        }
      }
      fewest = Math.min(fewest, count);
    }
    console.log(`wave ${wave + 1}: at least ${fewest} sliders, longest wait ${longest.toFixed(1)}s`);
    assert.ok(fewest >= 6);
    assert.ok(longest < 11); // none are forced in the last seconds, when they could not cross the lawn
  }
});

test('a hit gives a moment of safety', () => {
  const run = rules.newRun(() => 0.5);
  Object.assign(run, { phase: 'play', nextThrow: Infinity });
  for (let i = 0; i < 2; i++) run.messages.push({ id: i, kind: 'text', age: 0, x: run.player.x, y: 150, vx: 0, vy: 0, gravity: 0 });
  rules.step(run, {}, DT);
  assert.equal(run.hearts, 2);
});

test('dialogue.txt has every conversation Level 2 needs', () => {
  const talk = parseDialogue(readFileSync(new URL('../src/dialogue.txt', import.meta.url), 'utf8'));
  for (const key of ['level2_intro', 'level2_outro']) assert.ok(talk[key].length > 0);
});
