# Solana dApp Store listing

Everything the publisher portal (https://publish.solanamobile.com) asks for, ready to paste. Nothing here has been
submitted: registering a publisher and minting the App NFT needs a funded wallet (the portal quotes the amount).

## Listing

| Field | Value |
|---|---|
| App name | Salvio |
| Package | `com.salvio.app` |
| Short description (30 characters max) | `Check before you sign` |
| Category | Education (second choice: Finance) |
| Languages | English, Portuguese (Brazil) |
| Website | https://salvio.jbnado.dev |
| Privacy policy | https://salvio.jbnado.dev/en/privacy/ |
| Terms of use | https://salvio.jbnado.dev/en/terms/ |
| Source and contact | https://github.com/Jbnado/salvio |

### Long description

Salvio is the right way to start with crypto on your Seeker: learn by doing, then check everything before you sign.

LEARN. Short lessons run on the app's real screens with real Devnet transactions through your own wallet: connect,
sign a message, send, swap and spot a trap, all with practice SOL that costs nothing.

CHECK. Paste, scan or share any Solana token and get a traffic light with the reasons in plain words: who can still
print the token, how concentrated the holders are, how deep the pool is and who is selling right now. Select an
address in any app and tap "Check with Salvio".

SIGN. A simple mainnet wallet that acts on the verdict. A red token blocks the swap, a look-alike address is flagged,
the swap is dry-run before your wallet opens, and you see the least you can receive. Send to a .skr name instead of a
long address.

Also inside: a daily "Trap or not?" quiz with real trending tokens, home-screen widgets, a daily summary, alerts for
big moves, your own currency, and English and Portuguese.

Salvio never sees your keys: every signature happens in your wallet app. No account, no ads, no trackers.
Market data: Powered by CoinGecko API. Not financial advice.

### What's new (first release)

First public release: hands-on Devnet lessons, the token risk check, and a mainnet wallet that checks before you sign.

## Assets

| Asset | File | Requirement |
|---|---|---|
| Icon | [`icon-512.png`](icon-512.png) | 512 × 512 |
| Banner | [`banner-1200x600.png`](banner-1200x600.png) | 1200 × 600 |
| Screenshots | [`screenshots/`](screenshots) | at least 4, 1080 px or more on each side, same orientation and aspect ratio |

## Release checklist

- [ ] Build a release APK, not an AAB: `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`
- [ ] `apksigner verify --print-certs` shows `CN=Salvio`, not `CN=Android Debug`, and the SHA-256 published in
      `/.well-known/assetlinks.json`
- [ ] `expo.version` and `expo.android.versionCode` in `app/app.json` are higher than the last release
- [ ] The release keystore is used only for Salvio (never a Google Play key) and is backed up outside the repository
- [ ] Publisher keypair created by the developer, registered on the portal, App NFT minted
- [ ] `dapp-store --apk-file <apk> --keypair <publisher.json> --whats-new "..."`
