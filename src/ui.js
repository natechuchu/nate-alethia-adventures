// Text, dialogue boxes and the one-button input that every scene shares.
export const COLORS = { ink: 0x2d1a26, cream: 0xfff1dc, gold: 0xffcf3f, white: 0xffffff };

const FONT_SIZE = 6; // the font's own size, so letters land exactly on the pixel grid

export function text(scene, x, y, words, { size = 1, color = COLORS.white, center = false, depth = 20 } = {}) {
  const t = scene.add.bitmapText(x, y, 'font', words, FONT_SIZE * size).setTint(color).setDepth(depth);
  if (center) t.setX(Math.round(x - t.width / 2));
  return t;
}

/** Calls press/release for Space, Enter, a click or a tap. */
export function onAction(scene, press, release = () => {}) {
  const isAction = (e) => e.code === 'Space' || e.code === 'Enter';
  scene.input.keyboard.on('keydown', (e) => {
    if (!isAction(e)) return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  scene.input.keyboard.on('keyup', (e) => isAction(e) && release());
  scene.input.on('pointerdown', () => press());
  scene.input.on('pointerup', () => release());
  scene.input.on('pointerupoutside', () => release());
}

function wrap(words, width) {
  const lines = [''];
  for (const word of words.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && last.length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines.join('\n');
}

/** A dialogue box along the top. Call advance() for the next line; it calls done() after the last. */
export class DialogueBox {
  constructor(scene, lines, done) {
    Object.assign(this, { scene, lines, done, index: -1, shown: 0 });
    this.box = scene.add.graphics().setDepth(30);
    this.box.fillStyle(COLORS.ink).fillRect(10, 8, 300, 58);
    this.box.fillStyle(COLORS.cream).fillRect(12, 10, 296, 54);
    this.name = text(scene, 20, 14, '', { color: 0x9c3b3b, depth: 31 });
    this.words = text(scene, 20, 27, '', { color: COLORS.ink, depth: 31 });
    this.more = text(scene, 296, 51, '>', { color: 0x9c3b3b, depth: 31 });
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
    this.full = wrap(line.text, 45);
    this.shown = 0;
    this.words.setText('');
    this.more.setVisible(false);
  }
}
