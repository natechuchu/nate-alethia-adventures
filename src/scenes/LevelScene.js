import Phaser from 'phaser';
import source from '../dialogue.txt?raw';
import { parseDialogue } from '../dialogue.js';
import { COLORS, DialogueBox, button, onAction, text } from '../ui.js';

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
    else this.talk(introKey, start);
  }

  drawShared() {
    this.dialogue = parseDialogue(source);
    const toMenu = () => this.scene.start('Title');
    const menu = button(this, 4, 4, 'Menu', toMenu);
    this.input.keyboard.on('keydown-ESC', toMenu);
    const heartsX = menu.x + menu.width + 5;
    this.hearts = [0, 1, 2].map((i) => this.add.image(heartsX + i * 11, 7, 'heart').setOrigin(0).setDepth(18).setScrollFactor(0));
    this.panel = this.add.graphics().setDepth(19).setScrollFactor(0);
    this.message = text(this, 160, 40, '').setCenterAlign();
  }

  showHearts(count) {
    this.hearts.forEach((h, i) => h.setTexture(i < count ? 'heart' : 'heart_empty'));
  }

  talk(key, done) {
    this.state = 'talking';
    this.say('');
    this.box = new DialogueBox(this, this.dialogue[key], done, this.dialogueY);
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
    else if (this.state === 'done') this.canContinue && this.scene.start(this.nextScene, { retry: false });
    else return false;
    return true;
  }

  release() {}
}
