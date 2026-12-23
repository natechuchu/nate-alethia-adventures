import Phaser from 'phaser';

const IMAGES = ['gym', 'railing', 'hoop_back', 'hoop_front', 'ball', 'heart', 'heart_empty', 'font_sheet',
  'al_front', 'al_idle', 'al_hold', 'al_up', 'na_front', 'na_idle', 'na_up'];

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    for (const name of IMAGES) this.load.image(name, `assets/${name}.png`);
    this.load.spritesheet('runner', 'assets/runner.png', { frameWidth: 9, frameHeight: 12 });
  }

  create() {
    this.cache.bitmapFont.add('font', Phaser.GameObjects.RetroFont.Parse(this, {
      image: 'font_sheet', width: 6, height: 11, charsPerRow: 19, chars: Phaser.GameObjects.RetroFont.TEXT_SET1,
    }));
    this.scene.start('Title');
  }
}
