import Phaser from 'phaser';
import { Boot } from './scenes/Boot.js';
import { Level1 } from './scenes/Level1.js';
import { Level2 } from './scenes/Level2.js';
import { Level3 } from './scenes/Level3.js';
import { Level4 } from './scenes/Level4.js';
import { Level5 } from './scenes/Level5.js';
import { Level6 } from './scenes/Level6.js';
import { Story } from './scenes/Story.js';
import { Title } from './scenes/Title.js';

const WIDTH = 320;
const HEIGHT = 180;
// Whole-number zoom keeps every pixel the same size.
const zoom = () => Math.max(1, Math.floor(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT)));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  pixelArt: true,
  backgroundColor: '#1a1220',
  scale: { mode: Phaser.Scale.NONE, zoom: zoom() },
  scene: [Boot, Title, Story, Level1, Level2, Level3, Level4, Level5, Level6],
});
window.addEventListener('resize', () => game.scale.setZoom(zoom()));
if (import.meta.env.DEV) window.game = game; // for debugging in the browser console
