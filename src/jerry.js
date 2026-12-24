// The rules of Level 6, the fight with Jerry the gummy bear, kept apart from the drawing so they can be tested.
// It runs in turns: Jerry taunts, throws candy for a while, then gets tired. Nate can shoot the whole time.
import { movePlayer } from './messages.js';

export const HEARTS = 3;
export const HEALTH = 210;
export const SAFE_SECONDS = 1.5; // after a hit
export const TAUNT_SECONDS = 1.8;
export const ATTACK_SECONDS = 7;
export const TIRED_SECONDS = 2.8; // each shot does double damage
export const JERRY = { x: 262, hand: { x: 234, y: 112 } };
export const AREA = { ground: 150, left: 16, right: 204 };

/** every: seconds between shots. damage: what one shot takes off Jerry's health. A rocket flies through any candy. */
export const WEAPONS = {
  blaster: { every: 0.36, speed: 270, damage: 1 },
  rocket: { every: 1.5, speed: 220, damage: 10 }, // an easter egg
};
const MUZZLE = { x: 20, y: -22 }; // where shots start, measured from Nate's feet
const JERRY_EDGE = JERRY.x - 20;
const BODY = { halfWidth: 6, height: 36 };
const FORGIVE = 2;

/** r: size. shots: how many it takes to break it, or Infinity if they only bounce off. */
export const CANDY = {
  drop: { r: 6, shots: 1 }, ball: { r: 6, shots: 3 }, bean: { r: 4, shots: 1 }, mint: { r: 8, shots: Infinity }, jaw: { r: 13, shots: Infinity },
};

/** Lobs a candy so that it lands at `to`. */
function lob(kind, to, seconds, extra) {
  const { x, y } = JERRY.hand;
  const gravity = 300;
  const drop = AREA.ground - CANDY[kind].r - y;
  return { kind, x, y, vx: (to - x) / seconds, vy: drop / seconds - (gravity * seconds) / 2, gravity, ...extra };
}
const near = (run, spread) => Math.min(208, Math.max(10, run.player.x + (run.random() - 0.5) * spread));
const lowMint = () => ({ kind: 'mint', x: JERRY.hand.x, y: AREA.ground - 8, vx: -125, vy: 0, gravity: 0 });

/** Each attack: seconds between throws, and what is thrown. */
export const ATTACKS = {
  gumdrops: { every: 0.8, make: (run) => lob('drop', near(run, 60), 1.15) },
  gumballs: { every: 0.95, make: (run) => lob('ball', 190, 0.6, { bounce: 118, roll: -(75 + run.random() * 45) }) },
  mints: {
    every: 1.15, // some roll along the ground, and others fly by just over his head
    make: (run) => (run.random() < 0.6 ? lowMint() : { ...lowMint(), y: AREA.ground - 53 }),
  },
  rain: {
    every: 0.3,
    make: (run) => ({ kind: 'bean', x: run.random() < 0.3 ? near(run, 20) : 10 + run.random() * 200, y: -6, vx: 0, vy: 95, gravity: 0 }),
  },
  jawbreakers: { every: 1.6, make: (run) => lob('jaw', 180, 0.7, { bounce: 190, roll: -(70 + run.random() * 40) }) },
  storm: { every: 0.7, make: (run) => (run.throws % 3 === 2 ? lowMint() : lob('drop', near(run, 70), 1.1)) },
};
/** Which attacks Jerry uses, from full health down to his last third. */
export const STAGES = [['gumdrops', 'gumballs'], ['mints', 'rain'], ['jawbreakers', 'storm']];

export function newFight(random = Math.random) {
  return {
    random,
    phase: 'taunt', // then 'attack' and 'tired', over and over; 'won' or 'lost' at the end
    time: 0,
    turn: 0,
    stage: 0,
    used: 0, // attacks used in this stage
    attack: STAGES[0][0],
    throws: 0,
    nextThrow: 0,
    health: HEALTH,
    hearts: HEARTS,
    safe: 0,
    weapon: 'blaster',
    cooldown: 0, // seconds until Nate can fire again
    player: { x: 60, y: AREA.ground, vy: 0, facing: 1, moving: false },
    candy: [],
    shots: [],
    nextId: 1,
  };
}

const stageFor = (health) => Math.min(2, Math.floor(((HEALTH - health) / HEALTH) * 3));

function nextPhase(run, events) {
  run.time = 0;
  if (run.phase === 'taunt') Object.assign(run, { phase: 'attack', throws: 0, nextThrow: 0 });
  else if (run.phase === 'attack') run.phase = 'tired';
  else {
    // He moves on to harder candy as his health drops, but only after using both attacks of a stage.
    const stage = run.used > 0 && stageFor(run.health) > run.stage ? run.stage + 1 : run.stage;
    run.used = stage === run.stage ? run.used + 1 : 0;
    Object.assign(run, { phase: 'taunt', turn: run.turn + 1, stage });
    run.attack = STAGES[stage][run.used % STAGES[stage].length];
  }
  events.push({ type: run.phase });
}

function moveCandy(c, dt) {
  c.vy += c.gravity * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  const floor = AREA.ground - CANDY[c.kind].r;
  if (c.y >= floor && c.vy > 0) {
    if (!c.bounce) return false;
    Object.assign(c, { y: floor, vy: -c.bounce, vx: c.roll });
  }
  return c.x > -20;
}

function touches(c, player) {
  const r = CANDY[c.kind].r - FORGIVE;
  // The nearest point of Nate's body to the middle of the candy.
  const dx = Math.max(0, Math.abs(c.x - player.x) - BODY.halfWidth);
  const dy = Math.max(player.y - BODY.height - c.y, 0, c.y - player.y);
  return dx * dx + dy * dy < r * r;
}

/** Swaps between the blaster and the rocket launcher. A reload that has started still has to finish. */
export function switchWeapon(run) {
  run.weapon = run.weapon === 'blaster' ? 'rocket' : 'blaster';
}

function moveShots(run, input, dt, events) {
  run.cooldown = Math.max(0, run.cooldown - dt);
  if (input.fire && run.cooldown === 0) {
    run.cooldown = WEAPONS[run.weapon].every;
    run.shots.push({ id: run.nextId++, weapon: run.weapon, x: run.player.x + MUZZLE.x, y: run.player.y + MUZZLE.y });
    events.push({ type: 'fire' });
  }
  run.shots = run.shots.filter((shot) => {
    const { speed, damage: power } = WEAPONS[shot.weapon];
    shot.x += speed * dt;
    const inTheWay = (c) => Math.hypot(c.x - shot.x, c.y - shot.y) < CANDY[c.kind].r + 4;
    if (shot.weapon === 'rocket') {
      for (const candy of run.candy.filter(inTheWay)) events.push({ type: 'pop', candy });
      run.candy = run.candy.filter((c) => !inTheWay(c));
    }
    const blocker = run.candy.find(inTheWay);
    if (blocker) {
      blocker.cracks = (blocker.cracks ?? 0) + 1;
      if (blocker.cracks >= CANDY[blocker.kind].shots) {
        run.candy.splice(run.candy.indexOf(blocker), 1);
        events.push({ type: 'pop', candy: blocker });
      } else events.push({ type: 'clink', shot, candy: blocker });
      return false;
    }
    if (shot.x < JERRY_EDGE) return true;
    const damage = run.phase === 'tired' ? 2 * power : power;
    run.health = Math.max(0, run.health - damage);
    events.push({ type: 'damage', damage, shot });
    return false;
  });
}

/** Advances the fight by dt. `input.jump` is a new press; `input.fire` is true while the button is held. */
export function step(run, input, dt) {
  const events = [];
  if (run.phase === 'won' || run.phase === 'lost') return events;
  if (movePlayer(run.player, input, dt, AREA)) events.push({ type: 'jump' });
  run.player.facing = 1; // he backs away without turning around
  run.time += dt;
  run.safe = Math.max(0, run.safe - dt);

  if (run.phase === 'attack' && run.time < ATTACK_SECONDS && run.time >= run.nextThrow) {
    const { every, make } = ATTACKS[run.attack];
    const candy = { id: run.nextId++, look: Math.floor(run.random() * 3), ...make(run) };
    run.candy.push(candy);
    run.throws += 1;
    run.nextThrow = run.time + every * (0.9 + run.random() * 0.2);
    events.push({ type: 'throw', candy });
  }
  moveShots(run, input, dt, events);
  run.candy = run.candy.filter((c) => {
    if (!moveCandy(c, dt)) {
      events.push({ type: 'pop', candy: c });
      return false;
    }
    if (run.safe > 0 || run.phase === 'lost' || !touches(c, run.player)) return true;
    run.hearts -= 1;
    run.safe = SAFE_SECONDS;
    if (run.hearts <= 0) run.phase = 'lost';
    events.push({ type: 'hit', candy: c });
    return false;
  });
  if (run.phase === 'lost') return events;

  if (run.health <= 0) {
    for (const candy of run.candy) events.push({ type: 'pop', candy });
    Object.assign(run, { phase: 'won', candy: [], shots: [] });
    events.push({ type: 'won' });
  } else if (run.phase === 'attack') {
    // He is only tired once the last candy is out of the way.
    if (run.time >= ATTACK_SECONDS && !run.candy.length) nextPhase(run, events);
  } else if (run.time >= (run.phase === 'taunt' ? TAUNT_SECONDS : TIRED_SECONDS)) nextPhase(run, events);
  return events;
}
