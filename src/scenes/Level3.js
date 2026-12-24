import { reachLevel } from '../progress.js';
import * as rules from '../sneak.js';
import { COLORS, text } from '../ui.js';
import { LevelScene } from './LevelScene.js';

const { map } = rules;
const STEP = 1 / 60;
const MESSAGE_Y = 146;
const LOOK_AHEAD = 200; // Alethia stays right of center, so there is more to see on the left
const BEAM_RAYS = 16;

/** Things lower on the screen are nearer, so they are drawn in front. */
const depthAt = (y) => 2 + y / 20;

export class Level3 extends LevelScene {
  constructor() {
    super('Level3');
    this.nextScene = 'Level4';
    this.tipY = MESSAGE_Y;
    this.dialogueY = 118; // the characters start in the middle of the screen
  }

  create() {
    this.run = rules.newRun();
    this.leftover = 0;
    this.drawCampus();
    this.beams = this.add.graphics().setDepth(1);
    this.cops = map.cops.map(() => this.add.image(0, 0, 'cop_idle').setOrigin(0.5, 1));
    this.nate = this.add.image(0, 0, 'na_idle').setOrigin(0.5, 1);
    this.alethia = this.add.image(0, 0, 'al_idle').setOrigin(0.5, 1);
    this.alarm = text(this, 0, 0, '!', { size: 2, color: COLORS.gold, depth: 15 }).setScrollFactor(1).setVisible(false);
    this.edges = this.add.image(0, 0, 'hidden_edges').setOrigin(0).setDepth(16).setScrollFactor(0).setAlpha(0);
    this.hiding = false;
    this.drawShared();
    this.add.rectangle(282, 4, 34, 15, COLORS.ink).setOrigin(0).setDepth(18).setScrollFactor(0);
    this.timer = text(this, 287, 6, '');
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S');
    this.draw();
    this.begin('level3_intro', () => this.play());
  }

  drawCampus() {
    const place = (name, x, y) => this.add.image(x, y, name).setOrigin(0.5, 1).setDepth(depthAt(y));
    this.add.image(0, 0, 'night_campus').setOrigin(0);
    for (const [x, y] of map.trees) place('tree', x, y);
    for (const [x, y] of map.benches) place('bench', x, y);
    for (const [x, y] of map.lamps) place('lamp', x, y);
    for (const [x, y] of map.bushes) place('bush', x, y + 4);
    for (const [x, y, , h] of map.walls) this.add.image(x, y, `wall${h}`).setOrigin(0).setDepth(depthAt(y + h));
    this.flags = map.checkpoints.map((x) => place('flag', x, 102));
    const [doorX] = map.door;
    this.arrow = this.add.triangle(doorX, 36, 0, 0, 12, 0, 6, 8, COLORS.gold).setDepth(14);
    this.tweens.add({ targets: this.arrow, y: 31, duration: 450, yoyo: true, repeat: -1 });
  }

  play() {
    this.state = 'playing';
    this.tip('Arrow keys to move. Head left!\nHide in bushes from the lights', 4500);
  }

  update(_time, ms) {
    if (this.state !== 'playing') return;
    const down = (...names) => names.some((name) => this.keys[name].isDown);
    const input = { left: down('LEFT', 'A'), right: down('RIGHT', 'D'), up: down('UP', 'W'), down: down('DOWN', 'S') };
    this.leftover += Math.min(ms, 50) / 1000;
    while (this.leftover >= STEP && this.state === 'playing') {
      this.leftover -= STEP;
      for (const event of rules.step(this.run, input, STEP)) this.react(event);
    }
    this.draw();
  }

  react(event) {
    if (event === 'checkpoint') {
      this.flags[this.run.section - 1].setTexture('flag_on');
      this.tip('Checkpoint! More time', 1600);
    } else if (event === 'restart') {
      this.alarm.setVisible(false);
      this.say('');
      this.cameras.main.fadeIn(300);
    } else if (event === 'caught' || event === 'timeout') this.loseHeart(event);
    else if (event === 'won') this.win();
  }

  loseHeart(event) {
    this.showHearts(this.run.hearts);
    this.cameras.main.shake(160, 0.006);
    this.tip(event === 'caught' ? 'Spotted!' : 'Too slow! Time ran out', 1300);
    if (event === 'caught') {
      const cop = rules.copAt(this.run.caughtBy, this.run.clock);
      this.alarm.setPosition(Math.round(cop.x) - 6, Math.round(cop.y) - 64).setVisible(true);
    }
    if (this.run.phase === 'lost') {
      this.state = 'losing';
      this.time.delayedCall(1100, () => {
        this.tipTimer.remove();
        this.end('lost', 'Out of hearts!\nPress Space to try again', MESSAGE_Y);
      });
    }
  }

  win() {
    reachLevel(4);
    this.tipTimer?.remove();
    this.arrow.setVisible(false);
    Object.assign(this.run.player, { facing: 'down', moving: false });
    Object.assign(this.run.nate, { facing: 'up', moving: false });
    this.talk('level3_outro', () => this.end('done', 'Level 3 complete!\nPress Space', MESSAGE_Y));
  }

  draw() {
    const { run } = this;
    this.cameras.main.scrollX = Math.round(Math.min(map.width - 320, Math.max(0, run.player.x - LOOK_AHEAD)));
    this.drawBeams();
    this.drawPerson(this.alethia, 'al', run.player);
    this.drawPerson(this.nate, 'na', run.nate);
    const blink = this.state === 'playing' && run.hearts < rules.HEARTS && run.phase === 'play' && run.safe > 0 && Math.floor(run.safe * 10) % 2;
    this.alethia.setAlpha(blink ? 0.45 : 1).setTint(run.hidden ? 0x9a9ac8 : 0xffffff);
    this.nate.setTint(run.hidden ? 0x9a9ac8 : 0xffffff);
    this.showHiding(run.hidden);
    const left = Math.max(0, Math.ceil(run.timeLeft));
    this.timer.setText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    this.timer.setTint(left <= 10 ? (Math.floor(run.timeLeft * 4) % 2 ? 0xff5c6c : 0xffc0c6) : COLORS.white);
  }

  /** Shadow closes in around the screen while they are hidden in a bush. */
  showHiding(hidden) {
    if (hidden === this.hiding) return;
    this.hiding = hidden;
    this.tweens.killTweensOf(this.edges);
    this.tweens.add({ targets: this.edges, alpha: hidden ? 1 : 0, duration: 180 });
  }

  drawPerson(sprite, name, { x, y, facing, moving }) {
    const stride = Math.floor(this.run.clock * 8);
    let pose;
    if (facing === 'up') pose = moving ? `up${stride % 2}` : 'back';
    else if (facing === 'down') pose = moving ? `down${stride % 2}` : 'front';
    else pose = moving ? `walk${stride % 4}` : 'idle';
    sprite.setTexture(`${name}_${pose}`).setFlipX(facing === 'left');
    sprite.setPosition(Math.round(x), Math.round(y) + 1).setDepth(depthAt(y));
  }

  drawBeams() {
    this.beams.clear();
    const { scrollX } = this.cameras.main;
    this.cops.forEach((sprite, i) => {
      const cop = rules.copAt(i, this.run.clock);
      const near = cop.x > scrollX - 110 && cop.x < scrollX + 430;
      sprite.setVisible(near);
      if (!near) return;
      const sideways = Math.abs(Math.cos(cop.angle)) > 0.6;
      const facing = sideways ? (Math.cos(cop.angle) < 0 ? 'left' : 'right') : Math.sin(cop.angle) < 0 ? 'up' : 'down';
      this.drawPerson(sprite, 'cop', { x: cop.x, y: cop.y, facing, moving: cop.walking });
      const { length, spread } = rules.BEAM;
      const rays = [];
      for (let n = 0; n <= BEAM_RAYS; n++) {
        const angle = cop.angle - spread + (2 * spread * n) / BEAM_RAYS;
        rays.push([angle, rules.rayLength(cop.x, cop.y, angle)]);
      }
      for (const [part, alpha] of [[1, 0.26], [0.68, 0.16], [0.38, 0.16]]) { // brighter close to the cop
        const edge = rays.map(([angle, reach]) => {
          const d = Math.min(reach, length * part);
          return { x: cop.x + Math.cos(angle) * d, y: cop.y + Math.sin(angle) * d };
        });
        this.beams.fillStyle(0xffe7a0, alpha).fillPoints([{ x: cop.x, y: cop.y }, ...edge], true);
      }
    });
  }
}
