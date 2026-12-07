# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

People who just got a Solana Seeker phone (or want to start in crypto) and do not know what to do next. New to crypto, not necessarily new to phones or apps. Portuguese (Brazil) and English speakers. They hold small amounts and are the main targets of scams (fake airdrops, lookalike addresses, spam tokens, drainer approvals).

## Product Purpose

Salvio teaches by doing, then protects. Short lessons run real Devnet transactions through the user's own wallet (Mobile Wallet Adapter); after the lessons, the Wallet tab works on mainnet and explains and guards each risky moment: rent deposits, fees, slippage, lookalike addresses, spam and dust, token risk before sending or swapping. A daily summary, ±10% alerts and a home-screen widget give a reason to come back. Success: a beginner finishes the lessons, then sends, swaps and cleans up their wallet without being trapped.

## Positioning

The only one that goes from learning with real transactions to a protective wallet in one app: the lessons are the wallet's own screens, and protection happens at the moment of risk (checks the destination against the user's own history, the token before buying, the wallet's leftover accounts and permissions). Other apps in the category are token scanners or trading radars for people who already know.

## Operating Context

- Used one-handed on a phone, often right after buying or receiving the Seeker, and again when about to send, swap or scan a token someone shared.
- Every signature happens in the user's wallet app (Seed Vault, Phantom, Solflare); Salvio never holds keys.
- Learn tab runs on Devnet (practice money); Wallet tab runs on mainnet (real money) and must always look like real money.
- Data from CoinGecko API (prices, risk inputs, trending tokens, holders, trades, history) through Salvio's server; every screen with that data shows "Data by CoinGecko API".

## Capabilities and Constraints

- Expo SDK 58 / React Native, expo-router tabs: Learn, Scanner, Wallet, Settings. Android only for the hackathon (Seeker Mobile track); works on any Android phone with an MWA wallet.
- Features: 7 required lessons + SKR lesson; quiz cards; live DEX comparison and time machine lesson cards; "Trap or not?" live quiz; token scanner (QR, risk light, live signals); send (SPL + SOL, lookalike checks); swap via Jupiter (route shown); spam hiding; wallet check-up (recover rent, unwrap SOL, burn spam, revoke delegations); watchlist; daily notification and alerts; home widget; Seeker Genesis Token / SKR detection.
- Risk light semantics are fixed: green (fewer known traps), yellow (caution), red (high risk). Never implies "will go up".
- No streaks, no learn-to-earn, no custody, not financial advice.
- Deadline: hackathon submission by 2026-12-15 23:59 UTC; v1.0 is the submitted build.

## Brand Commitments

- Name: Salvio. Bilingual copy (pt-BR primary for the team, en for judges).
- Voice: plain words, explains the "why", calm and direct, never hype. (Inferred from existing copy; confirm.)

## Evidence on Hand

- Live mainnet data through https://salvio.jbnado.dev; real wallets show real recoverable rent (e.g. 0.37–1.22 SOL in sampled trader wallets, simulated, not users of Salvio).
- No users, testimonials or metrics yet; do not invent any.

## Product Principles

1. Learn on the real screens: the lesson and the wallet are the same app.
2. Protect at the moment of risk, and say why in one sentence.
3. Real money must always look different from practice money.
4. Never hype: green is "fewer traps", not "buy".
5. The user's wallet signs everything; Salvio only prepares and explains.

## Accessibility & Inclusion

Beginners, often on mid-range Android phones; large readable text, 48dp touch targets, color never the only signal for risk (always a word and reasons next to the light). (Inferred; no formal standard set.)
