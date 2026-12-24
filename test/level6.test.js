import assert from 'node:assert/strict';
import test from 'node:test';
import * as rules from '../src/jerry.js';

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
  const copy = { ...run, hearts: 99, safe: 0, nextThrow: Infinity, player: { ...run.player }, candy: run.candy.map((c) => ({ ...c })), shots: [] };
  for (let t = 0; t < 0.9; t += DT) {
    const input = t < 0.45 ? { ...move, jump: move.jump && t === 0 } : {};
    if (rules.step(copy, input, DT).some((e) => e.type === 'hit')) return t;
  }
  return 1 - Math.abs(copy.player.x - 90) / 2000; // when all is safe, prefer some room on both sides
}

/** `react` is seconds between decisions; `slip` is the chance of a random one; `fire` is the share of time spent shooting. */
function play(seed, { react = 0.1, slip = 0, hearts = rules.HEARTS, fire = 1, bot = true, limit = 400, weapon = 'blaster' } = {}) {
  const run = rules.newFight(seeded(seed));
  Object.assign(run, { hearts, weapon });
  const dice = seeded(seed + 999);
  const hits = {};
  const seen = new Set();
  let move = {};
  let wait = 0;
  let seconds = 0;
  let firing = false;
  while (run.phase !== 'won' && run.phase !== 'lost' && seconds < limit) {
    let jump = false;
    if ((wait -= DT) <= 0) {
      wait = react;
      firing = dice() < fire;
      if (bot) {
        move = dice() < slip ? MOVES[Math.floor(dice() * 6)] : MOVES.reduce((best, m) => (safety(run, m) > safety(run, best) ? m : best));
        jump = Boolean(move.jump);
      }
    }
    if (run.phase === 'attack') seen.add(run.attack);
    for (const e of rules.step(run, { ...move, jump, fire: firing }, DT)) if (e.type === 'hit') hits[run.attack] = (hits[run.attack] ?? 0) + 1;
    seconds += DT;
  }
  return { phase: run.phase, seconds, hits, seen };
}
const seeds = (n) => Array.from({ length: n }, (_, i) => i + 1);
const average = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;

test('Jerry can be beaten with quick reactions', () => {
  const won = seeds(12).filter((seed) => play(seed).phase === 'won').length;
  console.log(`quick player: won ${won}/12`);
  assert.ok(won >= 11);
});

test('standing still and shooting loses', () => {
  for (const seed of seeds(12)) assert.equal(play(seed, { bot: false }).phase, 'lost');
});

test('no attack can be beaten by standing still and shooting', () => {
  for (const attack of Object.keys(rules.ATTACKS)) {
    const hits = [16, 60, 110, 160, 204].map((x) => average(seeds(40).map((seed) => {
      const run = rules.newFight(seeded(seed));
      Object.assign(run, { phase: 'attack', attack, hearts: 99 });
      run.player.x = x;
      let count = 0;
      while (run.phase === 'attack') count += rules.step(run, { fire: true }, DT).filter((e) => e.type === 'hit').length;
      return count;
    })));
    console.log(`standing still, ${attack}: ${hits.map((n) => n.toFixed(1)).join(', ')} hits from left to right`);
    assert.ok(Math.min(...hits) >= 1, attack);
  }
});

test('an average player meets nearly every attack, in a fight of about a minute and a half', () => {
  const fights = seeds(24).map((seed) => play(seed, { react: 0.25, slip: 0.15, fire: 0.7, hearts: 99 }));
  const total = {};
  for (const f of fights) for (const [attack, n] of Object.entries(f.hits)) total[attack] = (total[attack] ?? 0) + n / fights.length;
  const seconds = average(fights.map((f) => f.seconds));
  console.log(`average player: ${seconds.toFixed(0)}s, hits per fight:`, Object.entries(total).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
  assert.ok(seconds > 70 && seconds < 110);
  assert.ok(fights.every((f) => f.seen.size >= 5));
  assert.ok(fights.filter((f) => f.seen.size === 6).length >= 18); // a strong finish can skip the last one
  const sum = Object.values(total).reduce((a, b) => a + b, 0);
  assert.ok(sum > 1.5 && sum < 4.5, `${sum}`);
});

test('gumballs take three shots, peppermints never break, and hurt more while Jerry is tired', () => {
  const run = rules.newFight(() => 0.5);
  const shoot = (candy) => {
    run.cooldown = 0;
    run.shots = [];
    run.candy = candy ? [{ id: 0, x: 120, y: run.player.y - 22, vx: 0, vy: 0, gravity: 0, ...candy }] : [];
    const seen = [];
    for (let t = 0; t < 1; t += DT) seen.push(...rules.step(run, { fire: t === 0 }, DT));
    return seen;
  };
  assert.ok(shoot({ kind: 'drop' }).some((e) => e.type === 'pop'));
  const ball = shoot({ kind: 'ball', cracks: 1 });
  assert.ok(ball.some((e) => e.type === 'clink') && !ball.some((e) => e.type === 'pop'));
  assert.ok(shoot({ kind: 'ball', cracks: 2 }).some((e) => e.type === 'pop'));
  assert.ok(shoot({ kind: 'mint' }).some((e) => e.type === 'clink'));
  assert.equal(run.health, rules.HEALTH);
  Object.assign(run, { phase: 'tired', time: 0 });
  assert.equal(shoot(null).find((e) => e.type === 'damage').damage, 2);
});

test('the rocket launcher fires slowly but beats Jerry much sooner', () => {
  const { blaster, rocket } = rules.WEAPONS;
  assert.ok(rocket.damage >= 5 * blaster.damage && rocket.every >= 3 * blaster.every);
  const seconds = (weapon) => average(seeds(24).map((seed) => {
    const fight = play(seed, { react: 0.25, slip: 0.15, fire: 0.7, hearts: 99, weapon });
    assert.equal(fight.phase, 'won');
    return fight.seconds;
  }));
  const [slow, fast] = [seconds('blaster'), seconds('rocket')];
  console.log(`average fight: ${slow.toFixed(0)}s with the blaster, ${fast.toFixed(0)}s with the rocket launcher`);
  assert.ok(fast < slow * 0.6);
});

test('a rocket flies through candy that never breaks, and swapping weapons does not skip its reload', () => {
  const run = rules.newFight(() => 0.5);
  rules.switchWeapon(run);
  run.candy = [{ id: 0, kind: 'jaw', x: 120, y: run.player.y - 22, vx: 0, vy: 0, gravity: 0 }];
  const events = rules.step(run, { fire: true }, DT);
  rules.switchWeapon(run);
  for (let t = 0; t < 1.3; t += DT) events.push(...rules.step(run, { fire: true }, DT));
  assert.equal(events.filter((e) => e.type === 'fire').length, 1);
  assert.equal(events.filter((e) => e.type === 'pop').length, 1);
  assert.equal(events.find((e) => e.type === 'damage').damage, rules.WEAPONS.rocket.damage);
});
