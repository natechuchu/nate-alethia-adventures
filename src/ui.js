// Text, dialogue boxes and the one-button input that every scene shares. They stay put when the camera moves.
export const COLORS = { ink: 0x2d1a26, cream: 0xfff1dc, gold: 0xffcf3f, white: 0xffffff };

const FONT_SIZE = 6; // the font's own size, so letters land exactly on the pixel grid

export function text(scene, x, y, words, { size = 1, color = COLORS.white, center = false, depth = 20 } = {}) {
  const t = scene.add.bitmapText(x, y, 'font', words, FONT_SIZE * size).setTint(color).setDepth(depth).setScrollFactor(0);
  if (center) t.setX(Math.round(x - t.width / 2));
  return t;
}

/** Calls press/release for Space or Enter. */
export function onActionKey(scene, press, release = () => {}) {
  const isAction = (e) => e.code === 'Space' || e.code === 'Enter';
  scene.input.keyboard.on('keydown', (e) => {
    if (!isAction(e)) return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  scene.input.keyboard.on('keyup', (e) => isAction(e) && release());
}

/** Calls press/release for Space, Enter, a click or a tap. */
export function onAction(scene, press, release = () => {}) {
  onActionKey(scene, press, release);
  scene.input.on('pointerdown', () => press());
  scene.input.on('pointerup', () => release());
  scene.input.on('pointerupoutside', () => release());
}

/** A small button. Clicking it doesn't also count as a click on the game behind it. */
export function button(scene, x, y, label, onClick) {
  const words = text(scene, x + 5, y + 2, label, { depth: 41 });
  const back = scene.add.rectangle(x, y, words.width + 10, 15, COLORS.ink).setOrigin(0).setDepth(40).setScrollFactor(0);
  back.setInteractive({ useHandCursor: true });
  back.on('pointerover', () => words.setTint(COLORS.gold));
  back.on('pointerout', () => words.setTint(COLORS.white));
  back.on('pointerdown', (_pointer, _x, _y, event) => {
    event.stopPropagation();
    onClick();
  });
  return back;
}

/** Breaks words into lines of at most `width` letters. */
export function wrap(words, width) {
  const lines = [''];
  for (const word of words.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && last.length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines.join('\n');
}

const ROWS = 3; // how many fit in a dialogue box

/** Splits a line that is too long for one dialogue box into several. */
export function pages({ name, text: words }) {
  const rows = wrap(words, 45).split('\n');
  return Array.from({ length: Math.ceil(rows.length / ROWS) }, (_, i) => ({ name, text: rows.slice(i * ROWS, (i + 1) * ROWS).join('\n') }));
}

/** A dialogue box whose top edge is at y. Call advance() for the next line; it calls done() after the last. */
export class DialogueBox {
  constructor(scene, lines, done, y) {
    Object.assign(this, { scene, lines: lines.flatMap(pages), done, index: -1, shown: 0 });
    this.box = scene.add.graphics().setDepth(30).setScrollFactor(0);
    this.box.fillStyle(COLORS.ink).fillRect(10, y, 300, 58);
    this.box.fillStyle(COLORS.cream).fillRect(12, y + 2, 296, 54);
    this.name = text(scene, 20, y + 6, '', { color: 0x9c3b3b, depth: 31 });
    this.words = text(scene, 20, y + 19, '', { color: COLORS.ink, depth: 31 });
    this.more = text(scene, 296, y + 43, '>', { color: 0x9c3b3b, depth: 31 });
    this.timer = scene.time.addEvent({ delay: 24, loop: true, callback: () => this.type() });
    this.advance();
  }

  type() {
    if (this.shown < this.full.length) this.words.setText(this.full.slice(0, ++this.shown));
    this.more.setVisible(this.shown >= this.full.length);
  }

  advance() {
    if (this.index >= 0 && this.shown < this.full.length) {
      this.shown = this.full.length;
      this.words.setText(this.full);
      return;
    }
    this.index += 1;
    if (this.index >= this.lines.length) {
      this.timer.remove();
      for (const part of [this.box, this.name, this.words, this.more]) part.destroy();
      this.done();
      return;
    }
    const line = this.lines[this.index];
    this.name.setText(line.name);
    this.full = line.text;
    this.shown = 0;
    this.words.setText('');
    this.more.setVisible(false);
  }
}
