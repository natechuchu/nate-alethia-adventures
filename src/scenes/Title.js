import Phaser from 'phaser';
import { isUnlocked } from '../progress.js';
import { showStory } from '../story.js';
import { COLORS, onActionKey, text } from '../ui.js';

// Add each new level here and it appears on the title screen.
const LEVELS = [
  { scene: 'Level1', name: 'Level 1: Love Hoops' },
  { scene: 'Level2', name: 'Level 2: Left On Read' },
  { scene: 'Level3', name: 'Level 3: Curfew Crisis' },
  { scene: 'Level4', name: 'Level 4: Lola and Us' },
  { scene: 'Level5', name: 'Level 5: Tip-Top Sharptop' },
  { scene: 'Level5', data: { atSummit: true }, name: "Level 6: Jerry's Revenge" }, // opens with Jerry's arrival, then the fight
];
const ROW_HEIGHT = 15;
const LIST_MIDDLE = 112;

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setBackgroundColor('#4b3b72');
    text(this, 160, 22, 'The Adventures of', { color: COLORS.cream, center: true });
    text(this, 160, 36, 'Alethia and Nate', { size: 2, color: COLORS.gold, center: true });
    this.add.image(48, 134, 'al_front').setOrigin(0.5, 1);
    this.add.image(272, 134, 'na_front').setOrigin(0.5, 1);
    text(this, 160, 160, 'Arrow keys and Space, or click', { color: COLORS.cream, center: true });

    const open = LEVELS.filter((_, i) => isUnlocked(i + 1));
    const top = Math.round(LIST_MIDDLE - (open.length * ROW_HEIGHT) / 2);
    const start = (i) => showStory(this, `level${i + 1}`, open[i].scene, open[i].data);
    let chosen = 0;

    const rows = open.map(({ name }, i) => {
      const y = top + i * ROW_HEIGHT;
      const back = this.add.rectangle(70, y, 180, ROW_HEIGHT - 1, COLORS.ink).setOrigin(0);
      back.setInteractive({ useHandCursor: true });
      back.on('pointerover', () => choose(i));
      back.on('pointerdown', () => start(i));
      return { back, label: text(this, 80, y + 2, name) };
    });
    const choose = (i) => {
      chosen = Phaser.Math.Wrap(i, 0, open.length);
      rows.forEach(({ back, label }, n) => {
        back.setFillStyle(n === chosen ? COLORS.gold : COLORS.ink);
        label.setTint(n === chosen ? COLORS.ink : COLORS.white);
      });
    };
    choose(0);
    this.input.keyboard.on('keydown-UP', () => choose(chosen - 1));
    this.input.keyboard.on('keydown-DOWN', () => choose(chosen + 1));
    onActionKey(this, () => start(chosen));
  }
}
