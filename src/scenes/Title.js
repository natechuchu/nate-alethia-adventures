import Phaser from 'phaser';
import { COLORS, onAction, text } from '../ui.js';

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setBackgroundColor('#4b3b72');
    text(this, 160, 26, 'The Adventures of', { color: COLORS.cream, center: true });
    text(this, 160, 40, 'Nate and Alethia', { size: 2, color: COLORS.gold, center: true });
    this.add.image(142, 136, 'al_front').setOrigin(0.5, 1);
    this.add.image(178, 136, 'na_front').setOrigin(0.5, 1);
    const prompt = text(this, 160, 152, 'Press Space to start', { color: COLORS.white, center: true });
    this.time.addEvent({ delay: 600, loop: true, callback: () => prompt.setVisible(!prompt.visible) });
    onAction(this, () => this.scene.start('Level1', { retry: false }));
  }
}
