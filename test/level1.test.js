import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as rules from '../src/basketball.js';
import { parseDialogue } from '../src/dialogue.js';

/** Plays one shot against a hoop that keeps moving, and says whether it went in. */
function shoot(power, stage, phase) {
  const ball = rules.launch(power);
  for (let t = 0; t < 5; t += 1 / 120) {
    phase += rules.HOOP_SPEED[stage] / 120;
    const event = rules.stepBall(ball, rules.hoopAt(stage, phase), 1 / 120);
    if (event === 'score') return true;
    if (event === 'floor') return false;
  }
  throw new Error('the ball never landed');
}

test('every hoop position in every stage has a fair range of winning power', () => {
  for (const stage of [0, 1, 2]) {
    let least = 1;
    let total = 0;
    let count = 0;
    for (let phase = 0; phase < 40; phase += 0.25) {
      let good = 0;
      for (let p = 0; p <= 1; p += 0.01) if (shoot(p, stage, phase)) good += 1;
      least = Math.min(least, good / 101);
      total += good / 101;
      count += 1;
    }
    console.log(`stage ${stage + 1}: narrowest ${(least * 100).toFixed(0)}%, average ${((total / count) * 100).toFixed(0)}% of the bar`);
    assert.ok(least >= 0.05, `stage ${stage + 1} has a moment where only ${least} of the bar scores`);
  }
});

test('the weakest and strongest shots miss', () => {
  assert.equal(shoot(0, 0, 0), false);
  assert.equal(shoot(1, 0, 0), false);
});

test('power fills, then drains', () => {
  assert.equal(rules.powerAt(0), 0);
  assert.equal(rules.powerAt(1.4), 1);
  assert.ok(Math.abs(rules.powerAt(2.1) - 0.5) < 1e-9);
});

test('ten baskets win', () => {
  const game = rules.newGame();
  for (let i = 0; i < 9; i++) assert.equal(rules.recordShot(game, true), null);
  assert.equal(rules.recordShot(game, true), 'won');
});

test('three misses in a row cost a heart, and three hearts lose the level', () => {
  const game = rules.newGame();
  const miss = () => rules.recordShot(game, false);
  assert.deepEqual([miss(), miss()], [null, null]);
  rules.recordShot(game, true); // a basket resets the count
  assert.deepEqual([miss(), miss(), miss()], [null, null, 'heart']);
  assert.deepEqual([miss(), miss(), miss()], [null, null, 'heart']);
  assert.deepEqual([miss(), miss(), miss()], [null, null, 'lost']);
});

test('dialogue.txt has every conversation Level 1 needs', () => {
  const talk = parseDialogue(readFileSync(new URL('../src/dialogue.txt', import.meta.url), 'utf8'));
  for (const key of ['level1_intro', 'level1_outro']) assert.ok(talk[key].length > 0);
  assert.throws(() => parseDialogue('[a]\nno speaker here'));
});

test('after the warm-up stage, one memorized power is not enough', () => {
  for (const stage of [1, 2]) {
    for (let p = 0; p <= 1; p += 0.02) {
      let made = 0;
      let shots = 0;
      for (let phase = 0; phase < 60; phase += 0.3) { made += shoot(p, stage, phase); shots += 1; }
      assert.ok(made / shots < 0.7, `stage ${stage + 1}: power ${p.toFixed(2)} scores ${((100 * made) / shots).toFixed(0)}% of the time`);
    }
  }
});

test('the dotted arc matches where the ball really goes', () => {
  const farAway = { x: 9999, y: 0 };
  for (const power of [0, 0.5, 1]) {
    const ball = rules.launch(power);
    for (const point of rules.pathFor(power, 0.1)) {
      for (let i = 0; i < 12; i++) rules.stepBall(ball, farAway, 1 / 120);
      assert.ok(Math.hypot(ball.x - point.x, ball.y - point.y) < 3, `off by too much at power ${power}`);
    }
  }
});
