import Phaser from 'phaser';
import { dialogue, showStory } from '../story.js';
import { COLORS, DialogueBox, button, onAction, text } from '../ui.js';

const STORM = [0xffffff, 0x8c78b4]; // how the scenery is tinted on a clear day, and while Jerry is about

/** What every level shares: the menu button, hearts, messages, dialogue, and winning or losing. */
export class LevelScene extends Phaser.Scene {
  tipY = 40;
  dialogueY = 62; // clear of the menu button above and the characters below

  /** `retry` skips the opening dialogue. */
  init(data) { this.retry = Boolean(data.retry); }

  /** Call at the end of create(), once the level is drawn. */
  begin(introKey, start) {
    onAction(this, () => this.press(), () => this.release());
    if (this.retry) start();
    else {
      this.cameras.main.fadeIn(400);
      this.talk(introKey, start);
    }
  }

  drawShared() {
    const toMenu = () => this.scene.start('Title');
    const menu = button(this, 4, 4, 'Menu', toMenu);
    this.input.keyboard.on('keydown-ESC', toMenu);
    const heartsX = menu.x + menu.width + 5;
    this.hearts = [0, 1, 2].map((i) => this.add.image(heartsX + i * 11, 7, 'heart').setOrigin(0).setDepth(18).setScrollFactor(0));
    this.input.keyboard.on('keydown', (e) => { if (e.key === '*' && !e.repeat) this.heal(); });
    this.panel = this.add.graphics().setDepth(19).setScrollFactor(0);
    this.message = text(this, 160, 40, '').setCenterAlign();
  }

  showHearts(count) {
    this.hearts.forEach((h, i) => h.setTexture(i < count ? 'heart' : 'heart_empty'));
  }

  /** An easter egg: each * brings back one lost heart, but not after losing the last one. */
  heal() {
    const { run, hearts } = this;
    if (run.hearts <= 0 || run.hearts >= hearts.length) return;
    run.hearts += 1;
    this.showHearts(run.hearts);
    this.tweens.add({ targets: hearts[run.hearts - 1], y: { from: 1, to: 7 }, duration: 300, ease: 'Bounce.easeOut' });
  }

  talk(key, done) {
    this.state = 'talking';
    this.say('');
    this.box = new DialogueBox(this, dialogue[key], done, this.dialogueY);
  }

  /** Shows a short message on a dark strip, or clears it. */
  say(words, y = 40) {
    this.panel.clear();
    this.message.setText(words);
    if (!words) return;
    this.message.setPosition(Math.round(160 - this.message.width / 2), y);
    this.panel.fillStyle(COLORS.ink, 0.9).fillRect(this.message.x - 6, y - 3, this.message.width + 12, this.message.height + 6);
  }

  /** A message that clears itself. */
  tip(words, ms) {
    this.say(words, this.tipY);
    this.tipTimer?.remove();
    this.tipTimer = this.time.delayedCall(ms, () => this.say(''));
  }

  /** A bar in the top right corner that fills on the way to a goal. drawIcon draws the goal at its right end. */
  drawProgressBar(drawIcon) {
    this.add.rectangle(204, 4, 112, 15, COLORS.ink).setOrigin(0).setDepth(18).setScrollFactor(0);
    this.add.rectangle(210, 11, 88, 2, 0x8f86a3).setOrigin(0).setDepth(18).setScrollFactor(0);
    drawIcon(this.add.graphics().setDepth(18).setScrollFactor(0));
    this.marker = this.add.rectangle(210, 12, 5, 5, COLORS.white).setDepth(18).setScrollFactor(0);
  }

  setProgress(share) { this.marker.setX(210 + Math.round(88 * share)); }

  /** Little squares that fly up and out. */
  burst(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const bit = this.add.rectangle(x, y, 3, 3, color).setDepth(7);
      const angle = Math.PI * (1 + (i + 0.5) / count);
      this.tweens.add({
        targets: bit, x: x + Math.cos(angle) * 16, y: y + Math.sin(angle) * 14, alpha: 0,
        duration: 260, onComplete: () => bit.destroy(),
      });
    }
  }

  /** Tints scenery between a clear day (0) and Jerry's storm (1). */
  darken(parts, share) {
    const [clear, dark] = STORM.map((c) => Phaser.Display.Color.ValueToColor(c));
    const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(clear, dark, 100, share * 100);
    for (const part of parts) part.setTint(Phaser.Display.Color.GetColor(r, g, b));
  }

  end(state, words, y) {
    this.state = state;
    this.canContinue = false;
    this.say(words, y);
    this.time.delayedCall(400, () => { this.canContinue = true; });
  }

  /** Handles dialogue and end screens. Returns true if the press was used. */
  press() {
    if (this.state === 'talking') this.box.advance();
    else if (this.state === 'lost') this.canContinue && this.scene.restart({ retry: true });
    else if (this.state === 'done') this.canContinue && showStory(this, this.nextScene, this.nextScene);
    else return false;
    return true;
  }

  release() {}
}
