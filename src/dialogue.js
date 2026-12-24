// Reads docs/dialogue.md, where all of the game's words live.

// The game's font only has plain characters.
const plain = (line) => line.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();

/**
 * Turns the script into { key: lines }. The headings it knows are:
 *   ## Black screen     before_level2, named after whatever comes next (before_title at the very end): ['words']
 *   ## Level 2          level2_intro: [{ name, text }]
 *   ## Level 2 Ending   level2_outro: [{ name, text }]
 * Lines in a level that start with "Taunt 1:" go in level6_taunts instead: ['words']
 */
export function parseDialogue(source) {
  const talk = {};
  const add = (key, line) => (talk[key] ??= []).push(line);
  let black = null; // lines of a black screen that is waiting to find out what comes next
  let level = null;
  let part = null;
  const finishBlack = (next) => {
    for (const line of black ?? []) add(`before_${next}`, line);
    black = null;
  };
  for (const raw of source.split(/\r?\n/)) {
    const line = plain(raw);
    const heading = line.match(/^##\s*(.+?)\s*:?$/)?.[1].toLowerCase();
    if (heading) {
      const found = heading.match(/^level (\d+)( ending)?$/);
      if (found) {
        level = `level${found[1]}`;
        part = found[2] ? 'outro' : 'intro';
        finishBlack(level);
      } else if (heading === 'black screen') black ??= [];
      else throw new Error(`dialogue.md: unknown heading "${line}"`);
      continue;
    }
    if (!line || line.startsWith('#')) continue;
    if (black) {
      black.push(line);
      continue;
    }
    const [, name, words] = line.match(/^([^:]+):\s*(.+)$/) ?? [];
    if (!level || !words) throw new Error(`dialogue.md: can't read this line: "${line}"`);
    if (/^taunt\b/i.test(name)) add(`${level}_taunts`, words);
    else add(`${level}_${part}`, { name, text: words });
  }
  finishBlack('title');
  return talk;
}
