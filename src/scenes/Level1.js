import * as rules from '../basketball.js';
import { reachLevel } from '../progress.js';
import { COLORS, text } from '../ui.js';
import { LevelScene } from './LevelScene.js';

const FEET_Y = 167;
const STEP = 1 / 120;
const METER = { x: 62, y: 172, width: 60, height: 5 };

export class Level1 extends LevelScene {
  constructor() {
    super('Level1');
    this.nextScene = 'Level2';
  }

  init(data) {
    super.init(data);
    if (!this.retry) this.hasShot = false;
  }

  create() {
    this.game_ = rules.newGame();
    this.phase = 0;
    this.hoop = rules.hoopAt(0, 0);
    this.leftover = 0;
    this.drawGym();
    this.drawHud();
    this.begin('level1_intro', () => this.ready());
  }

  drawGym() {
    this.add.image(0, 0, 'gym').setOrigin(0);
    this.runner = this.add.sprite(-10, 53, 'runner').setOrigin(0);
    this.add.image(0, 51, 'railing').setOrigin(0);
    this.time.addEvent({ delay: 170, loop: true, callback: () => this.runner.setFrame(this.runner.frame.name ? 0 : 1) });

    this.hoopBack = this.add.image(0, 0, 'hoop_back').setOrigin(0).setDepth(2);
    this.hoopFront = this.add.image(0, 0, 'hoop_front').setOrigin(0).setDepth(4);
    const shadows = this.add.graphics().setDepth(1).fillStyle(0x0a0716, 0.25);
    shadows.fillEllipse(58, FEET_Y - 1, 24, 6).fillEllipse(90, FEET_Y - 1, 24, 6);
    this.nate = this.add.image(58, FEET_Y, 'na_idle').setOrigin(0.5, 1).setDepth(5);
    this.alethia = this.add.image(90, FEET_Y, 'al_hold').setOrigin(0.5, 1).setDepth(5);
    this.ball = this.add.image(0, 0, 'ball').setDepth(6);
    this.holdBall();
    this.placeHoop();
  }

  drawHud() {
    this.drawShared();
    const board = this.add.graphics().setDepth(17);
    board.fillStyle(0x59657c).fillRect(140, 0, 2, 6).fillRect(178, 0, 2, 6);
    board.fillStyle(0x0c1836).fillRect(128, 5, 64, 27).fillStyle(0x1c2a4d).fillRect(130, 7, 60, 23);
    this.score = text(this, 160, 8, '', { color: COLORS.gold });
    this.missDots = [0, 1, 2].map((i) => this.add.rectangle(152 + i * 8, 25, 4, 4, 0x3d4b70).setDepth(18));
    this.meter = this.add.graphics().setDepth(18);
    this.path = this.add.graphics().setDepth(7);
    this.refreshHud();
  }

  refreshHud() {
    const { baskets, hearts, misses } = this.game_;
    this.showHearts(hearts);
    this.score.setText(`${baskets}/${rules.GOAL}`);
    this.score.setX(Math.round(160 - this.score.width / 2));
    this.missDots.forEach((d, i) => d.setFillStyle(i < misses ? 0xe8455a : 0x3d4b70));
  }

  ready() {
    this.state = 'ready';
    this.alethia.setTexture('al_hold');
    this.nate.setTexture('na_idle');
    this.holdBall();
    this.drawMeter(null);
    this.say(!this.hasShot ? 'Hold Space, then let go to shoot' : '');
  }

  holdBall() { this.ball.setPosition(100, FEET_Y - 22).setAlpha(1).setDepth(6).setAngle(0); }

  press() {
    if (super.press() || this.state !== 'ready') return;
    this.state = 'charging';
    this.held = 0;
    this.say('');
  }

  release() {
    if (this.state !== 'charging') return;
    this.state = 'flying';
    this.hasShot = true;
    const power = rules.powerAt(this.held);
    this.drawMeter(power);
    this.path.clear();
    this.flight = rules.launch(power);
    this.counted = false;
    this.leftover = 0;
    this.spin = 0;
    this.alethia.setTexture('al_up');
    this.ball.setDepth(3);
  }

  update(_time, ms) {
    const dt = Math.min(ms, 50) / 1000;
    this.runner.x = this.runner.x > 325 ? -10 : this.runner.x + 26 * dt;
    if (this.state === 'charging') {
      this.held += dt;
      this.drawMeter(rules.powerAt(this.held));
      this.drawPath(rules.powerAt(this.held));
    }
    if (['ready', 'charging', 'flying'].includes(this.state)) this.simulate(dt);
  }

  simulate(dt) {
    this.leftover += dt;
    while (this.leftover >= STEP) {
      this.leftover -= STEP;
      this.moveHoop(STEP);
      if (this.state !== 'flying') continue;
      const event = rules.stepBall(this.flight, this.hoop, STEP);
      if (event === 'score') this.finishShot(true);
      if (event === 'floor' && !this.counted) this.finishShot(false);
    }
    this.placeHoop();
    if (this.state === 'flying') {
      this.ball.setPosition(Math.round(this.flight.x), Math.round(this.flight.y));
      this.spin += this.flight.vx * dt * 5;
      this.ball.setAngle(Math.round(this.spin / 90) * 90); // quarter turns keep the pixels crisp
    }
  }

  moveHoop(dt) {
    const stage = rules.stageFor(this.game_.baskets);
    this.phase += rules.HOOP_SPEED[stage] * dt;
    const target = rules.hoopAt(stage, this.phase);
    // Ease toward the path, so the hoop doesn't jump when the stage changes.
    this.hoop.x += (target.x - this.hoop.x) * Math.min(1, dt * 6);
    this.hoop.y += (target.y - this.hoop.y) * Math.min(1, dt * 6);
  }

  placeHoop() {
    const x = Math.round(this.hoop.x) - 14;
    const y = Math.round(this.hoop.y) - 104;
    this.hoopBack.setPosition(x, y);
    this.hoopFront.setPosition(x, y);
  }

  finishShot(made) {
    this.counted = true;
    const stageBefore = rules.stageFor(this.game_.baskets);
    const result = rules.recordShot(this.game_, made);
    this.refreshHud();
    if (made) {
      this.nate.setTexture('na_up');
      this.tweens.add({ targets: this.nate, y: FEET_Y - 6, duration: 130, yoyo: true, repeat: 1 });
    }
    if (result === 'heart' || result === 'lost') this.cameras.main.shake(160, 0.006);
    const faster = rules.stageFor(this.game_.baskets) > stageBefore;
    this.say(result === 'heart' ? '3 misses: lost a heart' : faster ? 'Nice! The hoop speeds up' : made ? 'Swish!' : 'Miss');
    this.time.delayedCall(result === 'heart' || faster ? 1100 : 750, () => this.afterShot(result));
  }

  afterShot(result) {
    if (result === 'won') {
      reachLevel(2);
      this.talk('level1_outro', () => this.end('done', 'Level 1 complete!\nPress Space'));
    } else if (result === 'lost') this.end('lost', 'Out of hearts!\nPress Space to try again');
    else this.ready();
  }

  /** The dotted arc the ball will follow if the player lets go now. */
  drawPath(power) {
    this.path.clear();
    for (const point of rules.pathFor(power)) {
      const x = Math.round(point.x);
      const y = Math.round(point.y);
      this.path.fillStyle(COLORS.ink).fillRect(x - 2, y - 2, 4, 4);
      this.path.fillStyle(COLORS.white).fillRect(x - 1, y - 1, 2, 2);
    }
  }

  /** The bar under Alethia. */
  drawMeter(power) {
    const { x, y, width, height } = METER;
    this.meter.clear();
    this.meter.fillStyle(COLORS.ink).fillRect(x - 1, y - 1, width + 2, height + 2);
    this.meter.fillStyle(0x6b5566).fillRect(x, y, width, height);
    if (power !== null) this.meter.fillStyle(power > 0.8 ? 0xe8455a : COLORS.gold).fillRect(x, y, Math.round(width * power), height);
  }
}
