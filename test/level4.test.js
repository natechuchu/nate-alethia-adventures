import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDialogue } from '../src/dialogue.js';
import * as drive from '../src/drive.js';

const DT = 1 / 60;

/** Repeatable random numbers, so a failure can be replayed from its seed. */
function seeded(seed) {
  let s = seed * 7919 + 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Drives the whole road. `sight` is how many seconds ahead the player reacts; `slip` is the chance of missing a row. */
function play(seed, { sight = 1, slip = 0, hearts = drive.HEARTS } = {}) {
  const run = drive.newRun(seeded(seed));
  run.hearts = hearts;
  const dice = seeded(seed + 500);
  const missed = new Map(run.rows.map((row) => [row, dice() < slip]));
  const hits = { country: 0, hills: 0, town: 0, campus: 0 };
  let seconds = 0;
  while (run.phase === 'play') {
    const next = run.rows.find((row) => row.s > run.s + drive.CAR);
    if (sight && next && next.s - run.s < sight * run.speed && !missed.get(next) && run.lane === Math.round(run.x)) {
      const blocked = (lane) => next.obstacles.some((o) => o.lane === lane);
      if (blocked(run.lane)) drive.steer(run, next.path > run.lane ? 1 : -1);
    }
    for (const event of drive.step(run, DT)) if (event.type === 'hit') hits[drive.stretchAt(run.s)] += 1;
    seconds += DT;
  }
  return { ...run, hits, seconds };
}
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

test('every drive can be finished without a hit, even with late reactions', () => {
  for (const seed of SEEDS) {
    const { phase, hearts } = play(seed, { sight: 0.7 });
    assert.equal(phase, 'won', `seed ${seed}`);
    assert.equal(hearts, 3, `seed ${seed}`);
  }
});

test('at least one lane is always clear, one lane change away', () => {
  for (const seed of SEEDS) {
    let path = 0;
    for (const row of drive.planRoad(seeded(seed))) {
      assert.ok(!row.obstacles.some((o) => o.lane === row.path));
      assert.ok(Math.abs(row.path - path) <= 1);
      path = row.path;
    }
  }
});

test('the drive takes two to two and a half minutes', () => {
  const { seconds } = play(1);
  console.log(`drive: ${seconds.toFixed(0)}s`);
  assert.ok(seconds > 120 && seconds < 155);
});

test('never steering loses', () => {
  for (const seed of SEEDS) assert.equal(play(seed, { sight: 0 }).phase, 'lost');
});

test('each stretch is harder than the one before', () => {
  const total = { country: 0, hills: 0, town: 0 };
  for (const seed of SEEDS) {
    const { hits } = play(seed, { slip: 0.12, hearts: 99 });
    for (const name of Object.keys(total)) total[name] += hits[name] / SEEDS.length;
  }
  console.log('player who misses 1 row in 8, hits:', Object.entries(total).map(([n, v]) => `${n} ${v.toFixed(2)}`).join(', '));
  assert.ok(total.country < total.hills && total.hills < total.town);
});

test('a hit costs one heart and gives a moment of safety', () => {
  const run = drive.newRun(seeded(1));
  Object.assign(run, { s: 100, speed: 20, obstacles: [{ s: 102, lane: 0 }, { s: 105, lane: 0 }] });
  for (let t = 0; t < 1; t += DT) drive.step(run, DT);
  assert.equal(run.hearts, 2);
});

test('the car pulls over in front of the dorm entrance', () => {
  const run = play(3);
  assert.equal(run.x, -1);
  assert.ok(run.speed < 5);
});

test('dialogue.txt has every conversation Level 4 needs', () => {
  const talk = parseDialogue(readFileSync(new URL('../src/dialogue.txt', import.meta.url), 'utf8'));
  for (const key of ['level4_intro', 'level4_outro']) assert.ok(talk[key].length > 0);
});
