import Phaser from 'phaser';
import climb from '../level5_climb.json' with { type: 'json' };

// The climb's rocks come in a few widths.
const rocks = new Set(climb.ledges.filter(({ kind }) => !['ground', 'summit'].includes(kind))
  .map(({ kind, w }) => `${kind === 'lift' ? 'slide' : kind}_${w}`));
const IMAGES = ['gym', 'railing', 'hoop_back', 'hoop_front', 'ball', 'heart', 'heart_empty', 'font_sheet',
  'al_front', 'al_idle', 'al_hold', 'al_up', 'na_front', 'na_idle', 'na_up',
  'campus', 'al_walk0', 'al_walk1', 'al_walk2', 'al_walk3', 'al_jump',
  'msg_text', 'msg_typing0', 'msg_typing1', 'msg_typing2', 'msg_heart', 'msg_slide',
  'night_campus', 'bush', 'tree', 'bench', 'wall42', 'wall52', 'hidden_edges', 'lamp', 'flag', 'flag_on', 'al_back', 'na_back', 'cop_idle', 'cop_front', 'cop_back',
  'dusk_sky', 'dusk_hills', 'headlights', 'car', 'car_left', 'car_right',
  'peak_sky', 'peak_ridges', 'cloud_sea', 'sharptop', 'floor_moss', 'floor_rock', 'boulder', 'gum_bubble', 'bolt', 'rocket', 'na_jump',
  ...rocks, ...['aim', 'launch', 'reload'].flatMap((pose) => [0, 1, 2, 3, '_jump'].map((i) => `na_${pose}${i}`)), ...['idle', 'talk', 'windup', 'throw', 'tired'].map((pose) => `jerry_${pose}`),
  ...[0, 1, 2].flatMap((i) => [1, 2].map((cracks) => `candy_ball${i}_${cracks}`)),
  'candy_mint', 'candy_jaw', ...['drop', 'ball', 'bean'].flatMap((kind) => [0, 1, 2].map((i) => `candy_${kind}${i}`)),
  ...['al', 'na', 'cop'].flatMap((who) => ['up0', 'up1', 'down0', 'down1'].map((pose) => `${who}_${pose}`)),
  ...['na', 'cop'].flatMap((who) => [0, 1, 2, 3].map((i) => `${who}_walk${i}`))];

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    for (const name of IMAGES) this.load.image(name, `assets/${name}.png`);
    this.load.atlas('road', 'assets/road.png', 'assets/road.json');
    this.load.spritesheet('runner', 'assets/runner.png', { frameWidth: 9, frameHeight: 12 });
  }

  create() {
    this.cache.bitmapFont.add('font', Phaser.GameObjects.RetroFont.Parse(this, {
      image: 'font_sheet', width: 6, height: 11, charsPerRow: 19, chars: Phaser.GameObjects.RetroFont.TEXT_SET1,
    }));
    this.scene.start('Title');
  }
}
