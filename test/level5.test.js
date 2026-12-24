import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as climb from '../src/climb.js';
import { parseDialogue } from '../src/dialogue.js';

const DT = 1 / 60;
const { map } = climb;

/** Repeatable random numbers, so a failure can be replayed from its seed. */
function seeded(seed) {
  let s = seed * 7919 + 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const toward = (from, to, near = 3) => ({ left: to < from - near, right: to > from + near });

/** Steers through the air toward a ledge. `aim` is how far off center the player aims. */
const flight = (run, goal, aim) => ({ hold: true, ...toward(run.player.x, climb.ledgeAt(map.ledges[goal], run.clock).x + aim) });

/** Whether jumping right now would reach the goal unharmed. */
function jumpWorks(run, goal, aim = 0) {
  const copy = climb.copyRun(run);
  let input = { jump: true, ...flight(copy, goal, aim) };
  for (let t = 0; t < 1.3; t += DT) {
    for (const e of climb.step(copy, input, DT)) {
      if (e.type === 'hit' || e.type === 'fall') return false;
      if (e.type !== 'land') continue;
      if (copy.phase === 'summit') return true;
      return e.index === goal && (leanWorks(copy, -1) || leanWorks(copy, 1)); // not into a boulder's path
    }
    input = flight(copy, goal, aim);
  }
  return false;
}

/** Walks toward one side of the rock Alethia is on (-1 left, 1 right), stopping before the edge. */
function lean(run, side) {
  const rock = map.ledges[run.player.on];
  return toward(run.player.x, climb.ledgeAt(rock, run.clock).x + side * (rock.w / 2 - 1), 1);
}

/** Whether leaning that way avoids the boulder that is on its way. */
function leanWorks(run, side) {
  const copy = climb.copyRun(run);
  for (let t = 0; t < 2 && copy.player.on !== null; t += DT) {
    if (climb.step(copy, lean(copy, side), DT).some((e) => e.type === 'hit')) return false;
  }
  return true;
}

/** Climbs from rock to rock. `react` is seconds between decisions, and `slip` is the chance of botching a jump. */
function play(seed, { react = 0.1, slip = 0, hearts = climb.HEARTS, limit = 300 } = {}) {
  const run = climb.newRun();
  run.hearts = hearts;
  const dice = seeded(seed);
  const count = { hit: 0, fall: 0 };
  let wait = react;
  let goal = null;
  let aim = 0;
  let input = {};
  while (run.phase === 'play' && run.clock < limit) {
    const { player } = run;
    if (player.on !== null) {
      goal = Math.min(player.on + 1, map.ledges.length - 1);
      input = {};
      const here = climb.ledgeAt(map.ledges[player.on], run.clock);
      const next = climb.ledgeAt(map.ledges[goal], run.clock);
      const side = Math.sign(next.x - here.x) || 1; // wait at the edge nearest the next rock, unless a boulder is coming
      if (run.boulders.length) input = lean(run, leanWorks(run, side) ? side : -side);
      else if (Math.abs(next.x - here.x) > 30) input = lean(run, side);
      if ((wait -= DT) <= 0) {
        if (jumpWorks(run, goal)) {
          aim = dice() < slip ? (dice() < 0.5 ? -1 : 1) * (15 + dice() * 45) : 0;
          input = { jump: true, ...flight(run, goal, aim) };
          wait = react * (0.6 + dice() * 0.8);
        } else wait = 0.05;
      }
    } else if (goal !== null) input = flight(run, goal, aim);
    for (const e of climb.step(run, input, DT)) if (e.type in count) count[e.type] += 1;
  }
  return { phase: run.phase, seconds: run.clock, height: map.ground - run.player.y, ...count };
}
const average = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;

test('a careful climber always reaches the summit without losing a heart', () => {
  const times = [];
  for (let seed = 1; seed <= 25; seed++) {
    const { phase, seconds, height, hit, fall } = play(seed, { react: 0.1 + seed * 0.015 });
    assert.equal(phase, 'summit', `seed ${seed} stopped at ${height.toFixed(0)}`);
    assert.equal(hit + fall, 0, `seed ${seed}`);
    times.push(seconds);
  }
  console.log(`careful climb: ${Math.min(...times).toFixed(0)}-${Math.max(...times).toFixed(0)}s`);
});

test('mistakes cost hearts, but a slip now and then is forgiven', () => {
  const runs = Array.from({ length: 30 }, (_, i) => play(i + 1, { react: 0.5, slip: 0.15, hearts: 99 }));
  const lost = runs.map((r) => r.hit + r.fall);
  console.log(`average climber: ${average(runs.map((r) => r.seconds)).toFixed(0)}s, ${average(runs.map((r) => r.hit)).toFixed(2)} hits, ${average(runs.map((r) => r.fall)).toFixed(2)} falls, within 3 hearts ${lost.filter((n) => n < 3).length}/30`);
  assert.ok(runs.every((r) => r.phase === 'summit'));
  assert.ok(average(lost) > 0.4 && average(lost) < 3);
});

test('a boulder hits a climber who stands still, after a warning', () => {
  const run = climb.newRun();
  const index = map.ledges.findIndex((l) => l.h > 660 && l.kind === 'ledge');
  const { x, y } = climb.ledgeAt(map.ledges[index], 0);
  Object.assign(run.player, { x, y, on: index });
  run.view = y - 112;
  let warned = null;
  let hit = null;
  while (hit === null && run.clock < 10) {
    for (const e of climb.step(run, {}, DT)) {
      if (e.type === 'warning') warned ??= run.clock;
      if (e.type === 'hit') hit = run.clock;
    }
  }
  assert.ok(hit - warned >= 1.2, `${hit - warned}`);
});

test('sliding rocks carry the climber, and cracked rocks give way and return', () => {
  const run = climb.newRun();
  const slide = map.ledges.findIndex((l) => l.kind === 'slide');
  Object.assign(run.player, { ...climb.ledgeAt(map.ledges[slide], 0), on: slide });
  for (let t = 0; t < 3; t += DT) climb.step(run, {}, DT);
  assert.equal(run.player.on, slide);
  assert.ok(Math.abs(run.player.x - climb.ledgeAt(map.ledges[slide], run.clock).x) < 0.01);

  const crack = map.ledges.findIndex((l) => l.kind === 'crumble');
  const at = climb.ledgeAt(map.ledges[crack], 0);
  Object.assign(run.player, { x: at.x, y: at.y - 4, on: null, vy: 10 });
  run.view = at.y - 112;
  for (let t = 0; t < 0.4; t += DT) climb.step(run, {}, DT);
  assert.equal(run.player.on, crack);
  for (let t = 0; t < 0.9; t += DT) climb.step(run, {}, DT);
  assert.equal(run.player.on, null);
  for (let t = 0; t < 3; t += DT) climb.step(run, {}, DT);
  assert.equal(climb.crackState(run, crack), 'solid');
});

test('a fall costs one heart and returns to the last solid ledge', () => {
  const run = climb.newRun();
  run.lastSolid = 4;
  Object.assign(run.player, { x: 300, y: 1300, on: null });
  run.view = 1100;
  for (let t = 0; t < 2 && run.hearts === 3; t += DT) climb.step(run, {}, DT);
  assert.equal(run.hearts, 2);
  assert.equal(run.player.on, 4);
});

test('Nate keeps up without floating beside the rocks', () => {
  const run = climb.newRun();
  let worst = 0;
  const slide = map.ledges.findIndex((l) => l.kind === 'lift');
  Object.assign(run.player, { ...climb.ledgeAt(map.ledges[slide], 0), on: slide });
  run.view = run.player.y - 112;
  for (let t = 0; t < 6; t += DT) {
    climb.step(run, {}, DT);
    if (t > 1) worst = Math.max(worst, Math.abs(run.nate.y - climb.ledgeAt(map.ledges[slide], run.clock).y));
  }
  assert.ok(worst < 2.5, `${worst}`);
});

test('dialogue.txt has every conversation the climb needs', () => {
  const talk = parseDialogue(readFileSync(new URL('../src/dialogue.txt', import.meta.url), 'utf8'));
  for (const key of ['level5_intro', 'level5_summit']) assert.ok(talk[key].length > 0);
});
