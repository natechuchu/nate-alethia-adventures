import source from '../docs/dialogue.md?raw';
import { parseDialogue } from './dialogue.js';

export const dialogue = parseDialogue(source);

/** Shows the black screens that come before a level (or before the title, at the end of the game), then starts `next`. */
export function showStory(scene, before, next, data = {}) {
  const lines = dialogue[`before_${before.toLowerCase()}`];
  if (lines) scene.scene.start('Story', { lines, next, data });
  else scene.scene.start(next, data);
}
