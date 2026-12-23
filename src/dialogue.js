/** Turns dialogue.txt into { heading: [{ name, text }] }. */
export function parseDialogue(source) {
  const conversations = {};
  let current = null;
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const heading = line.match(/^\[(.+)\]$/);
    if (heading) {
      current = conversations[heading[1]] = [];
      continue;
    }
    const colon = line.indexOf(':');
    if (!current || colon < 1) throw new Error(`dialogue.txt: can't read this line: "${line}"`);
    current.push({ name: line.slice(0, colon).trim(), text: line.slice(colon + 1).trim() });
  }
  return conversations;
}
