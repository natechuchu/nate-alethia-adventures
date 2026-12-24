// The rules of Level 5, the climb, kept apart from the drawing so they can be tested.
// Distances are in game pixels, y grows downward, and times are in seconds.
import map from './level5_climb.json' with { type: 'json' };

export { map };
export const HEARTS = 3;
export const SAFE_SECONDS = 1.5; // after a hit or a fall
export const WARNING_SECONDS = 1; // before a boulder drops
export const SHAKE_SECONDS = 1; // how long a cracked rock holds
export const BOULDER = 11; // radius
const GONE_SECONDS = 2.5; // before a cracked rock comes back

const RUN_SPEED = 105;
const JUMP_SPEED = 268;
const GRAVITY = 640;
const LATE_JUMP = 0.1; // you can still jump this long after running off an edge
const EARLY_JUMP = 0.12; // a press this long before landing still counts
const BODY = { halfWidth: 6, height: 36 };
const SCREEN = 180;
const FEET_AT = 112; // how far down the screen Alethia is kept while climbing
const NATE_DELAY = 0.45;

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const START_VIEW = map.height - SCREEN;
const SUMMIT = map.ledges.length - 1;

/** Where a ledge is at a given time. y is its flat top. */
export function ledgeAt(ledge, clock) {
  const y = map.ground - ledge.h;
  if (!ledge.range) return { x: ledge.x, y };
  const swing = ledge.range * Math.sin((clock / ledge.seconds) * Math.PI * 2);
  return ledge.kind === 'lift' ? { x: ledge.x, y: y + swing } : { x: ledge.x + swing, y };
}

export function newRun() {
  const player = { x: 70, y: map.ground, vy: 0, facing: 1, moving: false, on: 0, air: 0 };
  return {
    clock: 0,
    phase: 'play', // or 'lost' or 'summit'
    hearts: HEARTS,
    safe: 0,
    view: START_VIEW, // the top edge of the screen. It only moves up
    player,
    wantsJump: 0,
    lastSolid: 0,
    cracks: new Map(), // cracked rocks that were stepped on, and when
    boulders: [],
    nextBoulder: 0,
    trail: [],
    nate: { x: 34, y: map.ground, facing: 1, moving: false, airborne: false, slip: { x: 0, y: 0 } },
  };
}

/** A copy that can be played forward without changing the original. */
export const copyRun = (run) => ({
  ...run,
  player: { ...run.player },
  cracks: new Map(run.cracks),
  boulders: run.boulders.map((b) => ({ ...b })),
  trail: [],
  nate: { ...run.nate, slip: { ...run.nate.slip } },
});

/** 'solid', 'shaking', or 'gone'. */
export function crackState(run, index) {
  const since = run.clock - (run.cracks.get(index) ?? Infinity);
  if (!(since >= 0) || since > SHAKE_SECONDS + GONE_SECONDS) return 'solid';
  return since < SHAKE_SECONDS ? 'shaking' : 'gone';
}

const over = (ledge, at, x) => Math.abs(x - at.x) < ledge.w / 2 + BODY.halfWidth - 2;

function movePlayer(run, input, dt, events) {
  const { player } = run;
  const before = run.clock - dt;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  player.moving = dir !== 0;
  if (dir) player.facing = dir;
  run.wantsJump = input.jump ? EARLY_JUMP : Math.max(0, run.wantsJump - dt);

  if (player.on !== null) { // ride along with the rock
    const [was, now] = [ledgeAt(map.ledges[player.on], before), ledgeAt(map.ledges[player.on], run.clock)];
    player.x += now.x - was.x;
    player.y = now.y;
  }
  player.x = clamp(player.x + dir * RUN_SPEED * dt, 8, 312);
  if (player.on !== null) {
    const ledge = map.ledges[player.on];
    if (!over(ledge, ledgeAt(ledge, run.clock), player.x) || crackState(run, player.on) === 'gone') player.on = null;
    player.air = 0;
    player.vy = 0;
  } else player.air += dt;

  if (run.wantsJump > 0 && player.air < LATE_JUMP) {
    Object.assign(player, { vy: -JUMP_SPEED, on: null, air: LATE_JUMP });
    run.wantsJump = 0;
    events.push({ type: 'jump' });
  }
  if (player.on !== null) return;
  if (!input.hold && player.vy < -110) player.vy = -110; // letting go early makes a smaller jump
  const from = player.y;
  player.vy = Math.min(player.vy + GRAVITY * dt, 420);
  player.y += player.vy * dt;
  if (player.vy <= 0) return;
  // Rocks can be jumped through from below, and landed on from above.
  map.ledges.forEach((ledge, i) => {
    if (player.on !== null || crackState(run, i) === 'gone') return;
    const at = ledgeAt(ledge, run.clock);
    if (from > ledgeAt(ledge, before).y + 0.5 || player.y < at.y || !over(ledge, at, player.x)) return;
    Object.assign(player, { y: at.y, vy: 0, on: i, air: 0 });
    if (['ground', 'ledge'].includes(ledge.kind)) run.lastSolid = i;
    if (ledge.kind === 'crumble' && crackState(run, i) === 'solid') {
      run.cracks.set(i, run.clock);
      events.push({ type: 'crack', index: i });
    }
    events.push({ type: 'land', index: i });
  });
}

function moveBoulders(run, dt, events) {
  const { player } = run;
  const climbed = map.ground - player.y;
  const zone = map.boulders.find((b) => climbed >= b.from && climbed < b.to);
  if (!zone) run.nextBoulder = run.clock + 1.2;
  else if (run.clock >= run.nextBoulder) {
    // Aimed at where Alethia is now, so she is always safe if she keeps moving.
    run.boulders.push({ x: player.x, y: null, vy: 60, wait: WARNING_SECONDS, spin: 0 });
    run.nextBoulder = run.clock + zone.every;
    events.push({ type: 'warning' });
  }
  run.boulders = run.boulders.filter((b) => {
    if (b.wait > 0) {
      b.wait -= dt;
      if (b.wait <= 0) b.y = run.view - BOULDER;
      return true;
    }
    b.vy = Math.min(b.vy + 420 * dt, 230);
    b.y += b.vy * dt;
    b.spin += dt;
    const touching = Math.abs(b.x - player.x) < BODY.halfWidth + BOULDER - 4
      && b.y + BOULDER - 3 > player.y - BODY.height && b.y - BOULDER + 3 < player.y;
    if (touching && run.safe <= 0) {
      loseHeart(run, 'hit', events, b);
      return false;
    }
    return b.y < run.view + SCREEN + 30;
  });
}

function loseHeart(run, type, events, boulder) {
  run.hearts -= 1;
  run.safe = SAFE_SECONDS;
  if (run.hearts <= 0) run.phase = 'lost';
  events.push({ type, boulder });
}

/** Nate copies Alethia's path a moment later. On a moving rock he keeps his place on the rock, not on the screen. */
function moveNate(run, dt) {
  const { player, trail, nate } = run;
  trail.push({ clock: run.clock, x: player.x, y: player.y, on: player.on, facing: player.facing, moving: player.moving });
  while (trail.length > 1 && trail[1].clock <= run.clock - NATE_DELAY) trail.shift();
  const step = trail[0];
  if (step.clock > run.clock - NATE_DELAY) return;
  let goal = nate.slip;
  if (step.on !== null) {
    const [was, now] = [ledgeAt(map.ledges[step.on], step.clock), ledgeAt(map.ledges[step.on], run.clock)];
    goal = { x: now.x - was.x, y: now.y - was.y };
  }
  const ease = Math.min(1, dt * 14);
  nate.slip = { x: nate.slip.x + (goal.x - nate.slip.x) * ease, y: nate.slip.y + (goal.y - nate.slip.y) * ease };
  let side = 0;
  if (step.on !== null && !step.moving) { // stand beside her, but not off the edge
    const rock = map.ledges[step.on];
    const room = rock.w / 2 - 3;
    const middle = ledgeAt(rock, step.clock).x;
    side = clamp(step.x - step.facing * 18, middle - room, middle + room) - step.x;
  }
  nate.offset = (nate.offset ?? -36) + (side - (nate.offset ?? -36)) * Math.min(1, dt * 6);
  Object.assign(nate, { x: step.x + nate.slip.x + nate.offset, y: step.y + nate.slip.y, facing: step.facing, moving: step.moving, airborne: step.on === null });
}

/** Puts Alethia back on the last solid ledge she stood on. */
function climbBack(run) {
  const { x, y } = ledgeAt(map.ledges[run.lastSolid], run.clock);
  Object.assign(run.player, { x, y, vy: 0, on: run.lastSolid, air: 0 });
  Object.assign(run, { view: clamp(y - FEET_AT, 0, START_VIEW), boulders: [], trail: [], nextBoulder: run.clock + 2 });
  Object.assign(run.nate, { x: x - 9, y, slip: { x: 0, y: 0 }, offset: -9, airborne: false });
}

/** Advances the climb by dt. `input.jump` is a new press, and `input.hold` is true while it is held. */
export function step(run, input, dt) {
  const events = [];
  if (run.phase !== 'play') return events;
  run.clock += dt;
  run.safe = Math.max(0, run.safe - dt);
  movePlayer(run, input, dt, events);
  const { player } = run;
  const goal = clamp(player.y - FEET_AT, 0, START_VIEW);
  if (goal < run.view) run.view += (goal - run.view) * Math.min(1, dt * 5);
  moveBoulders(run, dt, events);
  if (player.y > run.view + SCREEN + 20) {
    loseHeart(run, 'fall', events);
    if (run.phase === 'play') climbBack(run);
  }
  moveNate(run, dt);
  if (player.on === SUMMIT && run.phase === 'play') {
    run.phase = 'summit';
    events.push({ type: 'summit' });
  }
  return events;
}
