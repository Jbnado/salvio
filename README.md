# Salvio — learn crypto by doing, then use it safely

> Got a Seeker (or want to get into crypto) and don't know what to do next? **Start here.**

Salvio is a native Android app (Expo / React Native, built from the official Solana Mobile template) that:

1. **Teaches by doing.** Short Duolingo-style lessons run on the app's real screens with **real Devnet transactions**
   through Mobile Wallet Adapter: connect a wallet, receive practice SOL from Salvio's faucet, check a token's risk,
   send SOL by scanning a QR code, and simulate a swap/stablecoin conversion priced with real market data.
2. **Becomes your simple real wallet.** After the 7 lessons (or "I already know this, skip"), the Wallet tab works on
   **mainnet** and **explains and protects you at the moment of risk**: rent deposits, missing SOL for fees, high
   slippage, lookalike addresses (address poisoning), sending all your SOL, and spam/dust tokens.
3. **Gives you a reason to come back.** A daily summary notification of your wallet or watchlist, alerts for ±10% moves,
   and a home-screen widget with a one-tap **Scan token** button.
4. **Feels at home on Seeker.** Camera QR scanning, notifications, widget, Seeker Genesis Token detection and an SKR lesson,
   while working on **any Android phone** with an MWA wallet (Phantom, Solflare, Seeker wallet).

No streaks, no learn-to-earn, no custody: your wallet app signs everything.

| | |
|---|---|
| APK | _link added at submission_ |
| Demo video (≤ 3 min) | _link added at submission_ |
| Built | from Dec 1, 2026, for the Long Tail hackathon (CoinGecko API × Superteam), Seeker Mobile track |

<!-- Screenshots: docs/submission/screenshots/ (2–4 images added at submission) -->

## How CoinGecko API is used

Every call goes through our own server (`server/`, live at `https://salvio.jbnado.dev`), so the API key never ships in
the APK or this repo.
Every screen with CoinGecko data shows **"Data by CoinGecko API"**.

| CoinGecko endpoint (Pro API, onchain) | Server route | Where it shows up in the app |
|---|---|---|
| `/onchain/networks/solana/tokens/{address}/info` | `GET /v1/risk/:address` | Token scanner risk light (mint/freeze authority, top-10 holders, GT score, honeypot), risk on Send/Swap, spam detection |
| `/onchain/networks/solana/tokens/{address}/pools` | `GET /v1/risk/:address` | Liquidity and pool age reasons in the risk light |
| `/onchain/networks/solana/tokens/{address}/holders_chart` | `GET /v1/signals/:address` | Scanner "Live signals": are holders arriving or leaving (7 days) |
| `/onchain/networks/solana/tokens/{address}/top_holders` | `GET /v1/signals/:address` | Scanner: warns when one wallet holds 20%+ |
| `/onchain/networks/solana/tokens/{address}/trades` | `GET /v1/signals/:address` | Scanner: trades over $1,000 in 24h, flags big holders selling |
| `/onchain/networks/solana/trending_pools?include=base_token` | `GET /v1/quiz` | **"Trap or not?"**: a live quiz with tokens trending on Solana right now, mixed with established ones; guess the risk light from the hype numbers, then see why |
| `/coins/{id}/market_chart` (365 days, daily) | `GET /v1/history/:coin` | **Time machine** lesson card: $100 in SOL/BONK/JUP/WIF/USDC 30 days or a year ago, the lowest point on the way, and buying in parts |
| `/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | `GET /v1/tokens?addresses=` | Lesson price cards (SOL, BONK, JUP, USDC — the long tail), wallet balances in USD, watchlist, swap simulation price, daily notification, widget, ±10% alerts |

The server caches responses in a key-value store (risk, signals and quiz 10 min, prices 60 s, history 6 h) and serves a stale copy for up to 24 h if CoinGecko is
rate limited or down, so the app keeps working.

## How Solana is used

- **Mobile Wallet Adapter** (`@wallet-ui/react-native-web3js`): one provider per tab with separate authorization caches —
  **Learn = Devnet**, **Wallet = Mainnet** — so a practice authorization is never reused for real money.
- **Devnet lessons:** SOL transfers (`SystemProgram.transfer`) and **Memo Program** transactions
  (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`) for the simulated swap/stablecoin lessons, all confirmed on-chain with
  an explorer link. Practice SOL comes from Salvio's own rate-limited faucet (0.05 SOL / address / 24 h, 200 / day).
- **Mainnet RPC through our server:** the app's mainnet `Connection` points at `/v1/rpc`, an allowlisted, per-IP
  rate-limited proxy, so the RPC provider key stays server-side. Transactions are confirmed by polling
  `getSignatureStatuses` (no WebSocket) and are always submitted by the wallet, never by the proxy.
- **Mainnet wallet:** balances (SPL Token + Token-2022), SPL transfers with idempotent ATA creation (the rent deposit the
  app explains), swaps through **Jupiter** (quote + transaction built server-side, signed by the user's wallet).
- **Address-poisoning protection:** the last 20 transactions are parsed to learn who you pay; a destination or an incoming
  dust transfer that matches the first 4 + last 4 characters of a known address is flagged.
- **Seeker:** Seeker Genesis Token detection with Solana Mobile's official `@solana-mobile/skr-genesis-token`, and the
  wallet's **SKR** balance (mint `SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3`). Cosmetic only: nothing is gated or paid.

## Architecture

```
app/      Expo SDK 58 (expo-router). Pure logic in app/src/lib (tested with jest-expo),
          screens in app/src/features, widget in app/src/widget, background task in app/src/background.
server/   Hono API: CoinGecko proxy, devnet faucet, Jupiter proxy, Seeker/SKR lookup. Tested with Vitest.
          Runs as a Cloudflare Worker (KV) or on Node + Postgres (Docker); production is the Node build on a VPS.
docs/     Design spec, implementation plan, submission checklist.
```

## Setup

### Server

```bash
cd server
npm install
cp .dev.vars.example .dev.vars   # COINGECKO_API_KEY, JUPITER_API_KEY, FAUCET_SECRET_KEY (devnet keypair JSON array)
npm test
npm run dev                      # local Worker on http://localhost:8787
```

**Node + Postgres (what production runs):** `docker build -t salvio-server server/`, then run it with `DATABASE_URL`,
`COINGECKO_API_KEY`, `JUPITER_API_KEY`, `FAUCET_SECRET_KEY`, `MAINNET_RPC_URL` (a keyed provider such as Helius; the
public RPC works but rate-limits), optional `DEVNET_RPC_URL`, `PORT`.
The KV table is created on start. Put it behind an HTTPS reverse proxy that sets `X-Real-Ip` (used for the faucet's
per-IP limit). `GET /health` is the health check.

**Cloudflare Worker (alternative):**

```bash
npx wrangler kv namespace create CACHE    # put the ids in wrangler.toml
npx wrangler kv namespace create FAUCET
npx wrangler secret put COINGECKO_API_KEY
npx wrangler secret put JUPITER_API_KEY
npx wrangler secret put FAUCET_SECRET_KEY
npm run deploy
```

Fund the faucet with devnet SOL: `GET /v1/faucet/address` returns its address.

### App

```bash
cd app
npm install
cp .env.example .env             # EXPO_PUBLIC_API_URL=https://<your-worker>, optional EXPO_PUBLIC_MAINNET_RPC
npm test
npx eas build -p android --profile development   # dev client, then: npx expo start
npx eas build -p android --profile preview       # installable APK
```

**Wallet on Devnet for the lessons:** in Phantom go to Settings → Developer Settings → Testnet Mode → Solana Devnet;
in Solflare, Settings → General → Network → Devnet. The Wallet tab uses Mainnet.

Deep link for testing the scanner: `adb shell am start -d "salvio://scan?address=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"`.

## Status

- Unit tests: app (jest) and server (vitest) green.
- Devnet lesson flow and mainnet wallet are implemented; **mainnet test with a real balance: pending** (marked here until done).

Not financial advice. Prices and risk data can be delayed or wrong.
