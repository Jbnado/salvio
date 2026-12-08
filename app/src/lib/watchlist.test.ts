import { loadWatchlist, saveWatchlist, toggleWatch } from './watchlist'

describe('watchlist storage', () => {
  it('never stores the same mint twice', async () => {
    await saveWatchlist(['a', 'b', 'a'])
    expect(await loadWatchlist()).toEqual(['a', 'b'])
  })
})

describe('toggleWatch', () => {
  it('follows a token by adding it to the end of the list', async () => {
    await saveWatchlist(['a'])
    expect(await toggleWatch('b')).toBe(true)
    expect(await loadWatchlist()).toEqual(['a', 'b'])
  })
  it('unfollows a token already in the list', async () => {
    await saveWatchlist(['a', 'b'])
    expect(await toggleWatch('a')).toBe(false)
    expect(await loadWatchlist()).toEqual(['b'])
  })
})
