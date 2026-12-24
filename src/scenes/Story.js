import Phaser from 'phaser';
import { COLORS, onAction, text, wrap } from '../ui.js';

/** Lines of the story on a black screen, one at a time. Space shows the next one. */
export class Story extends Phaser.Scene {
  constructor() { super('Story'); }

  init({ lines, next, data }) { Object.assign(this, { lines, next, nextData: data, index: 0 }); }

  create() {
    this.cameras.main.setBackgroundColor('#000000');
    this.words = text(this, 0, 0, '', { color: COLORS.cream }).setCenterAlign();
    text(this, 160, 160, 'Press Space', { color: 0x8f86a3, center: true });
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Title'));
    onAction(this, () => this.press());
    this.show();
  }

  show() {
    this.words.setText(wrap(this.lines[this.index], 40)).setAlpha(0);
    this.words.setPosition(Math.round(160 - this.words.width / 2), Math.round(86 - this.words.height / 2));
    this.fade = this.tweens.add({ targets: this.words, alpha: 1, duration: 600 });
  }

  /** The first press finishes the fade, like the dialogue boxes. */
  press() {
    if (this.fade.isPlaying()) {
      this.fade.stop();
      this.words.setAlpha(1);
      return;
    }
    this.index += 1;
    if (this.index < this.lines.length) this.show();
    else this.scene.start(this.next, this.nextData);
  }
}
