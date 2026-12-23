// The rules of Level 3, kept apart from the drawing so they can be tested.
// Distances are in game pixels on the ground, seen from above. Times are in seconds.
import map from './level3_map.json' with { type: 'json' };

export { map };
export const HEARTS = 3;
export const SECTION_SECONDS = [40, 50, 50]; // the clock for each stretch between checkpoints
export const BEAM = { length: 92, spread: 0.34 }; // spread is measured to each side
export const SAFE_SECONDS = 1.5; // after starting a section again
const CAUGHT_SECONDS = 1.4;
const TURN_SECONDS = 0.7;
const TOUCH = 13; // too close to a cop, even from behind
const SPEED = 66;
const NATE_SPEED = 100;
const NATE_BEHIND = 24;

export const TREE = { width: 10, height: 6 };
export const BENCH = { width: 26, height: 7 };

/** Everything solid, as [left, top, right, bottom]. Solid things block the flashlights too. */
export const SOLIDS = [
  ...[map.library, map.dorm, ...map.walls].map(([x, y, w, h]) => [x, y, x + w, y + h]),
  ...map.trees.map(([x, y]) => [x - TREE.width / 2, y - TREE.height, x + TREE.width / 2, y]),
  ...map.benches.map(([x, y]) => [x - BENCH.width / 2, y - BENCH.height, x + BENCH.width / 2, y]),
];

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const angleBetween = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------------------------------------------------------------- cops

/** Splits a there-and-back route into timed walks and turns. */
function planPatrol({ route, speed, wait }) {
  const stops = [...route, ...route.slice(1, -1).reverse()];
  const heading = (i) => {
    const [a, b] = [stops[i % stops.length], stops[(i + 1) % stops.length]];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  const parts = [];
  let total = 0;
  stops.forEach(([x, y], i) => {
    const [nx, ny] = stops[(i + 1) % stops.length];
    const walk = Math.hypot(nx - x, ny - y) / speed;
    parts.push({ start: total, seconds: walk, from: [x, y], to: [nx, ny], angle: heading(i), turn: 0, wait: 0, walking: true });
    total += walk;
    const turn = angleBetween(heading(i + 1), heading(i));
    parts.push({ start: total, seconds: wait + TURN_SECONDS, wait, from: [nx, ny], to: [nx, ny], angle: heading(i), turn, walking: false });
    total += wait + TURN_SECONDS;
  });
  return { parts, total };
}
const PATROLS = map.cops.map(planPatrol);

/** Where a cop is, and where the flashlight points, at a given time. */
export function copAt(index, time) {
  const { parts, total } = PATROLS[index];
  const t = time % total;
  const part = parts.findLast((p) => p.start <= t);
  const along = (t - part.start) / part.seconds;
  // At each end the cop stands still for a moment, then turns.
  const turned = part.turn ? clamp((t - part.start - part.wait) / TURN_SECONDS, 0, 1) : 0;
  return {
    x: part.from[0] + (part.to[0] - part.from[0]) * along,
    y: part.from[1] + (part.to[1] - part.from[1]) * along,
    angle: part.angle + part.turn * turned + map.cops[index].sweep * Math.sin(time * 1.7 + index),
    walking: part.walking,
  };
}

/** How far a ray travels before it meets something solid. */
export function rayLength(x, y, angle, length = BEAM.length) {
  const dx = Math.cos(angle) * length;
  const dy = Math.sin(angle) * length;
  let nearest = 1;
  for (const [left, top, right, bottom] of SOLIDS) {
    if (left > x + length || right < x - length) continue;
    let enter = 0;
    let leave = 1;
    for (const [from, move, low, high] of [[x, dx, left, right], [y, dy, top, bottom]]) {
      if (Math.abs(move) < 1e-9) {
        if (from < low || from > high) leave = -1;
        continue;
      }
      const a = (low - from) / move;
      const b = (high - from) / move;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter <= leave) nearest = Math.min(nearest, enter);
  }
  return nearest * length;
}

/** Whether a cop would see someone at x, y. `extra` widens the light, for cautious planning. */
export function seenBy(cop, x, y, extra = 0) {
  const distance = Math.hypot(x - cop.x, y - cop.y);
  if (distance < TOUCH + extra) return true;
  if (distance > BEAM.length + extra) return false;
  const angle = Math.atan2(y - cop.y, x - cop.x);
  if (Math.abs(angleBetween(angle, cop.angle)) > BEAM.spread + extra / 80) return false;
  return rayLength(cop.x, cop.y, angle, distance) >= distance - 0.01;
}

// ---------------------------------------------------------------- walking and hiding

/** The bush someone at x, y is hidden in, if any. */
export function bushAt(x, y) {
  return map.bushes.find(([bx, by]) => Math.abs(x - bx) < 21 && y > by - 15 && y < by + 3);
}

export function isBlocked(x, y) {
  if (y < map.limits[0] || y > map.limits[1] || x < 14 || x > map.width - 14) return true;
  return SOLIDS.some(([l, t, r, b]) => x > l - 6 && x < r + 6 && y > t - 1 && y < b + 4);
}

export function walk(player, input, dt) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  player.moving = Boolean(dx || dy);
  if (!player.moving) return;
  if (dx) player.facing = dx < 0 ? 'left' : 'right';
  else player.facing = dy < 0 ? 'up' : 'down';
  const pace = (SPEED * dt) / Math.hypot(dx, dy);
  if (!isBlocked(player.x + dx * pace, player.y)) player.x += dx * pace;
  if (!isBlocked(player.x, player.y + dy * pace)) player.y += dy * pace;
}

/** Nate walks where Alethia walked, a little behind, and ducks into the same bush. */
function moveNate(run, dt) {
  const { player, nate, trail } = run;
  const last = trail[trail.length - 1];
  if (Math.hypot(player.x - last.x, player.y - last.y) >= 2) trail.push({ x: player.x, y: player.y });
  while (trail.length > NATE_BEHIND / 2) trail.shift();
  const bush = bushAt(player.x, player.y);
  const goal = bush ? { x: bush[0] + (player.x >= bush[0] ? -13 : 13), y: bush[1] - 2 } : trail[0];
  const dx = goal.x - nate.x;
  const dy = goal.y - nate.y;
  const distance = Math.hypot(dx, dy);
  nate.moving = distance > 1.5;
  if (!nate.moving) return;
  const pace = Math.min(1, (NATE_SPEED * dt) / distance);
  nate.x += dx * pace;
  nate.y += dy * pace;
  nate.facing = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
}

// ---------------------------------------------------------------- the level

/** Where each section starts: the library, then the checkpoints. */
export const STARTS = [map.start, ...map.checkpoints.map((x) => [x, 120])];

export function newRun() {
  const run = { phase: 'play', section: 0, hearts: HEARTS, clock: 0, hidden: false, caughtBy: null };
  placeAtStart(run);
  return run;
}

function placeAtStart(run) {
  const [x, y] = STARTS[run.section];
  run.player = { x, y, facing: 'left', moving: false };
  run.nate = { x: x + NATE_BEHIND, y, facing: 'left', moving: false };
  run.trail = [{ x: x + NATE_BEHIND, y }, { x, y }];
  run.timeLeft = SECTION_SECONDS[run.section];
  run.safe = SAFE_SECONDS;
  run.caughtBy = null;
}

function loseHeart(run, cop) {
  run.hearts -= 1;
  run.caughtBy = cop;
  run.phase = run.hearts > 0 ? 'caught' : 'lost';
  run.pause = CAUGHT_SECONDS;
}

/** Advances the level by dt. Changes `run` and returns the names of what happened. */
export function step(run, input, dt) {
  if (run.phase === 'won' || run.phase === 'lost') return [];
  if (run.phase === 'caught') { // everything holds still, then the section starts again
    run.pause -= dt;
    if (run.pause > 0) return [];
    run.phase = 'play';
    placeAtStart(run);
    return ['restart'];
  }

  run.clock += dt;
  run.timeLeft -= dt;
  run.safe = Math.max(0, run.safe - dt);
  const { player } = run;
  walk(player, input, dt);
  moveNate(run, dt);
  run.hidden = Boolean(bushAt(player.x, player.y));

  const [doorX, doorY] = map.door;
  if (Math.abs(player.x - doorX) < 16 && player.y < doorY + 6) {
    run.phase = 'won';
    return ['won'];
  }
  if (!run.hidden && run.safe === 0) {
    const cop = map.cops.findIndex((_, i) => seenBy(copAt(i, run.clock), player.x, player.y));
    if (cop >= 0) {
      loseHeart(run, cop);
      return ['caught'];
    }
  }
  if (run.section < map.checkpoints.length && player.x <= map.checkpoints[run.section]) {
    run.section += 1;
    run.timeLeft = SECTION_SECONDS[run.section];
    return ['checkpoint'];
  }
  if (run.timeLeft <= 0) {
    loseHeart(run, null);
    return ['timeout'];
  }
  return [];
}
