<a id="readme-top"></a>

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <a href="https://github.com/Jbnado/salvio">
    <img src=".github/media/logo.png" alt="Salvio" width="96" />
  </a>

  <h1 align="center">Salvio</h1>

  <p align="center">
    Learn crypto by doing, then use it safely. A native Android app for <strong>Seeker</strong> that teaches Solana with real Devnet transactions, then becomes a simple wallet that checks every token, address and swap with <strong>Coingecko API</strong> data before you sign.
    <br />
    <a href="#how-coingecko-api-is-used"><strong>🦎 How Coingecko API is used</strong></a>
    ·
    <a href="#how-solana-mobile-is-used"><strong>📱 How Solana Mobile is used</strong></a>
    ·
    <a href="#getting-started"><strong>🛠️ Setup</strong></a>
  </p>

  <p align="center">
    <a href="https://github.com/Jbnado/salvio/releases/latest"><strong>⬇️ Download the APK »</strong></a>
    ·
    <a href="https://salvio.jbnado.dev" target="_blank"><strong>🌐 salvio.jbnado.dev</strong></a>
    ·
    <a href="https://youtu.be/V_Mf04O47VQ" target="_blank"><strong>🎥 Demo video</strong></a>
  </p>

  <p align="center">
    <a href="https://github.com/Jbnado/salvio/actions/workflows/android-apk.yml"><img alt="APK build" src="https://img.shields.io/github/actions/workflow/status/Jbnado/salvio/android-apk.yml?label=apk%20build&style=flat-square"></a>
    <img alt="Native Android" src="https://img.shields.io/badge/Android-native%20(Expo%2058)-7B3FF2?style=flat-square&logo=android&logoColor=white">
    <img alt="Solana Mobile Wallet Adapter" src="https://img.shields.io/badge/Solana%20Mobile-Wallet%20Adapter-9945FF?style=flat-square&logo=solana&logoColor=white">
    <a href="https://www.coingecko.com/en/api"><img alt="Powered by Coingecko API" src="https://img.shields.io/badge/Powered%20by-Coingecko%20API-8DC63F?style=flat-square&logo=coingecko&logoColor=white"></a>
    <img alt="Seeker" src="https://img.shields.io/badge/Seeker-SKR%20%C2%B7%20Genesis%20Token-16121F?style=flat-square">
    <img alt="Long Tail hackathon" src="https://img.shields.io/badge/Long%20Tail-Seeker%20Mobile%20track-black?style=flat-square">
  </p>
</div>

> [!IMPORTANT]
> Hackathon entry for **Long Tail (Coingecko API × Superteam) → Seeker Mobile Apps**. A new project, built from Dec 5, 2026. Lessons run on **Devnet** with practice SOL; the Wallet tab runs on **Mainnet**, and your own wallet app signs every transaction. Not financial advice.

<div align="center">
  <img src=".github/media/hero.jpg" alt="Salvio: the lessons, a token's verdict with its chart and live signals, and the Trap or not? challenge" width="760">
</div>

<p align="center">
  <strong>8</strong> lessons with real Devnet transactions · <strong>16</strong> Coingecko API endpoints · a verdict <strong>before</strong> every buy · <strong>0</strong> keys stored
</p>

> [!TIP]
> **Try it in two minutes.** Install the APK and open **Explore**: tap a token that is trending right now, or paste `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263` (BONK), and read the verdict and the reasons behind it. Then open **Learn → 1. Your wallet**, connect Phantom, Solflare or your Seeker's wallet set to **Devnet**, and sign. Lesson 4 sends you practice SOL from Salvio's faucet.

## Evaluation Snapshot

Salvio is for the person who just got a Seeker, or is about to buy their first token from a tweet, and has no idea what is safe. The shortcut for judges:

- **Usefulness:** the moment of risk in crypto is the second before you sign. Salvio sits right there: a plain-language verdict before a buy, a warning before paying a lookalike address, the real cost before a swap. It teaches the basics first, with practice money and real transactions.
- **Coingecko data at work:** 16 endpoints, each with one job: the risk light (token security, holders, pools), live signals (holder trend, the largest holder, big trades), price charts, the "Trap or not?" challenge, the time machine lesson, the trending and just-launched radars, wallet prices, alerts and widgets, and the currency picker.
- **Execution:** a native Expo app scaffolded from the official Solana Mobile template, plus a deployed server at [salvio.jbnado.dev](https://salvio.jbnado.dev) that keeps every API key out of the APK. The app (Jest) and server (Vitest) have unit test suites, and GitHub Actions runs the app's tests before it builds each release APK.
- **Solana integration:** Mobile Wallet Adapter to connect, sign a message and sign transactions: SOL transfers and Memo transactions on Devnet in the lessons; SPL transfers, Jupiter swaps and an account clean-up on Mainnet. The user's wallet always signs.
- **Only makes sense on a phone:** camera QR scanning, push notifications (a daily summary, ±10% alerts, a wallet watchdog), three home-screen widgets, and the wallet app on the same device signing every step.
- **Before you sign, check:** before the wallet opens, the swap is **dry-run** (`simulateTransaction` through the RPC proxy) and stopped if it would fail or take more SOL than the quote showed. Real SOL and token transfers carry a small **priority fee** with an explicit compute-unit limit, so the worst-case fee is known up front.
- **Seeker:** Seeker Genesis Token detection with Solana Mobile's official package, the wallet's SKR balance, and an SKR lesson. Sending accepts **`.skr` names**, resolved fresh on every send by the server with the official `@solana-mobile/skr-domain` (never cached: the name decides where money goes).

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#evaluation-snapshot">Evaluation Snapshot</a></li>
    <li><a href="#about-the-project">About the Project</a></li>
    <li><a href="#features">Features</a></li>
    <li><a href="#how-coingecko-api-is-used">How Coingecko API is used</a></li>
    <li><a href="#how-solana-mobile-is-used">How Solana Mobile is used</a></li>
    <li><a href="#built-with">Built With</a></li>
    <li><a href="#architecture">Architecture</a></li>
    <li><a href="#track-fit">Track Fit: Seeker Mobile</a></li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#server">Server</a></li>
        <li><a href="#app">App</a></li>
      </ul>
    </li>
    <li><a href="#project-structure">Project Structure</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#safety">Safety &amp; Compliance</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#team">Team</a></li>
  </ol>
</details>

## About the Project

<div id="about-the-project"></div>

Most people get into crypto through a link: a token someone posted, a wallet they installed five minutes ago. There are no chargebacks on a blockchain, and the traps (empty pools, tokens the creator can still mint or freeze, addresses that imitate one you use) are invisible to a beginner. **Salvio** puts a plain-language check in front of every risky step, and teaches the basics first with practice money and real transactions.

- **🎓 Learn by doing.** Short Duolingo-style lessons run on the app's real screens with **real Devnet transactions** through Mobile Wallet Adapter: connect a wallet, receive practice SOL from Salvio's faucet, check a token's risk, send SOL by scanning a QR code, and simulate a swap and a stablecoin conversion priced with real market data.
- **🔍 Check before you buy.** Search, paste or scan any Solana token and get a green, yellow or red verdict with the reasons in plain words: money in the pool, pool age, who can still mint or freeze, holder concentration, and what big wallets are doing right now.
- **🛡️ A simple wallet that protects you.** After the 8 lessons (or "I already know this, skip"), the Wallet tab works on **Mainnet** and explains the moment of risk: rent deposits, missing SOL for fees, high slippage, lookalike addresses (address poisoning), sending all your SOL, and spam or dust tokens.
- **🔔 A reason to come back.** A daily summary of your wallet or watchlist, alerts for ±10% moves, a watchdog that warns when big holders of something you own start selling, and home-screen widgets with a one-tap **Scan token** button.

> No streaks, no learn-to-earn, no custody: your wallet app signs everything.

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Features

<div id="features"></div>

<!-- FEATURE: lessons -->
<table width="100%">
<tr>
<td colspan="3">

<h3>🎓 Lessons with real Devnet transactions</h3>

<p>Eight short lessons, plus an optional Seeker lesson about SKR, run on the same screens as the real wallet. You connect your wallet and sign a message, receive practice SOL from Salvio's faucet, check a token, send SOL by scanning a QR code, and simulate a swap and a stablecoin conversion with live prices. Every step is a real Devnet transaction with an explorer link. <strong>Trap or not?</strong> turns tokens trending on Solana right now into a challenge: guess the risk light from what a buyer sees, then read the clues Salvio checks.</p>

</td>
</tr>
<tr>
<td width="33%" valign="top"><img src=".github/media/learn.png" alt="The lesson path" width="100%"></td>
<td width="33%" valign="top"><img src=".github/media/lesson.png" alt="Lesson 1: connect your wallet and sign a message" width="100%"></td>
<td width="33%" valign="top"><img src=".github/media/quiz.png" alt="Trap or not? with a token trending right now" width="100%"></td>
</tr>
</table>

<!-- FEATURE: check a token -->
<table width="100%">
<tr>
<td colspan="3">

<h3>🔍 Scan before you buy</h3>

<p>Find a token by name, paste its address, scan its QR code with the camera, or open it from the trending and just-launched lists. The risk light comes first, in plain words and never as a price prediction: <em>green means fewer known traps, not "it will go up"</em>. Then a one-tap buy through your wallet, the price chart, and live signals: are holders arriving or leaving, how much the largest wallet holds, and who is making the big trades.</p>

</td>
</tr>
<tr>
<td width="33%" valign="top"><img src=".github/media/explore.png" alt="Explore: search, scan a QR, most searched now" width="100%"></td>
<td width="33%" valign="top"><img src=".github/media/report.png" alt="A token's verdict, buy button and price chart" width="100%"></td>
<td width="33%" valign="top"><img src=".github/media/signals.png" alt="Live signals and the Coingecko attribution" width="100%"></td>
</tr>
</table>

<!-- FEATURE: wallet, alerts and widgets -->
<table width="100%">
<tr>
<td colspan="3">

<h3>🛡️ A wallet that protects you · 🔔 alerts and widgets</h3>

<p>The Wallet tab checks each risky step before your wallet signs:</p>

<ul>
  <li><strong>Send:</strong> flags an address that starts and ends like one you paid before (address poisoning, learned from your last 20 transactions), explains the rent deposit for a new token account, and warns before you send all your SOL.</li>
  <li><strong>Swap:</strong> Jupiter's best route, with the token's verdict, the price impact and your maximum slippage shown before you sign.</li>
  <li><strong>Check-up:</strong> finds SOL stuck in empty token accounts, spam and dust tokens, and permissions you forgot you gave, then fixes them all in one wallet approval.</li>
  <li><strong>Home screen:</strong> a watchlist widget with a <em>Scan token</em> button, the top risers on Solana, and a one-tap scanner.</li>
</ul>

</td>
</tr>
<tr>
<td width="33%" valign="top"><img src=".github/media/wallet.png" alt="The Wallet tab before connecting" width="100%"></td>
<td width="33%" valign="top"><img src=".github/media/widget-watchlist.png" alt="Watchlist widget on the Android home screen" width="100%"></td>
<td width="33%" valign="top"><img src=".github/media/widget-rising.png" alt="Rising on Solana widget on the Android home screen" width="100%"></td>
</tr>
</table>

<!-- FEATURE: Seeker -->
<table width="100%">
<tr>
<td>

<h3>🌱 At home on Seeker, works on any Android</h3>

<p>Salvio detects the <strong>Seeker Genesis Token</strong> with Solana Mobile's official <code>@solana-mobile/skr-genesis-token</code> package, shows the wallet's <strong>SKR</strong> balance and has a Seeker lesson about SKR. It is cosmetic only: nothing is gated or paid. Any Android phone with a Mobile Wallet Adapter wallet (Phantom, Solflare, the Seeker wallet) runs everything else.</p>

</td>
</tr>
</table>

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## How Coingecko API is used

Coingecko is the data behind every decision in Salvio: **16 endpoints**, one job each, across every tab. Every call goes through our own server ([`server/`](server), live at `https://salvio.jbnado.dev`), so the API key never ships in the APK or this repo. Every screen and widget with Coingecko data shows **"Powered by Coingecko API"**, linked to [coingecko.com/en/api](https://www.coingecko.com/en/api), as the attribution guide asks.

### Explore: find a token, then decide if it is a trap

| What you see | Coingecko endpoint | Server route |
|---|---|---|
| **Search by name or symbol** ("bonk" → Bonk, BonkAI…): Coingecko's ranked coins that live on Solana come first, so the real token is never buried under a look-alike; then one row per Solana token, deepest pool first | `/search` + `/coins/markets` + `/onchain/search/pools?include=base_token` (filtered to Solana) | `GET /v1/search?q=` |
| **Trending now**: Solana pools trending in the last 6 hours, screened so a beginner never lands on a minutes-old pool: over a day old, above $50k in liquidity, never without a price | `/onchain/pools/megafilter?networks=solana&sort=h6_trending&reserve_in_usd_min=50000&pool_created_hour_min=24` | `GET /v1/trending` |
| **Just launched** radar: tokens created minutes ago with a first risk look (never green; red for an empty pool or community reports, a warning when sellers outnumber buyers) | `/onchain/networks/solana/new_pools?include=base_token&include_gt_community_data=true` | `GET /v1/radar` |
| **Risk light**: mint/freeze authority, top-10 holders, GT score, honeypot | `/onchain/networks/solana/tokens/{address}/info` | `GET /v1/risk/:address` |
| Liquidity and pool age reasons in the risk light | `/onchain/networks/solana/tokens/{address}/pools` | `GET /v1/risk/:address` |
| **Price chart** (1D / 7D / 30D / 1Y) of the token's deepest pool, with low and high | `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` | `GET /v1/chart/:address?range=` |
| **Live signals**: are holders arriving or leaving (7 days) | `/onchain/networks/solana/tokens/{address}/holders_chart` | `GET /v1/signals/:address` |
| Live signals: warns when one wallet holds 20%+ | `/onchain/networks/solana/tokens/{address}/top_holders` | `GET /v1/signals/:address` |
| Live signals: trades over $1,000 in 24h, flags big holders selling | `/onchain/networks/solana/tokens/{address}/trades` | `GET /v1/signals/:address` |

### Learn: lessons with real market data

| What you see | Coingecko endpoint | Server route |
|---|---|---|
| **Time machine**: $100 in SOL/BONK/JUP/WIF/USDC 30 days or a year ago, the lowest point on the way, and buying in parts | `/coins/{id}/market_chart` (365 days, daily) | `GET /v1/history/:coin` |
| **"Trap or not?"**: tokens trending on Solana right now mixed with established ones; guess the risk light from the hype numbers, then see why | `/onchain/networks/solana/trending_pools?include=base_token` | `GET /v1/quiz` |
| Lesson price cards (SOL, BONK, JUP, USDC: the long tail) and the swap simulation price | `/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | `GET /v1/tokens?addresses=` |

### Wallet, notifications and widgets

| What you see | Coingecko endpoint | Server route |
|---|---|---|
| Balances and total value, watchlist prices, daily summary notification, ±10% alerts, home-screen widgets | `/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | `GET /v1/tokens?addresses=` |
| **Rising on Solana** widget: the five biggest 24h movers among established Solana coins, above a market cap floor | `/coins/markets?category=solana-ecosystem` + `/coins/list?include_platform=true` (coin id → Solana mint) | `GET /v1/gainers` |
| Risk check before sending or swapping to a token, spam token detection | `/onchain/networks/solana/tokens/{address}/info` + `/pools` | `GET /v1/risk/:address` |

### Settings: your currency

| What you see | Coingecko endpoint | Server route |
|---|---|---|
| **Pick the currency** (USD, BRL, EUR, GBP, MXN, ARS, INR, JPY, CAD, AUD); every price in the app converts from USD, written the way that currency's people write it. The last rates are kept for offline use | `/exchange_rates` | `GET /v1/fx` |

The server caches responses in a key-value store (prices 60 s, radar 2 min, trending 5 min, risk/signals/quiz/search 10 min, charts 5–30 min, exchange rates 1 h, history 6 h) and serves a stale copy for up to 24 h if Coingecko is rate limited or down, so the app keeps working.

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## How Solana Mobile is used

- **Mobile Wallet Adapter** (`@wallet-ui/react-native-web3js`, from the official template): one provider per tab with separate authorization caches, **Learn = Devnet** and **Wallet = Mainnet**, so a practice authorization is never reused for real money. Connecting signs a message first, which moves no money and costs no fee.
- **Devnet lessons:** SOL transfers (`SystemProgram.transfer`) and **Memo Program** transactions (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`) for the simulated swap and stablecoin lessons, all confirmed on-chain with an explorer link. Practice SOL comes from Salvio's own rate-limited faucet (0.05 SOL per address per 24 h, 200 per day).
- **Mainnet RPC through our server:** the app's mainnet `Connection` points at `/v1/rpc`, an allowlisted, per-IP rate-limited proxy, so the RPC provider key stays server-side. Transactions are confirmed by polling `getSignatureStatuses` (no WebSocket) and are always submitted by the wallet, never by the proxy.
- **Mainnet wallet:** balances (SPL Token + Token-2022), SPL transfers with idempotent ATA creation (the rent deposit the app explains), swaps through **Jupiter** (quote and transaction built server-side, signed by the user's wallet), and the check-up's clean-up transactions, approved once.
- **Address-poisoning protection:** the last 20 transactions are parsed to learn who you pay; a destination or an incoming dust transfer that matches the first 4 and last 4 characters of a known address is flagged.
- **Seeker:** Seeker Genesis Token detection with Solana Mobile's official `@solana-mobile/skr-genesis-token`, and the wallet's **SKR** balance (mint `SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3`). Cosmetic only: nothing is gated or paid.
- **On the phone:** camera QR scanning (`expo-camera`), notifications and a background task for the daily summary and alerts (`expo-notifications`, `expo-background-task`), home-screen widgets (`react-native-android-widget`), and a `salvio://scan?address=` deep link. **"Check with Salvio"** appears in Android's text-selection menu and share sheet in any app: an address in the text opens its verdict, anything else is searched by name. The verdict and transaction results are also felt, with a different **haptic** pattern for green, yellow and red.

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Built With

<div id="built-with"></div>

[![TypeScript][ts-badge]][ts-url]
[![React Native][rn-badge]][rn-url]
[![Expo][expo-badge]][expo-url]
[![Solana][sol-badge]][sol-url]
[![Hono][hono-badge]][hono-url]
[![Node.js][node-badge]][node-url]
[![PostgreSQL][pg-badge]][pg-url]
[![Docker][docker-badge]][docker-url]
[![Cloudflare Workers][cf-badge]][cf-url]

- **App:** Expo SDK 58 (expo-router) · React Native · Mobile Wallet Adapter through `@wallet-ui/react-native-web3js` · `@solana/web3.js` · TanStack Query · expo-camera · expo-notifications · react-native-android-widget · Jest
- **Server:** Hono · Node + Postgres in production (Docker on a VPS), or a Cloudflare Worker with KV · Vitest
- **Data:** Coingecko API (onchain and coins endpoints) · Jupiter (swap quotes and transactions) · Solana RPC
- **Chain:** Solana Devnet (lessons and faucet) and Mainnet (wallet)

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Architecture

<div id="architecture"></div>

```text
 Android phone / Seeker                     salvio.jbnado.dev (Hono)                   Upstream
┌───────────────────────────┐  HTTPS, no keys  ┌────────────────────────────┐  keys   ┌──────────────────┐
│ Salvio (Expo / RN)        │ ───────────────► │ /v1/risk  /v1/signals      │ ──────► │ Coingecko API    │
│ Learn · Explore · Wallet  │                  │ /v1/trending /v1/tokens …  │ ──────► │ Jupiter          │
│ widgets · notifications   │                  │ /v1/rpc  /v1/faucet        │ ──────► │ Solana RPC       │
└─────────────┬─────────────┘                  │ cache + stale copy if down │         └──────────────────┘
              │ Mobile Wallet Adapter          └────────────────────────────┘
              ▼ connect · sign message · sign transactions
   Phantom · Solflare · Seeker wallet ──► Solana Devnet (lessons) · Mainnet (wallet)
```

- **`app/`**: Expo SDK 58 (expo-router). Pure logic in `app/src/lib` (tested with jest-expo), screens in `app/src/features`, widgets in `app/src/widget`, the background task in `app/src/background`.
- **`server/`**: Hono API: the Coingecko proxy (risk, signals, search, radar, trending, charts, FX), the Devnet faucet, the Jupiter proxy and the Seeker/SKR lookup. Tested with Vitest. Runs as a Cloudflare Worker (KV) or on Node + Postgres (Docker); production is the Node build on a VPS. It also serves the landing page.
- **`docs/`**: design spec, implementation plan, submission checklist and the images in this README.

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Track Fit: Seeker Mobile

<div id="track-fit"></div>

How Salvio answers each judging criterion of the track:

| Criterion | How Salvio answers it |
|---|---|
| **Usefulness** | A real problem for a specific user: a beginner about to buy a token or send money, with no way to tell a trap. Salvio checks right before the signature, and teaches the basics first with practice money. |
| **Coingecko data at work** | The data drives every decision: 16 endpoints behind the risk light, live signals, charts, radars, the quiz, the lessons, wallet prices, alerts, widgets and currencies. See [How Coingecko API is used](#how-coingecko-api-is-used). |
| **Execution** | Native app from the official template, deployed server, Devnet lessons and a Mainnet wallet, unit tests for the app and server, and a GitHub Actions build that publishes the APK. |
| **Solana integration** | Mobile Wallet Adapter to connect and sign, Devnet transfers and Memo transactions, Mainnet SPL transfers, Jupiter swaps, account clean-up and on-chain history for address-poisoning checks. See [How Solana Mobile is used](#how-solana-mobile-is-used). |
| **Design and demo** | One look across the app: plain words, a verdict that never predicts prices, and every risky step explained before the wallet opens. |
| **Only makes sense on a phone** | The camera scans token QR codes, notifications and widgets keep you posted from the home screen, and the wallet app on the same device signs every step. |
| **Seeker bonus** | Seeker Genesis Token detection with the official package, SKR balance and an SKR lesson. |

And the hard requirements, with where to find them: **official template** (`app/` scaffolded with `npx solana-mobile create`, template `expo-web3js-wallet`) · **native Android** (Expo / React Native, no web wrapper) · **connect and sign through Mobile Wallet Adapter** (`app/src/wallet/WalletProviders.tsx`, the lessons, `SendScreen`, `SwapScreen`) · **Coingecko API at the core, attributed** (`server/src/coingecko.ts`, `CoinGeckoAttribution`) · **API key out of the APK** (every call goes through `server/`) · **works on Devnet and Mainnet** · **built during the hackathon** (first commit Dec 5, 2026).

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Getting Started

<div id="getting-started"></div>

Two apps in one repository: the Android app in `app/` and its API in `server/`. The app talks only to the server.

### Prerequisites

<div id="prerequisites"></div>

- Node.js (CI builds with Node 24)
- For the app: JDK 17 and the Android SDK to build locally, or an Expo account for EAS builds
- For the server: a Coingecko API key, a Jupiter API key and a Devnet keypair for the faucet
- A Mobile Wallet Adapter wallet on your phone: Phantom, Solflare or the Seeker wallet

### Server

<div id="server"></div>

```bash
cd server
npm install
cp .dev.vars.example .dev.vars   # COINGECKO_API_KEY, JUPITER_API_KEY, FAUCET_SECRET_KEY (devnet keypair JSON array)
npm test
npm run dev                      # local Worker on http://localhost:8787
```

**Node + Postgres (what production runs):** `docker build -t salvio-server server/`, then run it with `DATABASE_URL`, `COINGECKO_API_KEY`, `JUPITER_API_KEY`, `FAUCET_SECRET_KEY`, `MAINNET_RPC_URL` (a keyed provider such as Helius; the public RPC works but rate-limits), and optionally `DEVNET_RPC_URL` and `PORT`. The KV table is created on start. Put it behind an HTTPS reverse proxy that sets `X-Real-Ip` (used for the faucet's per-IP limit). `GET /health` is the health check.

**Cloudflare Worker (alternative):**

```bash
npx wrangler kv namespace create CACHE    # put the ids in wrangler.toml
npx wrangler kv namespace create FAUCET
npx wrangler secret put COINGECKO_API_KEY
npx wrangler secret put JUPITER_API_KEY
npx wrangler secret put FAUCET_SECRET_KEY
npm run deploy
```

Fund the faucet with Devnet SOL: `GET /v1/faucet/address` returns its address.

### App

<div id="app"></div>

```bash
cd app
npm install
cp .env.example .env             # EXPO_PUBLIC_API_URL=https://<your-server>, optional EXPO_PUBLIC_MAINNET_RPC
npm test
npx eas build -p android --profile development   # dev client, then: npx expo start
npx eas build -p android --profile preview       # installable APK
```

**Without EAS:** push a tag such as `v0.3.0` and GitHub Actions ([`android-apk.yml`](.github/workflows/android-apk.yml)) runs the tests, builds a release APK with Gradle and publishes it as a GitHub release.

**Wallet on Devnet for the lessons:** in Phantom go to Settings → Developer Settings → Testnet Mode → Solana Devnet; in Solflare, Settings → General → Network → Devnet. The Wallet tab uses Mainnet.

Deep link for testing the scanner: `adb shell am start -d "salvio://scan?address=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"`.

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Project Structure

<div id="project-structure"></div>

| Part | Stack | Runs on |
|---|---|---|
| [`app/`](app) | Expo SDK 58, React Native, Mobile Wallet Adapter, widgets, background task | Android (Seeker or any phone) |
| [`server/`](server) | Hono API, Coingecko proxy, Devnet faucet, Jupiter proxy, landing page | Node + Postgres (production) or Cloudflare Worker |
| [`docs/`](docs) | Design spec, plan, submission checklist, README images | — |

```text
salvio/
├─ app/        # Expo app: src/features (screens), src/lib (pure logic + tests), src/widget, src/background
├─ server/     # Hono API: src/ (routes, Coingecko client, cache), site/ (landing page), test/
└─ dapp-store/  # Solana dApp Store listing: text, icon, banner, screenshots
```

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Roadmap

<div id="roadmap"></div>

- [x] App from the official Solana Mobile template, one Mobile Wallet Adapter provider per network (Learn = Devnet, Wallet = Mainnet)
- [x] 8 lessons with real Devnet transactions, the practice SOL faucet and the "Trap or not?" challenge
- [x] Risk light with reasons, live signals, price charts, search, trending and just-launched radars, QR scanning and deep links
- [x] Mainnet wallet: send, Jupiter swaps, check-up, address-poisoning protection and spam detection
- [x] Daily summary, ±10% alerts and the wallet watchdog as notifications, plus three home-screen widgets
- [x] Seeker Genesis Token detection, SKR balance and the SKR lesson
- [x] 10 currencies, English and Portuguese
- [ ] Mainnet test with a real balance
- [ ] dApp Store release (signed APK and publisher NFT)

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Safety & Compliance

<div id="safety"></div>

- **Not financial advice.** Prices and risk data can be delayed or wrong. Green means fewer known traps, never "it will go up".
- **Non-custodial.** Salvio never sees a seed phrase or a private key; your wallet app signs every transaction.
- **Keys stay on the server.** The Coingecko, Jupiter and RPC provider keys live only in the server's environment, never in the APK or this repo.
- **Attribution.** "Powered by Coingecko API" sits next to Coingecko data on every screen and widget, linked to coingecko.com/en/api.
- **Practice is separate from real money.** Lessons run on Devnet, and practice and real-wallet authorizations are kept apart.

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## License

<div id="license"></div>

The app keeps the Apache License 2.0 that came with the Solana Mobile template; see [`app/LICENSE`](app/LICENSE).

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

## Team

<div id="team"></div>

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/Jbnado">
        <img src="https://github.com/Jbnado.png" width="110" height="110" alt="João Bernardo"><br />
        <sub><b>João Bernardo</b></sub>
      </a><br />
      <sub>Owner · <a href="https://github.com/Jbnado">@Jbnado</a></sub>
    </td>
    <td align="center">
      <a href="https://github.com/Kc1t">
        <img src="https://github.com/Kc1t.png" width="110" height="110" alt="Kauã Miguel"><br />
        <sub><b>Kauã Miguel</b></sub>
      </a><br />
      <sub>Member · <a href="https://github.com/Kc1t">@Kc1t</a></sub>
    </td>
  </tr>
</table>

Repository: [github.com/Jbnado/salvio](https://github.com/Jbnado/salvio) · Website: [salvio.jbnado.dev](https://salvio.jbnado.dev)

<p align="right">(<a href="#readme-top">Back to top</a>)</p>

<!-- BADGE LINKS -->
[ts-badge]: https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white
[ts-url]: https://www.typescriptlang.org/
[rn-badge]: https://img.shields.io/badge/React%20Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[rn-url]: https://reactnative.dev/
[expo-badge]: https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white
[expo-url]: https://expo.dev/
[sol-badge]: https://img.shields.io/badge/Solana-9945FF?style=for-the-badge&logo=solana&logoColor=white
[sol-url]: https://solana.com/
[hono-badge]: https://img.shields.io/badge/Hono-E36002?style=for-the-badge&logo=hono&logoColor=white
[hono-url]: https://hono.dev/
[node-badge]: https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white
[node-url]: https://nodejs.org/
[pg-badge]: https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white
[pg-url]: https://www.postgresql.org/
[docker-badge]: https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white
[docker-url]: https://www.docker.com/
[cf-badge]: https://img.shields.io/badge/Cloudflare%20Workers-F38020?style=for-the-badge&logo=cloudflareworkers&logoColor=white
[cf-url]: https://workers.cloudflare.com/
