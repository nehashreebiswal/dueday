import { afterEach, describe, expect, it } from 'vitest';
import { isDemoMode, liveSearch, setLiveMode } from '@/lib/dueday-mode';

afterEach(() => setLiveMode(false));

describe('Public sharing mode', () => {
  it('defaults to sample data without an explicit live option', () => {
    expect(liveSearch({})).toEqual({});
    expect(isDemoMode()).toBe(true);
  });
  it('opts into live only with ?live=1', () => {
    expect(liveSearch({ live: '1' })).toEqual({ live: 1 });
    expect(liveSearch({ live: 1 })).toEqual({ live: 1 });
    for (const value of ['true', '0', true, 2]) {
      expect(liveSearch({ live: value })).toEqual({});
    }
  });
  it('signals mode changes so cached live figures are cleared', () => {
    expect(setLiveMode(true)).toBe(true);
    expect(isDemoMode()).toBe(false);
    expect(setLiveMode(true)).toBe(false);
    expect(setLiveMode(false)).toBe(true);
    expect(isDemoMode()).toBe(true);
  });
});