import Phaser from 'phaser';
import * as rules from '../messages.js';
import { reachLevel } from '../progress.js';
import { COLORS, text } from '../ui.js';
import { LevelScene } from './LevelScene.js';

const STEP = 1 / 120;
const ROOF_Y = 53;
const POP_COLORS = { text: 0xfff4df, typing: 0x8fbf8a, heart: 0xff5c7a, slide: 0xf2a65a };

export class Level2 extends LevelScene {
  constructor() {
    super('Level2');
    this.nextScene = 'Level3';
  }

  create() {
    this.run = rules.newRun();
    this.sprites = new Map();
    this.leftover = 0;
    this.walked = 0;
    this.wantsJump = false;
    this.add.image(0, 0, 'campus').setOrigin(0);
    this.nate = this.add.image(rules.NATE.x, ROOF_Y, 'na_front').setOrigin(0.5, 1).setDepth(2);
    this.shadow = this.add.ellipse(0, rules.GROUND, 24, 6, 0x0a0716, 0.3).setDepth(3);
    this.alethia = this.add.image(0, 0, 'al_idle').setOrigin(0.5, 1).setDepth(4);
    this.drawShared();
    this.timer = text(this, 0, 6, '');
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,A,D,W');
    for (const key of ['UP', 'W']) this.keys[key].on('down', () => { this.wantsJump = true; });
    this.drawPlayer(0);
    this.drawTimer();
    this.begin('level2_intro', () => this.play());
  }

  play() {
    this.state = 'playing';
    this.wantsJump = false;
    this.announce();
  }

  announce() {
    const tips = ['Arrow keys to run, Space to jump', 'Jump over the sliding ones!', 'Last wave! Everything at once'];
    this.say(`Wave ${this.run.wave + 1}\n${tips[this.run.wave]}`, 72);
  }

  press() {
    if (!super.press()) this.wantsJump = true;
  }

  update(_time, ms) {
    if (this.state !== 'playing') return;
    const dt = Math.min(ms, 50) / 1000;
    const input = {
      left: this.keys.LEFT.isDown || this.keys.A.isDown,
      right: this.keys.RIGHT.isDown || this.keys.D.isDown,
    };
    this.leftover += dt;
    while (this.leftover >= STEP && this.state === 'playing') {
      this.leftover -= STEP;
      input.jump = this.wantsJump;
      for (const event of rules.step(this.run, input, STEP)) this.react(event);
      // A press just before landing still counts, but one made early in a jump is forgotten.
      if (this.run.player.y >= rules.GROUND || this.run.player.vy < 120) this.wantsJump = false;
    }
    this.drawPlayer(dt);
    this.drawMessages();
    this.drawTimer();
  }

  react({ type, message }) {
    if (type === 'wave') this.say('');
    else if (type === 'throw') this.throwPose(message);
    else if (type === 'pop') this.remove(message);
    else if (type === 'hit') {
      this.remove(message);
      this.showHearts(this.run.hearts);
      this.cameras.main.shake(160, 0.006);
      if (this.run.phase === 'lost') {
        this.clearMessages();
        this.end('lost', 'Out of hearts!\nPress Space to try again', 72);
      }
    } else if (type === 'cleared') {
      if (this.run.phase === 'won') this.win();
      else this.announce();
    }
  }

  win() {
    reachLevel(3);
    this.run.player.moving = false;
    this.nate.setTexture('na_front').setFlipX(false);
    this.talk('level2_outro', () => this.end('done', 'Level 2 complete!\nPress Space', 72));
  }

  throwPose(message) {
    this.nate.setTexture('na_up').setFlipX(message.to < rules.NATE.x);
    this.poseTimer?.remove();
    this.poseTimer = this.time.delayedCall(260, () => this.nate.setTexture('na_front').setFlipX(false));
  }

  drawPlayer(dt) {
    const { player, safe } = this.run;
    const airborne = player.y < rules.GROUND;
    this.walked = player.moving ? this.walked + dt * 9 : 0;
    this.alethia.setTexture(airborne ? 'al_jump' : player.moving ? `al_walk${Math.floor(this.walked) % 4}` : 'al_idle');
    this.alethia.setPosition(Math.round(player.x), Math.round(player.y) + 1).setFlipX(player.facing < 0);
    this.alethia.setAlpha(safe > 0 && this.state === 'playing' && Math.floor(safe * 12) % 2 ? 0.35 : 1);
    this.shadow.setX(Math.round(player.x)).setScale(airborne ? 0.7 : 1);
  }

  drawMessages() {
    for (const m of this.run.messages) {
      let sprite = this.sprites.get(m.id);
      if (!sprite) {
        sprite = this.add.image(0, 0, m.kind === 'typing' ? 'msg_typing0' : `msg_${m.kind}`).setDepth(6);
        if (m.kind !== 'slide') sprite.setOrigin(0.5, 8.5 / 23); // center on the bubble, not its tail
        else sprite.setFlipX(m.dir < 0);
        this.sprites.set(m.id, sprite);
      }
      if (m.kind === 'typing') sprite.setTexture(`msg_typing${Math.floor(m.age * 6) % 3}`);
      const wobble = m.stage === 'waiting' ? Math.round(Math.sin(m.age * 40)) : 0;
      sprite.setPosition(Math.round(m.x) + wobble, Math.round(m.y));
    }
  }

  /** Bursts a message into a few squares. */
  remove(message) {
    this.sprites.get(message.id)?.destroy();
    this.sprites.delete(message.id);
    if (message.x < 0 || message.x > 320) return;
    for (let i = 0; i < 6; i++) {
      const bit = this.add.rectangle(message.x, message.y, 3, 3, POP_COLORS[message.kind]).setDepth(6);
      const angle = Math.PI * (1 + (i + 0.5) / 6);
      this.tweens.add({
        targets: bit, x: message.x + Math.cos(angle) * 16, y: message.y + Math.sin(angle) * 14, alpha: 0,
        duration: 260, onComplete: () => bit.destroy(),
      });
    }
  }

  clearMessages() {
    for (const m of this.run.messages) this.remove(m);
    this.run.messages = [];
  }

  drawTimer() {
    const { phase, time, wave } = this.run;
    const left = phase === 'play' ? Math.ceil(rules.WAVE_SECONDS - time) : phase === 'won' ? 0 : rules.WAVE_SECONDS;
    this.timer.setText(`Wave ${wave + 1}/${rules.WAVES.length}  0:${String(left).padStart(2, '0')}`).setTint(COLORS.ink);
    this.timer.setX(312 - this.timer.width);
  }
}
