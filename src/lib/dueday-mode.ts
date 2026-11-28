/** Offline is the safe default; only the exact live=1 URL option opts in. */
export function liveSearch(search: Record<string, unknown>): { live?: number } {
  return search['live'] === 1 || search['live'] === '1' ? { live: 1 } : {};
}

let live = false;
export function isDemoMode() { return !live; }
export function setLiveMode(value: boolean) {
  const changed = live !== value;
  live = value;
  return changed;
}