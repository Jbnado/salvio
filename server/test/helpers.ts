import type { Env, KVLike } from '../src/types';

export class MemoryKV implements KVLike {
  store = new Map<string, string>();
  async get(key: string) {
    return this.store.get(key) ?? null;
  }
  async put(key: string, value: string) {
    this.store.set(key, value);
  }
}

export function makeEnv(over: Partial<Env> = {}): Env {
  return {
    CACHE: new MemoryKV(),
    FAUCET: new MemoryKV(),
    COINGECKO_API_KEY: 'test-cg-key',
    JUPITER_API_KEY: 'test-jup-key',
    FAUCET_SECRET_KEY: '[]',
    DEVNET_RPC_URL: 'https://api.devnet.solana.com',
    MAINNET_RPC_URL: 'https://api.mainnet-beta.solana.com',
    ...over,
  };
}

export const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
