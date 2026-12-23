// The rules and ball physics of Level 1, kept apart from the drawing so they can be tested.
// Distances are in game pixels (the screen is 320x180) and times are in seconds.

export const GOAL = 10;
export const HEARTS = 3;
export const MISSES_PER_HEART = 3;

export const RELEASE = { x: 101, y: 131 };
export const GRAVITY = 300;
export const FLOOR_Y = 162;
export const BALL_RADIUS = 5;
const ANGLE = (62 * Math.PI) / 180;
const MIN_SPEED = 180;
const MAX_SPEED = 330;
const FILL_SECONDS = 1.4;

export const RIM_HALF_WIDTH = 10;
const SCORE_HALF_WIDTH = 8;
const BOARD = { dx: 11, top: -28, bottom: 5 };

/** Power from 0 to 1 after holding: it fills up, then drains, and repeats. */
export function powerAt(heldSeconds) {
  const t = (heldSeconds / FILL_SECONDS) % 2;
  return t <= 1 ? t : 2 - t;
}

export function launch(power) {
  const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
  return { x: RELEASE.x, y: RELEASE.y, vx: speed * Math.cos(ANGLE), vy: -speed * Math.sin(ANGLE), scored: false };
}

/** Evenly timed points along a shot's path to the floor, ignoring the hoop. */
export function pathFor(power, spacing = 0.07) {
  const { x, y, vx, vy } = launch(power);
  const points = [];
  for (let t = spacing; ; t += spacing) {
    const point = { x: x + vx * t, y: y + vy * t + (GRAVITY * t * t) / 2 };
    if (point.y >= FLOOR_Y) return points;
    points.push(point);
  }
}

/** 0, 1 or 2: the hoop gets harder to follow after 3 and 7 baskets. */
export function stageFor(baskets) {
  return baskets < 3 ? 0 : baskets < 7 ? 1 : 2;
}

/** Center of the rim. `phase` only ever moves forward, at the stage's speed. */
export function hoopAt(stage, phase) {
  const home = { x: 236, y: 88 };
  if (stage === 0) return { x: home.x, y: home.y + 18 * Math.sin(phase) };
  if (stage === 1) return { x: home.x + 30 * Math.sin(phase * 0.6), y: home.y + 14 * Math.sin(phase) };
  return {
    x: home.x + 24 * Math.sin(phase * 0.55) + 10 * Math.sin(phase * 1.3),
    y: home.y + 10 * Math.sin(phase) + 6 * Math.sin(phase * 1.9),
  };
}

export const HOOP_SPEED = [1.1, 1.5, 1.9]; // phase per second

/** Moves the ball by dt. Returns 'score', 'rim', 'board', 'floor' or null. Changes `ball`. */
export function stepBall(ball, hoop, dt) {
  const before = { x: ball.x, y: ball.y };
  ball.vy += GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (!ball.scored) {
    const boardX = hoop.x + BOARD.dx - BALL_RADIUS;
    const besideBoard = ball.y > hoop.y + BOARD.top && ball.y < hoop.y + BOARD.bottom;
    // The small allowance covers the hoop itself moving between steps.
    if (besideBoard && ball.vx > 0 && before.x <= boardX + 2 && ball.x > boardX) {
      ball.x = boardX;
      ball.vx *= -0.6;
      return 'board';
    }
    if (ball.vy > 0 && before.y <= hoop.y + 1 && ball.y > hoop.y) {
      const off = ball.x - hoop.x;
      if (Math.abs(off) <= SCORE_HALF_WIDTH) {
        ball.scored = true;
        ball.x = hoop.x + off * 0.5;
        ball.vx = 0;
        ball.vy = 60;
        return 'score';
      }
      if (Math.abs(off) <= RIM_HALF_WIDTH + BALL_RADIUS) {
        ball.y = hoop.y;
        ball.vy *= -0.4;
        ball.vx = Math.sign(off) * 45;
        return 'rim';
      }
    }
  }
  if (ball.y >= FLOOR_Y && ball.vy > 0) {
    ball.y = FLOOR_Y;
    ball.vy *= -0.55;
    ball.vx *= 0.7;
    return 'floor';
  }
  return null;
}

export function newGame() {
  return { baskets: 0, hearts: HEARTS, misses: 0 };
}

/** Records a shot. Returns 'won', 'lost', 'heart' (one was lost) or null. Changes `game`. */
export function recordShot(game, made) {
  if (made) {
    game.baskets += 1;
    game.misses = 0;
    return game.baskets >= GOAL ? 'won' : null;
  }
  game.misses += 1;
  if (game.misses < MISSES_PER_HEART) return null;
  game.misses = 0;
  game.hearts -= 1;
  return game.hearts <= 0 ? 'lost' : 'heart';
}
