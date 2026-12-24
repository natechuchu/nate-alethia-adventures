// The rules of Level 2, kept apart from the drawing so they can be tested.
// Distances are in game pixels (the screen is 320x180) and times are in seconds.

export const HEARTS = 3;
export const WAVE_SECONDS = 40;
export const BREAK_SECONDS = 2.6;
export const SAFE_SECONDS = 1.5; // after a hit
export const GROUND = 170; // Alethia's feet
export const NATE = { x: 160, y: 22 }; // where messages leave his hand

const RUN_SPEED = 100;
const JUMP_SPEED = 240;
const GRAVITY = 640;
const LEFT = 12;
const RIGHT = 308;

// Width, height and how much of each edge is forgiven when checking for a hit.
const SIZE = { text: [32, 17], typing: [28, 17], heart: [26, 17], slide: [28, 14] };
const FORGIVE = 4;
const LONGEST_WAIT = 7; // seconds between sliders
const BODY = { halfWidth: 6, height: 36 };

/**
 * gap: seconds between throws, from the start of the wave to its end.
 * fall: seconds a thrown message takes to land. aim: chance it is thrown at Alethia.
 * kinds: what can be thrown, how often, and how far into the wave it first appears.
 * sliders: at least this many are thrown, spread evenly through the wave. Chance can add more.
 */
export const WAVES = [
  { gap: [2.1, 1.5], fall: 2.3, drift: 42, aim: 0.35, kinds: { text: [3, 0], heart: [1, 10], typing: [1, 22] } },
  { gap: [1.45, 1.1], fall: 1.9, drift: 50, aim: 0.45, kinds: { text: [3, 0], heart: [1.5, 0], typing: [1.5, 0], slide: [1.5, 4] }, sliders: 6 },
  { gap: [1.0, 0.76], fall: 1.7, drift: 58, aim: 0.5, kinds: { text: [3, 0], heart: [2, 0], typing: [2, 0], slide: [2, 0] }, sliders: 6 },
];

export function newRun(random = Math.random) {
  return {
    random,
    wave: 0,
    phase: 'break', // 'break' before each wave, then 'play'; 'won' or 'lost' at the end
    time: 0,
    nextThrow: 0,
    hearts: HEARTS,
    safe: 0,
    player: { x: 90, y: GROUND, vy: 0, facing: 1, moving: false },
    messages: [],
    slid: 0, // sliders thrown in this wave
    lastSlide: 0, // when the latest one was thrown
    nextId: 1,
  };
}

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

/** Whether chance has fallen behind on sliders, or left a long gap. The last one is due early enough to cross the lawn. */
function sliderDue({ wave, time, slid, lastSlide }) {
  const { sliders, kinds } = WAVES[wave];
  const end = WAVE_SECONDS - 7;
  if (!sliders || time > end + 3) return false;
  const [, from] = kinds.slide;
  const planned = from + (slid * (end - from)) / (sliders - 1);
  return time >= Math.min(planned, slid ? lastSlide + LONGEST_WAIT : Infinity);
}

function pickKind(run) {
  const sliding = run.messages.some((m) => m.kind === 'slide'); // one slider at a time
  if (!sliding && sliderDue(run)) return 'slide';
  const open = Object.entries(WAVES[run.wave].kinds).filter(([kind, [, from]]) => run.time >= from && !(kind === 'slide' && sliding));
  let roll = run.random() * open.reduce((sum, [, [weight]]) => sum + weight, 0);
  for (const [kind, [weight]] of open) {
    roll -= weight;
    if (roll < 0) return kind;
  }
  return open[0][0];
}

export function throwMessage(run, kind = pickKind(run)) {
  const wave = WAVES[run.wave];
  const px = run.player.x;
  const aimed = run.random() < wave.aim;
  let to = aimed ? px + (run.random() - 0.5) * 40 : 20 + run.random() * 280;
  const m = { id: run.nextId++, kind, age: 0, x: NATE.x, y: NATE.y, stage: 'thrown', vx: 0, vy: 0 };
  if (kind === 'slide') {
    run.slid += 1;
    run.lastSlide = run.time;
    // Lands beside Alethia, never on her, then slides across her path.
    m.dir = px < 80 ? -1 : px > 240 ? 1 : run.random() < 0.5 ? -1 : 1;
    to = px - m.dir * 95;
  }
  m.to = clamp(to, 20, 300);
  if (kind === 'text' || kind === 'slide') {
    const drop = GROUND - SIZE[kind][1] / 2 - NATE.y;
    m.vx = (m.to - NATE.x) / wave.fall;
    m.vy = -45;
    m.gravity = (2 * (drop + 45 * wave.fall)) / wave.fall ** 2;
  }
  run.messages.push(m);
  return m;
}

function moveMessage(m, wave, dt) {
  m.age += dt;
  const landY = GROUND - SIZE[m.kind][1] / 2;
  if (m.stage === 'sliding') {
    m.x += m.dir * (55 + wave.drift) * dt;
    return m.x < -30 || m.x > 350 ? 'gone' : null;
  }
  if (m.kind === 'text' || m.kind === 'slide') {
    m.vy += m.gravity * dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
  } else if (m.stage === 'thrown') {
    // Typing bubbles and hearts are tossed out to a spot in the sky first.
    const t = Math.min(1, m.age / 0.6);
    m.x = NATE.x + (m.to - NATE.x) * t;
    m.y = NATE.y + 26 * t - 34 * Math.sin(Math.PI * t) * 0.4;
    if (t === 1) Object.assign(m, { stage: m.kind === 'typing' ? 'waiting' : 'falling', age: 0 });
  } else if (m.stage === 'waiting') {
    if (m.age >= 0.9) Object.assign(m, { stage: 'falling', age: 0, vy: 30 });
  } else if (m.kind === 'typing') {
    m.vy += 420 * dt;
    m.y += m.vy * dt;
  } else {
    m.y += wave.drift * dt;
    m.x = m.to + 24 * Math.sin(m.age * 2.6);
  }
  if (m.y < landY) return null;
  m.y = landY;
  if (m.kind !== 'slide') return 'gone';
  m.stage = 'sliding';
  return null;
}

function touches(m, player) {
  const [w, h] = SIZE[m.kind];
  return Math.abs(m.x - player.x) < w / 2 - FORGIVE + BODY.halfWidth
    && m.y + h / 2 - FORGIVE > player.y - BODY.height
    && m.y - h / 2 + FORGIVE < player.y;
}

/** The fight in Level 6 moves the same way, in a different area. */
export function movePlayer(player, input, dt, { ground = GROUND, left = LEFT, right = RIGHT } = {}) {
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  player.moving = dir !== 0;
  if (dir) player.facing = dir;
  player.x = clamp(player.x + dir * RUN_SPEED * dt, left, right);
  const grounded = player.y >= ground;
  const jumped = input.jump && grounded;
  if (jumped) player.vy = -JUMP_SPEED;
  if (!grounded || jumped) {
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= ground) Object.assign(player, { y: ground, vy: 0 });
  }
  return jumped;
}

/** Advances the level by dt. Changes `run` and returns what happened, such as { type: 'hit', message }. */
export function step(run, input, dt) {
  const events = [];
  if (run.phase === 'won' || run.phase === 'lost') return events;
  const wave = WAVES[run.wave];
  if (movePlayer(run.player, input, dt)) events.push({ type: 'jump' });
  run.time += dt;
  run.safe = Math.max(0, run.safe - dt);

  if (run.phase === 'break') {
    if (run.time >= BREAK_SECONDS) {
      Object.assign(run, { phase: 'play', time: 0, nextThrow: 0, slid: 0 });
      events.push({ type: 'wave' });
    }
    return events;
  }

  if (run.time >= run.nextThrow) {
    events.push({ type: 'throw', message: throwMessage(run) });
    const [start, end] = wave.gap;
    run.nextThrow = run.time + (start + (end - start) * (run.time / WAVE_SECONDS)) * (0.85 + run.random() * 0.3);
  }

  run.messages = run.messages.filter((m) => {
    if (moveMessage(m, wave, dt) === 'gone') {
      events.push({ type: 'pop', message: m });
      return false;
    }
    if (run.safe > 0 || run.phase === 'lost' || !touches(m, run.player)) return true;
    run.hearts -= 1;
    run.safe = SAFE_SECONDS;
    if (run.hearts <= 0) run.phase = 'lost';
    events.push({ type: 'hit', message: m });
    return false;
  });

  if (run.phase === 'play' && run.time >= WAVE_SECONDS) {
    for (const message of run.messages) events.push({ type: 'pop', message });
    run.messages = [];
    run.time = 0;
    if (run.wave === WAVES.length - 1) run.phase = 'won';
    else Object.assign(run, { wave: run.wave + 1, phase: 'break' });
    events.push({ type: 'cleared' });
  }
  return events;
}
