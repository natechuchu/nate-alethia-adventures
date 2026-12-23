// Which levels can be played. The game still works if the browser blocks storage.
const KEY = 'nate-alethia-level';

// Every level is open while the game is being tested. Set to false to unlock them one at a time.
const ALL_UNLOCKED = true;

function furthestLevel() {
  try { return Number(localStorage.getItem(KEY)) || 1; } catch { return 1; }
}

export function isUnlocked(level) {
  return ALL_UNLOCKED || level <= furthestLevel();
}

export function reachLevel(level) {
  try { if (level > furthestLevel()) localStorage.setItem(KEY, String(level)); } catch { /* not saved */ }
}
