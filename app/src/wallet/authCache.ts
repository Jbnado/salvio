import AsyncStorage from '@react-native-async-storage/async-storage';
import { PublicKey } from '@solana/web3.js';
import type { WalletAuthorization, WalletAuthorizationCache } from '@wallet-ui/react-native-web3js';

// Account.address and Account.publicKey are PublicKey instances; JSON stores them as base58.
const reviver = (key: string, value: unknown) =>
  (key === 'publicKey' || key === 'address') && typeof value === 'string' ? new PublicKey(value) : value;

/** Same behaviour as the lib's internal AsyncStorage cache (not exported), with one storage key per network. */
export function authCache(storageKey: string): WalletAuthorizationCache {
  return {
    async clear() {
      await AsyncStorage.removeItem(storageKey);
    },
    async get() {
      const raw = await AsyncStorage.getItem(storageKey);
      if (!raw) return undefined;
      try {
        return JSON.parse(raw, reviver) as WalletAuthorization;
      } catch {
        return undefined;
      }
    },
    async set(value) {
      await AsyncStorage.setItem(storageKey, JSON.stringify(value));
    },
  };
}
