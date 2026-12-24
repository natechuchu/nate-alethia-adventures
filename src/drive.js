// The rules of Level 4, kept apart from the drawing so they can be tested.
// Distances are along the road. Times are in seconds. Lanes are -1 (left), 0 and 1 (right).
import road from './level4_road.json' with { type: 'json' };

export { road };
export const HEARTS = 3;
export const SAFE_SECONDS = 1.8; // after a hit
export const CAR = 0.65; // how far the car is ahead of the bottom of the screen
export const LANE_SECONDS = 0.2; // to change one lane
const HILLS = 900;
const BRAKING = 70; // where the car starts to slow for the dorm
const OBSTACLES = ['cone', 'barrier', 'spikes'];

/** Which part of the drive a distance is in. */
export function stretchAt(s) {
  if (s < HILLS) return 'country';
  if (s < road.town) return 'hills';
  return s < road.campus ? 'town' : 'campus';
}

/** Cruising speed, which rises along the way. */
export function speedAt(s) {
  const cruise = 24 + 9.5 * Math.min(1, s / road.town);
  const left = road.length - s;
  return left < BRAKING ? Math.max(3, cruise * Math.sqrt(Math.max(0, left) / BRAKING)) : cruise;
}

/** How sharply the road bends, from -1 (left) to 1 (right). It only winds in the hills. */
export function bendAt(s) {
  const t = (s - HILLS) / (road.town - HILLS);
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(t * Math.PI) ** 0.7 * Math.sin(t * Math.PI * 7);
}

const LAYOUT = {
  country: { gap: 46, two: 0 }, // one obstacle at a time
  hills: { gap: 40, two: 0.6 }, // often two lanes at once
  town: { gap: 31, two: 0.9 }, // quick changes in a row, with a rest after every few
};

/**
 * Places the obstacles. A clear path runs through them that never needs more than
 * one lane change between rows, so every drive can be finished without a hit.
 */
export function planRoad(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const rows = [];
  let path = 0;
  let s = 130;
  let sameLane = 0;
  while (s < road.campus - 40) {
    const { gap, two } = LAYOUT[stretchAt(s)];
    const before = path;
    // Stay in one lane for two rows at most, so that sitting still never works for long.
    if (sameLane >= 1 || random() < 0.65) path = path === 0 ? pick([-1, 1]) : 0;
    sameLane = path === before ? sameLane + 1 : 0;
    const others = [-1, 0, 1].filter((lane) => lane !== path);
    const single = path === before ? pick(others) : before; // a lone obstacle sits where the car probably is
    const lanes = random() < two ? others : [single];
    rows.push({ s, path, obstacles: lanes.map((lane) => ({ s, lane, kind: pick(OBSTACLES) })) });
    s += gap + (stretchAt(s) === 'town' && rows.length % 5 === 0 ? 26 : 0) + random() * 6;
  }
  return rows;
}

export function newRun(random = Math.random) {
  const rows = planRoad(random);
  return {
    phase: 'play', s: 0, speed: 0, hearts: HEARTS, safe: 0,
    lane: 0, x: 0, // the lane the car is heading for, and where it is now
    rows, obstacles: rows.flatMap((row) => row.obstacles),
  };
}

/** Heads for the next lane on that side. */
export function steer(run, side) {
  if (run.phase === 'play' && run.s < road.length - BRAKING) run.lane = Math.min(1, Math.max(-1, run.lane + side));
}

/** Advances the drive by dt. Changes `run` and returns what happened, such as { type: 'hit', obstacle }. */
export function step(run, dt) {
  if (run.phase !== 'play') return [];
  const events = [];
  const from = run.s;
  const target = speedAt(run.s);
  run.speed += Math.max(-60 * dt, Math.min(14 * dt, target - run.speed)); // pulls away smoothly
  run.s = Math.min(road.length, run.s + run.speed * dt);
  run.safe = Math.max(0, run.safe - dt);
  if (run.s >= road.length - BRAKING) run.lane = -1; // pulls over at the entrance
  const reach = dt / LANE_SECONDS;
  run.x += Math.max(-reach, Math.min(reach, run.lane - run.x));

  if (stretchAt(from) !== stretchAt(run.s)) events.push({ type: 'stretch', name: stretchAt(run.s) });
  for (const obstacle of run.obstacles) {
    if (obstacle.hit || run.safe > 0) continue;
    if (obstacle.s < from + CAR - 0.4 || obstacle.s > run.s + CAR + 0.4) continue;
    if (Math.abs(obstacle.lane - run.x) > 0.5) continue;
    obstacle.hit = true;
    run.hearts -= 1;
    run.safe = SAFE_SECONDS;
    run.speed *= 0.6;
    events.push({ type: 'hit', obstacle });
    if (run.hearts === 0) {
      run.phase = 'lost';
      return events;
    }
  }
  if (run.s >= road.length) {
    run.phase = 'won';
    events.push({ type: 'won' });
  }
  return events;
}
