import { loadWatchlist, saveWatchlist } from './watchlist';

describe('watchlist storage', () => {
  it('never stores the same mint twice', async () => {
    await saveWatchlist(['a', 'b', 'a']);
    expect(await loadWatchlist()).toEqual(['a', 'b']);
  });
});
