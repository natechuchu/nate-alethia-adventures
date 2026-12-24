import * as climb from '../climb.js';
import { reachLevel } from '../progress.js';
import { COLORS, text } from '../ui.js';
import { LevelScene } from './LevelScene.js';

const { map } = climb;
const STEP = 1 / 120;
const SUMMIT_Y = map.ground - map.ledges.at(-1).h;
const ROCK_IMAGES = { ground: 'floor_moss', summit: 'floor_rock', lift: 'slide' };

/** Level 5: the climb up Sharptop, until Jerry catches Alethia. */
export class Level5 extends LevelScene {
  constructor() {
    super('Level5');
    this.nextScene = 'Level6';
    this.dialogueY = 24;
    this.tipY = 150; // below the boulder warnings
  }

  /** `atSummit` skips the climb and starts with Jerry's arrival, which is how Level 6 begins from the title screen. */
  init(data) {
    super.init(data);
    this.atSummit = Boolean(data.atSummit);
    this.retry ||= this.atSummit;
  }

  create() {
    this.run = climb.newRun();
    if (this.atSummit) {
      Object.assign(this.run, { phase: 'summit', view: 0 });
      Object.assign(this.run.player, { x: -10, y: SUMMIT_Y }); // they walk in from the left
      Object.assign(this.run.nate, { x: -46, y: SUMMIT_Y });
    }
    this.leftover = 0;
    this.wantsJump = false;
    this.holding = false;
    const sky = this.add.image(0, 0, 'peak_sky').setOrigin(0).setScrollFactor(0);
    this.ridges = this.add.image(0, 0, 'peak_ridges').setOrigin(0).setScrollFactor(0);
    const mountain = this.add.image(0, 0, 'sharptop').setOrigin(0).setDepth(1);
    this.rocks = map.ledges.map((ledge) => {
      const name = ROCK_IMAGES[ledge.kind] ?? ledge.kind;
      return this.add.image(0, 0, name.startsWith('floor') ? name : `${name}_${ledge.w}`).setOrigin(0.5, 0).setDepth(2);
    });
    this.scenery = [sky, this.ridges, mountain, ...this.rocks];
    this.jerry = this.add.image(262, SUMMIT_Y + 1, 'jerry_idle').setOrigin(0.5, 1).setDepth(3);
    this.nate = this.add.image(0, 0, 'na_idle').setOrigin(0.5, 1).setDepth(4);
    this.alethia = this.add.image(0, 0, 'al_idle').setOrigin(0.5, 1).setDepth(5);
    this.boulders = [];
    this.warnings = [];
    this.drawShared();
    this.drawProgressBar((g) => g.fillStyle(COLORS.gold).fillTriangle(300, 16, 314, 16, 307, 6));
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W');
    for (const key of ['UP', 'W']) this.keys[key].on('down', () => { this.wantsJump = true; });
    this.draw();
    this.begin('level5_intro', () => (this.atSummit ? this.arrive() : this.play()));
  }

  play() {
    this.state = 'playing';
    this.wantsJump = false;
    this.tip('Arrow keys to run, Space to jump\nHold Space to jump higher', 4500);
  }

  press() {
    if (super.press()) return;
    this.wantsJump = true;
    this.holding = true;
  }

  release() { this.holding = false; }

  update(_time, ms) {
    const dt = Math.min(ms, 50) / 1000;
    if (this.state === 'arriving') this.walkToPlaces(dt);
    if (this.state !== 'playing') return;
    const down = (...names) => names.some((name) => this.keys[name].isDown);
    const input = { left: down('LEFT', 'A'), right: down('RIGHT', 'D'), hold: this.holding || down('UP', 'W') };
    this.leftover += dt;
    while (this.leftover >= STEP && this.state === 'playing') {
      this.leftover -= STEP;
      input.jump = this.wantsJump;
      this.wantsJump = false;
      for (const event of climb.step(this.run, input, STEP)) this.react(event);
    }
    this.draw();
  }

  react({ type, index, boulder }) {
    if (type === 'land') this.teach(map.ledges[index].kind);
    else if (type === 'warning' && !this.warned) {
      this.warned = true;
      this.tip('Falling boulders! Move away from the !', 3000);
    } else if (type === 'hit' || type === 'fall') {
      this.showHearts(this.run.hearts);
      this.cameras.main.shake(160, 0.006);
      if (boulder) this.burst(boulder.x, boulder.y, 0x8b8078, 9);
      if (this.run.phase === 'lost') {
        this.tipTimer?.remove();
        this.end('lost', 'Out of hearts!\nPress Space to try again');
      } else if (type === 'fall') this.cameras.main.fadeIn(300);
    } else if (type === 'summit') this.arrive();
  }

  /** Explains each new kind of rock the first time she lands on one. */
  teach(kind) {
    const tips = { slide: 'Sliding rocks carry you along', crumble: 'Cracked rocks crumble. Keep moving!' };
    if (!tips[kind] || this.taught?.[kind]) return;
    this.taught = { ...this.taught, [kind]: true };
    this.tip(tips[kind], 2500);
  }

  draw() {
    const { run } = this;
    const { player, nate } = run;
    this.cameras.main.scrollY = Math.round(run.view);
    this.ridges.setY(Math.round(150 - (70 * run.view) / (map.height - 180))); // the hills sink as she climbs
    this.setProgress((map.ground - player.y) / map.ledges.at(-1).h);
    this.drawRocks();
    this.drawPerson(this.nate, 'na', nate, nate.airborne);
    this.drawPerson(this.alethia, 'al', player, player.on === null);
    this.alethia.setAlpha(run.safe > 0 && run.phase === 'play' && Math.floor(run.safe * 12) % 2 ? 0.35 : 1);
    this.drawBoulders();
  }

  drawPerson(sprite, name, { x, y, facing, moving }, airborne) {
    const pose = airborne ? 'jump' : moving ? `walk${Math.floor(this.run.clock * 9) % 4}` : 'idle';
    sprite.setTexture(`${name}_${pose}`).setFlipX(facing < 0).setPosition(Math.round(x), Math.round(y) + 1);
  }

  drawRocks() {
    const { run } = this;
    map.ledges.forEach((ledge, i) => {
      const rock = this.rocks[i];
      let { x, y } = climb.ledgeAt(ledge, run.clock);
      const state = climb.crackState(run, i);
      if (state === 'shaking') x += Math.floor(run.clock * 30) % 2 ? 1 : -1;
      const fallen = state === 'gone' ? run.clock - run.cracks.get(i) - climb.SHAKE_SECONDS : 0;
      y += 260 * fallen * fallen;
      rock.setPosition(Math.round(x), Math.round(y)).setAlpha(Math.max(0, 1 - fallen * 1.6));
    });
  }

  drawBoulders() {
    const { boulders, view } = this.run;
    while (this.boulders.length < boulders.length) {
      this.boulders.push(this.add.image(0, 0, 'boulder').setDepth(6));
      this.warnings.push(text(this, 0, 24, '!', { size: 2, color: COLORS.gold, depth: 17 }));
    }
    this.boulders.forEach((sprite, i) => {
      const b = boulders[i];
      const waiting = Boolean(b) && b.wait > 0;
      this.warnings[i].setVisible(waiting && Math.floor(b.wait * 8) % 2 === 0);
      if (waiting) this.warnings[i].setX(Math.round(b.x) - 6);
      sprite.setVisible(Boolean(b) && !waiting);
      if (!b || waiting) return;
      sprite.setPosition(Math.round(b.x), Math.round(b.y)).setRotation((Math.floor(b.spin * 10) * Math.PI) / 8);
      if (b.y < view + 180 && Math.random() < 0.2) this.burst(b.x, b.y - 8, 0xb9aa98, 1);
    });
  }

  // ---------------------------------------------------------------- at the summit
  arrive() {
    reachLevel(6);
    this.tipTimer?.remove();
    this.say('');
    this.run.boulders = [];
    this.state = 'arriving';
    this.tweens.add({ targets: this.run, view: 0, duration: 700, ease: 'Sine.easeOut' });
  }

  /** Alethia and Nate walk to their places before Jerry speaks. */
  walkToPlaces(dt) {
    const { player, nate } = this.run;
    this.run.clock += dt;
    let waiting = this.run.view > 0.5;
    for (const [who, goal] of [[player, 128], [nate, 92]]) {
      const gap = goal - who.x;
      who.moving = Math.abs(gap) > 1;
      who.y += Math.min(Math.max(SUMMIT_Y - who.y, -200 * dt), 200 * dt);
      who.airborne = Math.abs(who.y - SUMMIT_Y) > 1;
      if (who.moving) {
        who.facing = Math.sign(gap);
        who.x += Math.sign(gap) * Math.min(Math.abs(gap), 90 * dt);
      }
      waiting ||= who.moving || who.airborne;
    }
    if (!waiting) player.facing = nate.facing = 1;
    this.draw();
    if (waiting) return;
    this.state = 'watching';
    this.time.delayedCall(500, () => this.talk('level6_intro', () => this.capture()));
  }

  /** Jerry blows a bubble around Alethia and pulls her up to his side, and the sky turns dark. */
  capture() {
    this.state = 'watching';
    this.jerry.setTexture('jerry_windup');
    const bubble = this.add.image(232, SUMMIT_Y - 40, 'gum_bubble').setDepth(6).setScale(0.15);
    this.tweens.chain({
      tweens: [
        { targets: bubble, x: 128, y: SUMMIT_Y - 21, scale: 1, duration: 700, ease: 'Sine.easeIn' },
        {
          targets: [bubble, this.alethia],
          x: 288,
          y: (target) => (target === bubble ? 51 : 72),
          duration: 1300,
          delay: 350,
          ease: 'Sine.easeInOut',
          onStart: () => {
            this.alethia.setTexture('al_front').setFlipX(false);
            this.nate.setTexture('na_up');
            this.jerry.setTexture('jerry_talk');
          },
        },
      ],
      onComplete: () => {
        this.nate.setTexture('na_aim0');
        this.cameras.main.shake(250, 0.006);
        this.time.delayedCall(700, () => this.cameras.main.fadeOut(350));
        this.time.delayedCall(1100, () => this.scene.start(this.nextScene, { retry: false }));
      },
    });
    this.time.delayedCall(700, () => this.cameras.main.shake(120, 0.004));
    this.tweens.addCounter({ from: 0, to: 1, duration: 2000, onUpdate: (tween) => this.darken(this.scenery, tween.getValue()) });
  }
}
