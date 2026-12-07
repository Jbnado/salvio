import { mainnetEndpoint } from './networks'

describe('mainnetEndpoint', () => {
  it('goes through our server so the RPC key never ships in the APK', () => {
    expect(mainnetEndpoint({ EXPO_PUBLIC_API_URL: 'https://salvio.jbnado.dev/' })).toBe(
      'https://salvio.jbnado.dev/v1/rpc',
    )
  })
  it('an explicit RPC override wins (local debugging)', () => {
    expect(mainnetEndpoint({ EXPO_PUBLIC_API_URL: 'https://x', EXPO_PUBLIC_MAINNET_RPC: 'https://rpc.local' })).toBe(
      'https://rpc.local',
    )
  })
  it('falls back to the public RPC without a server', () => {
    expect(mainnetEndpoint({})).toBe('https://api.mainnet-beta.solana.com/')
  })
})
