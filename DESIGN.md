---
name: Salvio
description: The receipt you get before money moves. Paper slips on a bank counter, verdicts stamped in ink.
colors:
  counter: "#EEF3EF"
  paper: "#FFFFFF"
  perforation: "#C9D6CE"
  ink: "#0F2A22"
  ink-muted: "#3B5249"
  ink-subtle: "#566B62"
  stamp-forest: "#0F3B2E"
  stamp-forest-soft: "#DCE9E1"
  stamp-green: "#0B7A4B"
  stamp-green-soft: "#D9F2E5"
  stamp-amber: "#9A5B00"
  stamp-amber-soft: "#FAEDD5"
  stamp-red: "#C2261F"
  stamp-red-soft: "#FBE4E1"
  security-band: "#24124A"
  security-mint: "#C9F7E3"
  practice-ink: "#71857B"
  print-green: "#14F195"
  print-violet: "#9945FF"
typography:
  display:
    fontFamily: "Archivo_800ExtraBold"
    fontSize: "28px"
    lineHeight: 1.2
    letterSpacing: "-0.6px"
  body:
    fontFamily: "Archivo_400Regular"
    fontSize: "16px"
    lineHeight: 1.45
  label:
    fontFamily: "Archivo_700Bold"
    fontSize: "16px"
  small:
    fontFamily: "Archivo_400Regular"
    fontSize: "13px"
  amount:
    fontFamily: "JetBrainsMono_700Bold"
    fontSize: "34px"
    letterSpacing: "-1px"
  data:
    fontFamily: "JetBrainsMono_500Medium"
    fontSize: "13px"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  xxl: "28px"
components:
  slip:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "16px"
  button-primary:
    backgroundColor: "{colors.stamp-forest}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.stamp-forest}"
    rounded: "{rounded.md}"
    height: "52px"
  real-money-band:
    backgroundColor: "{colors.security-band}"
    textColor: "{colors.security-mint}"
    typography: "{typography.data}"
    rounded: "{rounded.sm}"
  practice-mark:
    textColor: "{colors.practice-ink}"
    typography: "{typography.data}"
---

## Overview

Salvio is used one-handed, in daylight, by people new to crypto, right before money moves. The world is a bank counter: a pale sage counter (`counter`), white paper slips on it, deep forest-green ink, and rubber-stamp inks for verdicts. Solana green and violet appear only as print colors in the drawings. Every answer reads like a receipt: what will happen, what it costs, and a stamped verdict with the reasons printed under it.

Two kinds of paper never mix. Practice (Devnet, Learn tab) carries a dashed `TREINO · DEVNET` mark. Real money (mainnet, Wallet tab) always carries the dark security band at the top.

Source of truth: `app/src/ui/theme.ts` (tokens, direction contract) and `app/src/ui/kit.tsx` (components).

## Colors

- `counter` is the screen background; `paper` is every surface. No other grounds.
- `stamp-forest` is the one action color (primary buttons, links, progress, the live quiz slip).
- Green, amber and red are stamp inks for risk and outcomes only. Each has a `-soft` paper tint for banners. All ink-on-tint pairs pass 4.5:1.
- `security-band` (deep violet) + `security-mint` belong only to real-money surfaces.
- `print-green` and `print-violet` are for drawings only, never for text or controls.

## Typography

Archivo for words, JetBrains Mono for anything a till would print: amounts, addresses, percentages, XP, data labels. On Android a custom font ignores `fontWeight`, so each weight is its own family (`family` in theme.ts); kit text components map `fontWeight` to the right Archivo file automatically. Raw `<Text>` must set `fontFamily` itself.

## Layout

Single column, 20px screen padding, 16px between slips. One slip, one verdict, one action per decision. Touch targets are at least 48dp (buttons are 52).

## Elevation & Depth

One soft paper shadow (`paperShadow`: y 2, blur 6, 8% ink; elevation 2). Slips never nest.

## Shapes

Small radii (4–8px): paper, not pills. The torn zigzag edge marks a receipt that is the answer (check-up total, quiz result). Perforated dashed lines divide parts of a slip. The circular stamp, rotated -9°, is the only rotated element and is reserved for verdicts.

## Components

- `Card`: a slip. `torn` adds the zigzag bottom edge.
- `Perforation`: dashed divider inside a slip.
- `Stamp`: verdict ring with the level word; used by `RiskLight` and the clean check-up.
- `RiskLight`: stamp + level word + one-line meaning + reasons. Never color alone.
- `Banner`: one message per decision band, with icon. `tone="real"` renders the security band.
- `PracticeMark`: dashed `TREINO · DEVNET` label on practice screens.
- `Mono`: amounts and data.
- `Button`: primary (filled stamp-forest), secondary (paper with forest outline), danger, ghost (underlined).
- `Art` (`src/ui/art`): one drawing per learn card and onboarding step, mapped in `names.ts`, in an offset-print (risograph) style. Each drawing is printed twice: a color pass shifted 5,4 with flat fills in the print colors (green, violet, plus red/amber/mint when they carry meaning), then a forest-green ink pass on top at stroke 3, round caps, no fills. Shapes take a `tint` and both passes read it. Labels are numbers or tickers only (no words), in JetBrains Mono. New drawings reuse the primitives (`coin`, `slip`, `phone`, `arrow`, `check`, `cross`, `key`, `padlock`, `stamp`); no photos, gradients, or another style.

## Do's and Don'ts

- Do put a word and a reason next to every risk color.
- Do show amounts in mono, with the USD estimate under the token amount.
- Don't use green to mean "buy" or "will go up"; green means fewer known traps.
- Don't use the security band or its violet on practice screens, or the practice mark on mainnet.
- Don't add thick colored side borders, gradients, or glass; emphasis is weight, size and ink.
