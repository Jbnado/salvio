import { chartSinceLaunch, classifyQuery, isNewToken, launchCheck, sinceLabel, submitAction } from './discover'

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const launch = { liquidityUsd: 50_000, susReports: 0, buys1h: 30, sells1h: 10 }

describe('classifyQuery', () => {
  it('an address goes straight to the risk check, anything else searches by name', () => {
    expect(classifyQuery(` ${BONK} `)).toBe('address')
    expect(classifyQuery('bonk')).toBe('name')
    expect(classifyQuery('b')).toBe('empty')
    expect(classifyQuery('   ')).toBe('empty')
  })
})

describe('submitAction', () => {
  it('pressing the button with nothing typed does nothing (no error, lists stay)', () => {
    expect(submitAction('')).toBe('nothing')
    expect(submitAction('   ')).toBe('nothing')
  })
  it('one letter asks for more instead of calling it a bad address', () => {
    expect(submitAction('b')).toBe('too_short')
  })
  it('a name searches, an address checks', () => {
    expect(submitAction('bonk')).toBe('search')
    expect(submitAction(BONK)).toBe('check')
  })
})

describe('launchCheck', () => {
  it('a token launched minutes ago is never green: at best "be careful"', () => {
    expect(launchCheck(launch)).toEqual({ level: 'yellow', reasons: ['new_pool'] })
  })
  it('almost no money in the pool, or people reporting it, is red', () => {
    expect(launchCheck({ ...launch, liquidityUsd: 3000 })).toEqual({
      level: 'red',
      reasons: ['new_pool', 'very_low_liquidity'],
    })
    expect(launchCheck({ ...launch, susReports: 2 }).level).toBe('red')
    expect(launchCheck({ ...launch, susReports: 2 }).reasons).toContain('reported')
  })
  it('far more selling than buying is a warning sign', () => {
    expect(launchCheck({ ...launch, buys1h: 5, sells1h: 40 }).reasons).toContain('dumping')
  })
  it('unknown liquidity counts as red: nothing to trade against', () => {
    expect(launchCheck({ ...launch, liquidityUsd: null }).level).toBe('red')
  })
})

describe('sinceLabel', () => {
  const now = Date.parse('2026-12-07T12:00:00Z')
  it('says how long ago in minutes, hours or days', () => {
    expect(sinceLabel('2026-12-07T11:58:00Z', now)).toEqual({ n: 2, unit: 'min' })
    expect(sinceLabel('2026-12-07T09:00:00Z', now)).toEqual({ n: 3, unit: 'h' })
    expect(sinceLabel('2026-12-05T12:00:00Z', now)).toEqual({ n: 2, unit: 'd' })
    expect(sinceLabel(null, now)).toBeNull()
  })
})

describe('isNewToken', () => {
  const now = Date.parse('2026-12-07T22:00:00Z')
  it('is new while its pool is under a day old, so its 24h change counts from launch', () => {
    expect(isNewToken('2026-12-07T01:00:00Z', now)).toBe(true)
    expect(isNewToken('2026-12-06T21:00:00Z', now)).toBe(false)
    expect(isNewToken(null, now)).toBe(false)
    expect(isNewToken('garbage', now)).toBe(false)
  })
})

describe('chartSinceLaunch', () => {
  const now = Date.parse('2026-12-07T22:00:00Z')
  it('the pool launched inside the chosen range: the change is since launch, not over the range', () => {
    expect(chartSinceLaunch('2026-12-07T01:00:00Z', '1d', now)).toBe(true)
    expect(chartSinceLaunch('2026-12-01T00:00:00Z', '7d', now)).toBe(true)
    expect(chartSinceLaunch('2026-12-01T00:00:00Z', '1d', now)).toBe(false)
    expect(chartSinceLaunch('2024-01-01T00:00:00Z', '1y', now)).toBe(false)
    expect(chartSinceLaunch(null, '1d', now)).toBe(false)
  })
})
