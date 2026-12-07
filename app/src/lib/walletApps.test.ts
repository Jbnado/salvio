import { WALLET_APPS, playStoreUrls } from './walletApps';

describe('wallet apps', () => {
  it('points at the official Play Store listings by package id, never by search', () => {
    expect(WALLET_APPS.map((a) => a.packageId)).toEqual(['app.phantom', 'com.solflare.mobile']);
    expect(playStoreUrls('app.phantom')).toEqual({
      app: 'market://details?id=app.phantom',
      web: 'https://play.google.com/store/apps/details?id=app.phantom',
    });
  });
});
