import Phaser from 'phaser';
import * as drive from '../drive.js';
import { reachLevel } from '../progress.js';
import { COLORS } from '../ui.js';
import { LevelScene } from './LevelScene.js';

const { road } = drive;
const STEP = 1 / 120;
const VIEW = 270; // how far ahead things appear
const HORIZON = road.horizon;
const ROAD_ROWS = 180 - HORIZON;
const CAR_Y = 175;
const SHOPS = ['pizza', 'homes_a', 'books', 'cafe', 'homes_b', 'diner', 'market', 'homes_c', 'tacos', 'toys'];
const GROUND = {
  country: [0x4d4540, 0x43394a], hills: [0x4d4540, 0x43394a], town: [0x625a6c, 0x5a5264], campus: [0x4a5440, 0x404a3e],
};
const EDGE = { country: 0xd9a066, hills: 0xd9a066, town: 0xb4adbc, campus: 0xb4adbc };

// The picture is drawn from t, which is 0 at the horizon and 1 at the bottom of the screen.
const tAt = (ahead) => road.near / (ahead + road.near);
const aheadAt = (t) => road.near / t - road.near;
const halfRoad = (t) => 9 + 150 * t;
const laneWidth = (t) => (halfRoad(t) * 2) / 3;

// Everything beside the road was drawn at many sizes. The closest one is used, and
// stretched by the last percent or two so that things grow smoothly.
const { count, smallest, largest } = road.sizes;
const scaleAt = (t) => 0.25 + 2.1 * t;
const sizeSteps = Math.log(scaleAt(largest) / scaleAt(smallest));
const sizeAt = (t) => Phaser.Math.Clamp(Math.round((Math.log(scaleAt(t) / scaleAt(smallest)) / sizeSteps) * (count - 1)), 0, count - 1);
const obstacleScale = (t) => 0.3 + 1.7 * t;
const GROWTH = { cone: obstacleScale, barrier: obstacleScale, spikes: halfRoad }; // the rest grow with scaleAt

/** What stands beside the road, from the start to the dorm. `out` gives its distance from the road's middle at t. */
function planScenery() {
  const items = [];
  const random = new Phaser.Math.RandomDataGenerator(['nate-alethia']);
  const add = (s, side, frame, out) => items.push({ s, side, frame, out });
  const { every, length, slices } = road.building;
  for (const side of [-1, 1]) {
    for (let s = 6; s < road.town - 12; s += 15) {
      const wide = random.between(16, 30);
      const pines = s > 900 ? 0.5 : 0.2;
      add(s + random.between(-4, 4), side, random.frac() < pines ? 'pine' : 'tree', (t) => halfRoad(t) + wide + 60 * t);
    }
    let n = side < 0 ? 0 : 5;
    const tag = side < 0 ? 'left' : 'right';
    for (let s = road.town; s < road.campus; s += every) {
      const shop = SHOPS[n++ % SHOPS.length];
      for (let i = 0; i < slices; i++) add(s + (i * length) / slices, side, `${shop}_${tag}${i}`, (t) => halfRoad(t) + 6 + 22 * t);
    }
    for (let s = road.town - 40; s < road.length - 30; s += 40) add(s + 17, side, 'lamp', (t) => halfRoad(t) + 3 + 9 * t);
    for (let s = road.campus + 16; s < road.length + 14; s += 18) add(s, side, 'tree', (t) => halfRoad(t) + 26 + 60 * t);
  }
  add(road.length + road.dormAhead, 0, 'dorm', () => 0);
  return items;
}

export class Level4 extends LevelScene {
  constructor() {
    super('Level4');
    this.nextScene = 'Title';
    this.dialogueY = 24; // in the sky, clear of the car
  }

  create() {
    this.run = drive.newRun();
    this.leftover = 0;
    this.sprites = new Map();
    this.scenery = [...planScenery(), ...this.run.obstacles.map((o) => ({ ...o, obstacle: o, frame: o.kind }))];
    this.sky = this.add.image(0, 0, 'dusk_sky').setOrigin(0);
    this.hills = this.add.image(-80, HORIZON - 30, 'dusk_hills').setOrigin(0);
    this.road = this.add.graphics().setDepth(1);
    this.shadow = this.add.ellipse(0, CAR_Y - 1, 92, 12, 0x0a0716, 0.45).setDepth(9.9);
    this.beams = this.add.image(0, CAR_Y - 28, 'headlights').setOrigin(0.5, 1).setDepth(1.5);
    this.car = this.add.image(0, CAR_Y + 4, 'car').setOrigin(0.5, 1).setDepth(9.95);
    this.drawShared();
    this.drawProgressBar();
    for (const [key, side] of [['LEFT', -1], ['A', -1], ['RIGHT', 1], ['D', 1]]) {
      this.input.keyboard.addKey(key).on('down', () => this.state === 'playing' && drive.steer(this.run, side));
    }
    this.draw();
    this.begin('level4_intro', () => this.play());
  }

  /** The distance left: a small car moving toward a small house. */
  drawProgressBar() {
    this.add.rectangle(204, 4, 112, 15, COLORS.ink).setOrigin(0).setDepth(18);
    this.add.rectangle(210, 11, 88, 2, 0x8f86a3).setOrigin(0).setDepth(18);
    const house = this.add.graphics().setDepth(18);
    house.fillStyle(COLORS.gold).fillRect(303, 10, 8, 6).fillTriangle(301, 10, 313, 10, 307, 5).fillStyle(COLORS.ink).fillRect(306, 12, 2, 4);
    this.marker = this.add.rectangle(210, 12, 5, 5, COLORS.white).setDepth(18);
  }

  play() {
    this.state = 'playing';
    this.tip('Left and right arrows change lanes', 3500);
  }

  update(_time, ms) {
    if (this.state !== 'playing') return;
    this.leftover += Math.min(ms, 50) / 1000;
    while (this.leftover >= STEP && this.state === 'playing') {
      this.leftover -= STEP;
      for (const event of drive.step(this.run, STEP)) this.react(event);
    }
    this.draw();
  }

  react({ type, name, obstacle }) {
    if (type === 'hit') this.hit(obstacle);
    else if (type === 'stretch' && name === 'town') this.tip('Almost home!', 2000);
    else if (type === 'won') {
      reachLevel(5);
      this.tipTimer?.remove();
      this.state = 'arrived'; // a moment to take in the dorm before they talk
      this.say('');
      this.time.delayedCall(1500, () => this.talk('level4_outro', () => this.end('done', 'Level 4 complete!\nPress Space')));
    }
  }

  hit(obstacle) {
    this.showHearts(this.run.hearts);
    this.cameras.main.shake(200, 0.008);
    const item = this.scenery.find((i) => i.obstacle === obstacle);
    const sprite = this.sprites.get(item);
    if (sprite) { // it flies off to the side
      this.sprites.delete(item);
      const side = this.run.x < 0.5 ? 1 : -1;
      sprite.setDepth(9.99);
      this.tweens.add({ targets: sprite, x: sprite.x + side * 90, y: sprite.y - 70, angle: side * 200, alpha: 0, duration: 450, onComplete: () => sprite.destroy() });
    }
    if (this.run.phase !== 'lost') return;
    this.tipTimer?.remove();
    this.end('lost', 'Out of hearts!\nPress Space to try again');
  }

  /** The middle of the road at t. On a bend, the far end swings to the side. */
  middle(t) { return 160 + this.bend * 80 * (1 - t) ** 3; }

  draw() {
    const { run } = this;
    // The rules move in small fixed steps. This adds the part of a step that hasn't happened yet.
    this.s = run.s + (this.state === 'playing' ? run.speed * this.leftover : 0);
    this.bend = drive.bendAt(this.s);
    // The sky darkens toward night, and the hills slide sideways on bends.
    const dark = Math.min(1, this.s / road.length);
    const tint = Phaser.Display.Color.GetColor(255 - 95 * dark, 255 - 100 * dark, 255 - 55 * dark);
    this.sky.setTint(tint);
    this.hills.setTint(tint).setX(Math.round(-80 - this.bend * 40));
    this.drawRoad();
    this.drawScenery();

    const t = tAt(drive.CAR);
    const x = Math.round(this.middle(t) + run.x * laneWidth(t));
    const turn = run.lane - run.x;
    const bump = run.speed > 5 && Math.floor(run.s / 5) % 2 ? 1 : 0;
    this.car.setTexture(turn < -0.15 ? 'car_left' : turn > 0.15 ? 'car_right' : 'car');
    this.car.setPosition(x, CAR_Y + 4 - bump).setAlpha(run.safe > 0 && run.phase === 'play' && Math.floor(run.safe * 10) % 2 ? 0.4 : 1);
    this.shadow.setX(x);
    this.beams.setX(x);
    this.marker.setX(210 + Math.round(88 * (run.s / road.length)));
  }

  drawRoad() {
    const g = this.road.clear();
    const { s } = this;
    const end = road.length + road.dormAhead;
    for (let row = 0; row < ROAD_ROWS; row++) {
      const t = (row + 0.5) / ROAD_ROWS;
      const at = s + aheadAt(t);
      const y = HORIZON + row;
      const where = drive.stretchAt(at);
      // Stripes blur together far away, where they would only flicker.
      const near = t > 0.13;
      const stripe = near ? Math.floor(at / 9) % 2 : 0;
      const half = halfRoad(t);
      const middle = this.middle(t);
      const edge = 5 * t + 1;
      g.fillStyle(GROUND[where][stripe]).fillRect(0, y, 320, 1);
      if (at > end) continue;
      g.fillStyle(EDGE[where]).fillRect(Math.round(middle - half - edge), y, Math.round(2 * (half + edge)), 1);
      g.fillStyle(stripe ? 0x51455a : 0x574a5c).fillRect(Math.round(middle - half), y, Math.round(2 * half), 1);
      const dash = t < 0.2 ? 0.45 : Math.floor(at / 3) % 2;
      if (!dash) continue;
      g.fillStyle(0xffd98a, dash);
      for (const side of [-1, 1]) g.fillRect(Math.round(middle + (side * half) / 3 - 1.5 * t), y, Math.max(1, Math.round(1 + 3 * t)), 1);
    }
  }

  drawScenery() {
    for (const item of this.scenery) {
      const ahead = item.s - this.s;
      const passed = item.obstacle ? -1 : -4;
      let sprite = this.sprites.get(item);
      if (ahead > VIEW || ahead < passed || item.obstacle?.hit) {
        sprite?.destroy();
        this.sprites.delete(item);
        continue;
      }
      if (!sprite) {
        sprite = this.add.image(0, 0, 'road');
        this.sprites.set(item, sprite);
      }
      const t = tAt(ahead);
      const [size, stretch] = item.frame === 'dorm' ? this.dormSize(t) : this.sizeOf(item.frame, t);
      const out = item.obstacle ? item.lane * laneWidth(t) : item.side * item.out(t);
      sprite.setFrame(`${item.frame}_${size}`).setScale(stretch).setDepth(9.9 - ahead / 100);
      sprite.setPosition(this.middle(t) + out, HORIZON + ROAD_ROWS * t);
    }
  }

  /** Which drawing to use at t, and how much to stretch it. */
  sizeOf(frame, t) {
    const size = sizeAt(t);
    const growth = GROWTH[frame] ?? scaleAt;
    return [size, this.stretch(frame, size, growth(t) / growth(largest))];
  }

  /** Drawings are whole pixels wide and tall, so this aims for an exact share of the largest one. */
  stretch(frame, size, share) {
    const side = frame === 'spikes' ? 'width' : 'height';
    const drawing = (n) => this.textures.getFrame('road', `${frame}_${n}`)[side];
    return (drawing(count - 1) * share) / drawing(size);
  }

  /** The dorm's sizes run from a tenth up to full, which it reaches as the car stops. */
  dormSize(t) {
    const full = tAt(road.dormAhead);
    const scale = Math.max(0.1, 1 + (t - full) * 3.17);
    const size = Phaser.Math.Clamp(Math.round((Math.log10(scale) + 1) * (count - 1)), 0, count - 1);
    return [size, this.stretch('dorm', size, scale)];
  }
}
