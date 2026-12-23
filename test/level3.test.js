import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseDialogue } from '../src/dialogue.js';
import * as rules from '../src/sneak.js';

const { map } = rules;
const ENDS = [...map.checkpoints, map.door[0]];
const CELL = 8;
const TICK = CELL / 66; // seconds to walk one cell
const ROWS = Math.floor((map.limits[1] - map.limits[0]) / CELL) + 1;

/** The quickest unseen way through a section, trying every move. `extra` keeps it well clear of the light. */
function quickest(section, clock, { extra, bushes = true }) {
  const [startX, startY] = rules.STARTS[section];
  const columns = Math.ceil((startX - ENDS[section]) / CELL) + 4;
  const place = (cell) => [startX + 24 - Math.floor(cell / ROWS) * CELL, map.limits[0] + (cell % ROWS) * CELL];
  const open = [];
  const cover = [];
  for (let cell = 0; cell < columns * ROWS; cell++) {
    const [x, y] = place(cell);
    open.push(!rules.isBlocked(x, y));
    cover.push(bushes && Boolean(rules.bushAt(x, y)));
  }
  let here = new Set([3 * ROWS + Math.round((startY - map.limits[0]) / CELL)]);
  for (let time = 0; time < 90; time += TICK) {
    const cops = map.cops.map((_, i) => rules.copAt(i, clock + time)).filter((c) => c.x < startX + 120 && c.x > ENDS[section] - 120);
    const next = new Set();
    for (const cell of here) {
      for (const move of [0, ROWS, -ROWS, 1, -1]) {
        const to = cell + move;
        if (to < 0 || to >= open.length || next.has(to) || !open[to]) continue;
        if (Math.abs(move) === 1 && Math.floor(to / ROWS) !== Math.floor(cell / ROWS)) continue;
        const [x, y] = place(to);
        if (!cover[to] && time > rules.SAFE_SECONDS && cops.some((c) => rules.seenBy(c, x, y, extra))) continue;
        const done = section === 2 ? Math.abs(x - map.door[0]) < 14 && y < map.door[1] + 8 : x <= ENDS[section];
        if (done) return time;
        next.add(to);
      }
    }
    if (!next.size) return Infinity;
    here = next;
  }
  return Infinity;
}

const CLOCKS = [0, 7, 14, 21, 28, 35, 42, 49];

test('every section can be finished unseen, whenever Alethia arrives', () => {
  for (const section of [0, 1, 2]) {
    const times = CLOCKS.map((clock) => quickest(section, clock, { extra: 6 }));
    console.log(`section ${section + 1}: quickest careful run ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)}s of ${rules.SECTION_SECONDS[section]}s`);
    assert.ok(Math.max(...times) < rules.SECTION_SECONDS[section] * 0.6);
  }
});

test('walking straight home without hiding gets caught', () => {
  for (const section of [0, 1, 2]) {
    let caught = 0;
    for (const clock of CLOCKS) {
      const run = rules.newRun();
      Object.assign(run, { section, clock, hearts: 99 });
      [run.player.x, run.player.y] = rules.STARTS[section];
      let events = [];
      while (!events.length) events = rules.step(run, { left: run.player.x > map.door[0], up: run.player.x <= map.door[0] }, 1 / 60);
      caught += events[0] === 'caught';
    }
    console.log(`section ${section + 1}: caught ${caught} of ${CLOCKS.length} times`);
    assert.ok(caught >= 6);
  }
});

test('staying put runs out the clock and costs a heart', () => {
  const run = rules.newRun();
  let seconds = 0;
  let events = [];
  while (!events.length) {
    events = rules.step(run, {}, 1 / 60);
    seconds += 1 / 60;
  }
  assert.deepEqual(events, ['timeout']);
  assert.equal(run.hearts, 2);
  assert.ok(Math.abs(seconds - rules.SECTION_SECONDS[0]) < 0.1);
});

test('a bush hides Alethia from a light pointed straight at her', () => {
  const cop = rules.copAt(0, 5);
  const [bx, by] = map.bushes[0];
  const facing = { ...cop, x: bx - 40, y: by, angle: 0 };
  assert.ok(rules.seenBy(facing, bx, by));
  assert.ok(rules.bushAt(bx, by));
  assert.equal(rules.bushAt(bx + 40, by), undefined);
});

test('walls block the light', () => {
  const [x, y, w] = map.walls[0];
  const cop = { x: x - 20, y: y + 15, angle: 0 };
  assert.equal(rules.seenBy(cop, x + w + 20, y + 15), false);
  assert.equal(rules.seenBy({ ...cop, y: 120 }, x + w + 20, 120), true);
});

test('starting places, bushes and patrol routes are clear of walls and trees', () => {
  for (const [x, y] of [...rules.STARTS, ...map.bushes]) assert.equal(rules.isBlocked(x, y), false, `${x},${y}`);
  map.cops.forEach((_, i) => {
    for (let t = 0; t < 60; t += 0.25) {
      const { x, y } = rules.copAt(i, t);
      assert.equal(rules.isBlocked(x, y), false, `cop ${i} at ${x},${y}`);
    }
  });
});

test('starting places are never lit', () => {
  for (const [x, y] of rules.STARTS) {
    map.cops.forEach((_, i) => {
      for (let t = 0; t < 120; t += 0.1) assert.equal(rules.seenBy(rules.copAt(i, t), x, y), false, `cop ${i} at ${t}`);
    });
  }
});

test('dialogue.txt has every conversation Level 3 needs', () => {
  const talk = parseDialogue(readFileSync(new URL('../src/dialogue.txt', import.meta.url), 'utf8'));
  for (const key of ['level3_intro', 'level3_outro']) assert.ok(talk[key].length > 0);
});
