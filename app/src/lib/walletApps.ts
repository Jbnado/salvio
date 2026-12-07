/**
 * Wallet apps Salvio links to. Package ids were checked against their Google Play listings:
 * linking by id (never a store search) means nobody installs a lookalike app with the same name.
 */
export const WALLET_APPS = [
  { name: 'Phantom', packageId: 'app.phantom' },
  { name: 'Solflare', packageId: 'com.solflare.mobile' },
] as const;

export function playStoreUrls(packageId: string): { app: string; web: string } {
  return {
    app: `market://details?id=${packageId}`,
    web: `https://play.google.com/store/apps/details?id=${packageId}`,
  };
}
