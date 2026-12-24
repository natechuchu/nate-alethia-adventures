import Phaser from 'phaser';
import * as rules from '../jerry.js';
import { dialogue } from '../story.js';
import { COLORS, text, wrap } from '../ui.js';
import { LevelScene } from './LevelScene.js';

const STEP = 1 / 120;
const { ground } = rules.AREA;
const CANDY_COLORS = { drop: 0xf2a53a, ball: 0x8f6ad8, bean: 0xff5c7a, mint: 0xe8344a, jaw: 0x58a8e0 };
const [NATE_ENDS, ALETHIA_ENDS] = [132, 188]; // where they stand to talk at the end
const BAR = { x: 246, width: 64 };

/** Level 6: Nate against Jerry on the bare rock of the summit. There is no way back down. */
export class Level6 extends LevelScene {
  constructor() {
    super('Level6');
    this.nextScene = 'Title';
    this.dialogueY = 24;
    this.tipY = 25;
  }

  create() {
    this.run = rules.newFight();
    this.leftover = 0;
    this.walked = 0;
    this.wantsJump = false;
    this.firing = false;
    this.toldTired = false;
    this.sprites = new Map();
    this.backdrop = [
      this.add.image(0, 0, 'peak_sky').setOrigin(0),
      this.add.image(0, ground - 46, 'cloud_sea').setOrigin(0),
      this.add.image(0, ground, 'floor_rock').setOrigin(0),
    ];
    this.darken(this.backdrop, 1);
    this.jerry = this.add.image(rules.JERRY.x, ground + 1, 'jerry_idle').setOrigin(0.5, 1).setDepth(3);
    this.alethia = this.add.image(288, 72, 'al_front').setOrigin(0.5, 1).setDepth(4);
    this.bubble = this.add.image(288, 51, 'gum_bubble').setDepth(5);
    this.reloadBar = this.add.graphics().setDepth(8);
    this.shadow = this.add.ellipse(0, ground, 24, 6, 0x0a0716, 0.3).setDepth(1);
    this.nate = this.add.image(0, 0, 'na_aim0').setOrigin(0.5, 1).setDepth(6);
    this.speech = this.add.graphics().setDepth(14);
    this.speechWords = text(this, 0, 0, '', { color: COLORS.ink, depth: 15 });
    this.drawShared();
    this.add.rectangle(204, 4, 112, 15, COLORS.ink).setOrigin(0).setDepth(18);
    text(this, 210, 6, 'Jerry', { color: 0xffa0a8 });
    this.add.rectangle(BAR.x, 9, BAR.width, 5, 0x5d4a5c).setOrigin(0).setDepth(18);
    this.healthBar = this.add.rectangle(BAR.x, 9, BAR.width, 5, 0xe8455a).setOrigin(0).setDepth(19);
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W');
    for (const key of ['UP', 'W']) this.keys[key].on('down', () => { this.wantsJump = true; });
    this.input.keyboard.on('keydown', (e) => { if (e.key === '!' && !e.repeat) this.switchWeapon(); });
    this.draw(0);
    this.cameras.main.fadeIn(350);
    this.retry = true; // the story so far was told at the end of the climb
    this.begin(null, () => this.play());
  }

  play() {
    this.state = 'playing';
    this.taunt();
    this.tip('Arrow keys to move and jump\nHold Space to fire your blaster', 4000);
  }

  /** An easter egg: ! swaps the blaster for a rocket launcher, and back. */
  switchWeapon() {
    if (this.state !== 'playing') return;
    rules.switchWeapon(this.run);
    this.tip(this.run.weapon === 'rocket' ? 'Rocket launcher!' : 'Blaster', 1200);
  }

  press() {
    if (!super.press()) this.firing = true;
  }

  release() { this.firing = false; }

  update(_time, ms) {
    const dt = Math.min(ms, 50) / 1000;
    if (this.state !== 'playing') return;
    const down = (...names) => names.some((name) => this.keys[name].isDown);
    const input = { left: down('LEFT', 'A'), right: down('RIGHT', 'D'), fire: this.firing };
    this.leftover += dt;
    while (this.leftover >= STEP && this.state === 'playing') {
      this.leftover -= STEP;
      input.jump = this.wantsJump;
      for (const event of rules.step(this.run, input, STEP)) this.react(event);
      // A press just before landing still counts, but one made early in a jump is forgotten.
      if (this.run.player.y >= ground || this.run.player.vy < 120) this.wantsJump = false;
    }
    this.draw(dt);
  }

  react({ type, candy, shot, damage }) {
    if (type === 'taunt') this.taunt();
    else if (type === 'attack') this.jerry.setTexture('jerry_idle');
    else if (type === 'throw') this.throwPose(candy);
    else if (type === 'pop') this.burst(candy.x, candy.y, CANDY_COLORS[candy.kind]);
    else if (type === 'clink') this.clink(shot, candy);
    else if (type === 'damage') this.damage(shot, damage);
    else if (type === 'hit') this.hit(candy);
    else if (type === 'won') this.win();
    else if (type === 'tired') {
      this.poseTimer?.remove();
      this.jerry.setTexture('jerry_tired');
      if (!this.toldTired) this.tip('Jerry is tired!\nShots do double damage', 2500);
      this.toldTired = true;
    }
  }

  /** A shot that stops at a candy without breaking it. Gumballs crack a little more each time. */
  clink(shot, candy) {
    this.burst(shot.x, shot.y, 0xc8f6ff, 3);
    if (candy.kind === 'ball') this.sprites.get(candy.id)?.setTexture(`candy_ball${candy.look}_${candy.cracks}`);
  }

  /** Jerry's line for the attack he is about to use, in a speech bubble. */
  taunt() {
    const taunts = dialogue.level6_taunts;
    const words = wrap(taunts[rules.STAGES.flat().indexOf(this.run.attack) % taunts.length], 20);
    this.speechWords.setText(words);
    const [w, h] = [this.speechWords.width + 12, this.speechWords.height + 8];
    const [x, y] = [226 - w, 62];
    this.speechWords.setPosition(x + 6, y + 4);
    this.speech.clear().fillStyle(COLORS.ink).fillRect(x - 1, y - 1, w + 2, h + 2).fillTriangle(224, y + 4, 224, y + 16, 238, y + 14);
    this.speech.fillStyle(COLORS.white).fillRect(x, y, w, h).fillTriangle(224, y + 6, 224, y + 14, 235, y + 13);
    this.jerry.setTexture('jerry_talk');
    this.speechTimer?.remove();
    this.speechTimer = this.time.delayedCall(2300, () => this.hush());
  }

  hush() {
    this.speechTimer?.remove();
    this.speech.clear();
    this.speechWords.setText('');
  }

  throwPose({ kind }) {
    this.jerry.setTexture(kind === 'bean' ? 'jerry_windup' : 'jerry_throw');
    this.poseTimer?.remove();
    this.poseTimer = this.time.delayedCall(280, () => this.jerry.setTexture('jerry_idle'));
  }

  damage(shot, amount) {
    if (shot.weapon === 'rocket') this.explode(shot.x + 8, shot.y);
    else this.burst(shot.x, shot.y, amount > 1 ? COLORS.gold : 0xff8a8a, amount > 1 ? 8 : 4);
    this.jerry.setTintFill(0xffd0d4);
    this.time.delayedCall(50, () => this.jerry.clearTint());
  }

  explode(x, y) {
    this.cameras.main.shake(140, 0.005);
    for (const [color, size] of [[0xf28a2e, 22], [COLORS.gold, 14], [COLORS.white, 7]]) {
      const ball = this.add.circle(x, y, size, color).setDepth(8).setScale(0.3);
      this.tweens.add({ targets: ball, scale: 1, duration: 110, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: ball, alpha: 0, delay: 110, duration: 160, onComplete: () => ball.destroy() });
    }
    this.burst(x, y, 0xf28a2e, 10);
  }

  hit(candy) {
    this.burst(candy.x, candy.y, CANDY_COLORS[candy.kind], 8);
    this.showHearts(this.run.hearts);
    this.cameras.main.shake(160, 0.006);
    if (this.run.phase !== 'lost') return;
    this.stopFight();
    this.end('lost', 'Out of hearts!\nPress Space to try again');
  }

  stopFight() {
    this.tipTimer?.remove();
    this.poseTimer?.remove();
    this.hush();
    this.say('');
    for (const c of this.run.candy) this.burst(c.x, c.y, CANDY_COLORS[c.kind]);
    Object.assign(this.run, { candy: [], shots: [] });
  }

  draw(dt) {
    const { run } = this;
    const { player } = run;
    const airborne = player.y < ground;
    this.walked = player.moving ? this.walked + dt * 9 : 0;
    const hold = run.weapon === 'blaster' ? 'aim' : run.cooldown > 0 ? 'reload' : 'launch';
    this.nate.setTexture(`na_${hold}${airborne ? '_jump' : player.moving ? Math.floor(this.walked) % 4 : 1}`);
    this.drawReload();
    this.nate.setPosition(Math.round(player.x), Math.round(player.y) + 1);
    this.nate.setAlpha(run.safe > 0 && run.phase !== 'lost' && Math.floor(run.safe * 12) % 2 ? 0.35 : 1);
    this.shadow.setX(Math.round(player.x)).setScale(airborne ? 0.7 : 1);
    this.healthBar.setSize(Math.ceil((BAR.width * run.health) / rules.HEALTH), 5);
    const bob = Math.round(2 * Math.sin(this.time.now / 400));
    this.bubble.setY(51 + bob);
    this.alethia.setY(72 + bob);
    this.jerry.setScale(1, run.phase === 'tired' ? 1 - 0.02 * (1 + Math.sin(this.time.now / 90)) : 1);
    this.drawThings();
  }

  /** A small bar over Nate's head that fills while a rocket reloads. */
  drawReload() {
    const { cooldown, phase, player } = this.run;
    this.reloadBar.clear();
    if (cooldown <= rules.WEAPONS.blaster.every || phase === 'won' || phase === 'lost') return;
    const [x, y] = [Math.round(player.x) - 10, Math.round(player.y) - 51];
    const share = 1 - cooldown / rules.WEAPONS.rocket.every;
    this.reloadBar.fillStyle(COLORS.ink).fillRect(x - 1, y - 1, 22, 5);
    this.reloadBar.fillStyle(COLORS.gold).fillRect(x, y, Math.round(20 * share), 3);
  }

  /** Keeps one sprite for each candy and shot. */
  drawThings() {
    const things = [...this.run.candy, ...this.run.shots];
    const current = new Set(things.map((t) => t.id));
    for (const [id, sprite] of this.sprites) {
      if (current.has(id)) continue;
      sprite.destroy();
      this.sprites.delete(id);
    }
    for (const t of things) {
      let sprite = this.sprites.get(t.id);
      if (!sprite) {
        const name = t.weapon ? { blaster: 'bolt', rocket: 'rocket' }[t.weapon] : `candy_${t.kind}${['mint', 'jaw'].includes(t.kind) ? '' : t.look}`;
        sprite = this.add.image(0, 0, name).setDepth(t.kind ? 7 : 6.5);
        this.sprites.set(t.id, sprite);
      }
      sprite.setPosition(Math.round(t.x), Math.round(t.y));
      if (['ball', 'mint', 'jaw'].includes(t.kind)) sprite.setRotation((Math.round(t.x / 5) * Math.PI) / 8);
    }
  }

  // ---------------------------------------------------------------- the ending
  win() {
    this.stopFight();
    this.state = 'ending';
    Object.assign(this.run.player, { moving: false, y: ground });
    this.run.safe = 0;
    this.draw(0);
    this.jerry.clearTint().setTexture('jerry_tired');
    this.cameras.main.shake(900, 0.005);
    const puffs = this.time.addEvent({
      delay: 110, repeat: 9,
      callback: () => this.burst(rules.JERRY.x + Phaser.Math.Between(-22, 22), ground - Phaser.Math.Between(10, 64), 0xff8a8a, 6),
    });
    this.tweens.add({
      targets: this.jerry, scaleY: 0.12, scaleX: 1.35, duration: 1000, delay: 300, ease: 'Quad.easeIn',
      onComplete: () => {
        puffs.remove();
        for (let i = 0; i < 5; i++) this.burst(rules.JERRY.x - 24 + i * 12, ground - 8, [0xe0455a, 0xff8a8a][i % 2], 9);
        this.jerry.destroy();
        this.freeAlethia();
      },
    });
  }

  freeAlethia() {
    this.shadow.setVisible(false);
    this.walkTo(this.nate, 'na', NATE_ENDS, 85).then(() => this.nate.setFlipX(false));
    this.tweens.addCounter({ from: 1, to: 0, duration: 1800, onUpdate: (tween) => this.darken(this.backdrop, tween.getValue()) });
    this.tweens.add({
      targets: [this.bubble, this.alethia],
      x: 236,
      y: (target) => (target === this.bubble ? ground - 21 : ground + 1),
      duration: 1500, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.burst(236, ground - 21, 0xff8fc0, 14);
        this.bubble.destroy();
        this.time.delayedCall(350, () => this.reunite());
      },
    });
  }

  /** Alethia runs up to Nate, gives him a peck, then steps back so they can talk. */
  async reunite() {
    await this.walkTo(this.alethia, 'al', NATE_ENDS + 20, 95);
    await this.peck();
    await this.walkTo(this.alethia, 'al', ALETHIA_ENDS, 40, { flip: true }); // backwards, still facing him
    this.time.delayedCall(500, () => this.talk('level6_outro', () => this.end('done', 'Level 6 complete!\nPress Space')));
  }

  /** Walks someone along the ground. They face where they are going, unless `flip` says otherwise. */
  walkTo(sprite, name, x, speed, { flip = x < sprite.x } = {}) {
    sprite.setFlipX(flip);
    return new Promise((done) => {
      this.tweens.add({
        targets: sprite, x, duration: (Math.abs(x - sprite.x) / speed) * 1000,
        onUpdate: () => sprite.setTexture(`${name}_walk${Math.floor((this.time.now * speed) / 9500) % 4}`),
        onComplete: () => { sprite.setTexture(`${name}_idle`); done(); },
      });
    });
  }

  /** She leans in for a moment, and a heart pops up. */
  peck() {
    return new Promise((done) => {
      this.tweens.add({
        targets: this.alethia, x: NATE_ENDS + 15, duration: 160, delay: 200, hold: 450, yoyo: true,
        onComplete: () => this.time.delayedCall(250, done),
      });
      this.time.delayedCall(360, () => {
        const heart = this.add.image(NATE_ENDS + 8, ground - 48, 'heart').setDepth(8).setScale(0);
        this.tweens.add({ targets: heart, scale: 2, duration: 220, ease: 'Back.easeOut' });
        this.tweens.add({ targets: heart, y: heart.y - 30, alpha: 0, delay: 700, duration: 1300, onComplete: () => heart.destroy() });
      });
    });
  }
}
