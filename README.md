<p align="center">
  <img src="assets/logo.svg" alt="Tradingo logo" width="96" />
</p>

<h1 align="center">Tradingo</h1>

<p align="center">
  Clean charts, real-time data, zero clutter.<br/>
  Open it, pick a symbol, trade the plan.
</p>

<p align="center">
  <a href="https://tradingo.pages.dev"><img alt="Live" src="https://img.shields.io/badge/live-tradingo.pages.dev-14b8c4?style=flat-square" /></a>
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5a4fcf?style=flat-square" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-React-3178c6?style=flat-square" />
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/Cloudflare-Pages-f38020?style=flat-square" />
</p>

<p align="center">
  <strong><a href="https://tradingo.pages.dev">tradingo.pages.dev</a></strong>
</p>

---

## What you get

| Thing | How it works |
|---|---|
| Default chart | `BINANCE:BTCUSDT`, clean, no indicator loaded by default |
| Chart UI | Chart UI library embed, picked by the owner, risk noted and accepted by him: drawing tools, flyout favourites, crosshair, candle countdown. No third-party branding shows in the UI |
| Candle colours | Bot colours. Dark: cyan `#26c6da` / pink `#e91e63`. Light: teal `#4db6ac` / red `#ef5350` |
| Theme | Dark and light toggle, tiny button on the side, choice saved |
| Logo | Tradingo mark only, white on dark, black on light |
| App icon | New Tradingo mark, white on dark navy tile, favicon and PWA icon |
| Domain | Live on tradingo.pages.dev. tradingo.eu.org applied, approval pending |
| Mobile | App feel, installable PWA, standalone display, safe-area insets, no tap highlights |
| Install button | Small round icon on the side, only shows when install is available |
| Data honesty | Real-time only. No delayed source, no silent fallback. A failed source shows honest no-data |

## Data sources

### Crypto, 16 exchanges

Search like `BINANCE:BTCUSDT`, `OKX:ETHUSDT`, `COINBASE:BTCUSD`.

Binance, Bybit, OKX, KuCoin, Coinbase, Kraken, Bitstamp, Gate.io, MEXC, Bitget, HTX, BingX, Crypto.com, Bitfinex, Gemini, Upbit.

- WebSocket live where the exchange supports it: Binance, Bybit, OKX, KuCoin, Kraken, Gate.io, Bitget
- 1 second polling for the rest
- Coins include BTC, ETH, SOL, XRP, DOGE, ADA, LTC, BNB, AVAX, LINK, DOT, NEAR, UNI, ATOM, XLM, ETC, FIL, ARB, OP, INJ, SUI, PEPE, SHIB, TRX, BCH and more
- USD pairs on Coinbase, Kraken, Bitstamp, Bitfinex, Gemini. KRW on Upbit. USDT on most others
- If an exchange geo-blocks your region, that symbol shows no-data. It never quietly shows another exchange under its name

### Forex, metals, oil

Through the OANDA proxy in `functions/api/candles.ts`, polled every second.

EURUSD, GBPUSD, USDJPY, USDCHF, AUDUSD, NZDUSD, USDCAD, EURGBP, EURJPY, GBPJPY, AUDJPY, EURCHF, GBPCHF, AUDNZD, EURAUD, GBPAUD, USDINR, EURINR, GBPINR, XAUUSD, XAGUSD, USOIL, UKOIL.

Prefix form works too, like `OANDA:XAUUSD`.

> Gold and forex need the `OANDA_TOKEN` secret set in Cloudflare Pages. Until then they show honest no-data. The token stays server-side, it never ships to the browser and never lives in this repo.

## Timeframes

All 25, every one working:

`1s 5s 10s 15s 30s 45s 1m 2m 3m 5m 10m 15m 30m 45m 1h 90m 2h 3h 4h 6h 8h 12h 1D 1W 1M`

Plus custom. Tap **Custom TF**, type `7s`, `20s`, `7m`, `25m`, `2h`, `5h`, `3d`, `2w`, done. Customs save to your favourites. Non-native timeframes fold accurately from base candles, weekly buckets start Monday UTC, monthly follows the calendar.

Seconds accuracy, plain: Binance, OKX and Upbit serve native 1s history, Gate.io native 10s (so 10s/30s fold from real bars). Every other exchange and OANDA build seconds bars live from their own trade stream or 1s price polls, starting empty when you open the chart, history grows while you watch. No fake bars folded down from 1m, ever. Ticker-polled sources show volume 0 on seconds bars instead of a made-up number.

## Run it

```sh
npm install
npm run dev      # local dev
npm run build    # typecheck + production build
```

Deploy: Cloudflare Pages, connected to this repo, `main` branch auto-deploys. Build command `npm run build`, output `dist`.

### Env

| Name | Where | Notes |
|---|---|---|
| `OANDA_TOKEN` | Cloudflare Pages secret | Forex, gold, silver, oil proxy. Server-side only, no value in code or docs |

## Module map

### How data moves

```mermaid
flowchart LR
    User([User]) --> Index[index.html<br/>app shell, PWA meta]
    Index --> Main[src/main.tsx<br/>entry, install prompt, service worker]
    Main --> App[src/App.tsx<br/>layout, theme, logo, install]
    App --> TvChart[src/modules/tv/TvChart.tsx<br/>chart embed, themes, custom TF]
    TvChart --> Datafeed[src/modules/tv/datafeed.ts<br/>symbol resolve, bars, subscribe]
    Datafeed --> Exchanges[src/modules/tv/exchanges.ts<br/>16 crypto adapters, REST history]
    Datafeed --> Stream[src/modules/tv/stream.ts<br/>WebSocket and polling live bars]
    Datafeed --> Fold[src/modules/tv/fold.ts<br/>timeframe folding, custom TF parsing]
    Datafeed --> Proxy[functions/api/candles.ts<br/>OANDA proxy, server-side token]
    Proxy --> OANDA[OANDA<br/>forex, metals, oil]
    Exchanges --> Crypto[Crypto exchanges<br/>real-time REST]
    Stream --> Live[Crypto live feeds<br/>WebSocket or 1 second polling]
    App -. dark or light theme .-> TvChart
    App -. logo and tiny install button .-> User
    Public[public/<br/>manifest, service worker, icons] -. PWA .-> Main
```

### Modules

| Module | Job | Files | Status |
|---|---|---|---|
| App shell | Entry, layout, theme toggle, Tradingo logo, install button, global styles | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/vite-env.d.ts` | Live |
| `tv` | Live chart embed, symbol resolve, history bars, live subscribe, custom timeframes, bot candle themes | `src/modules/tv/TvChart.tsx`, `src/modules/tv/datafeed.ts`, `src/modules/tv/exchanges.ts`, `src/modules/tv/stream.ts`, `src/modules/tv/fold.ts`, `src/modules/tv/seconds.ts` | Live |
| `chart` | Own canvas engine with pan, pinch, price squeeze, top bar, bottom bar and right rail | `src/modules/chart/ChartCanvas.tsx`, `src/modules/chart/TopBar.tsx`, `src/modules/chart/BottomBar.tsx`, `src/modules/chart/RightRail.tsx` | Kept in repo |
| `feed` | Own feed layer for the canvas engine: search, fetch, subscribe, folding | `src/modules/feed/feed.ts`, `src/modules/feed/exchanges.ts`, `src/modules/feed/stream.ts`, `src/modules/feed/fold.ts` | Kept in repo |
| `drawing` | Drawing tool definitions, flyout toolbar, SVG icons, fib levels | `src/modules/drawing/LeftToolbar.tsx`, `src/modules/drawing/ToolIcon.tsx`, `src/modules/drawing/tools.ts`, `src/modules/drawing/types.ts` | Kept in repo |
| `favourites` | Draggable icon-only favourites bar for the own canvas engine | `src/modules/favourites/FavouritesBar.tsx` | Kept in repo |
| `indicators` | EMA, RSI, ICT zones and killzone calculations for the own canvas engine | `src/modules/indicators/calc.ts` | Kept in repo |
| `settings` | Own canvas settings store, bot candle colours and settings panel | `src/modules/settings/store.ts`, `src/modules/settings/SettingsPanel.tsx` | Kept in repo |
| `watchlist` | Watchlist panel for the own canvas engine | `src/modules/watchlist/Watchlist.tsx` | Kept in repo |
| `data` | Shared candle types and symbol or price formatting helpers | `src/modules/data/types.ts`, `src/modules/data/symbols.ts` | Kept in repo |
| `functions` | Cloudflare Pages Function proxy for OANDA forex, metals and oil candles | `functions/api/candles.ts` | Live |
| `public` | PWA manifest, service worker and app icons | `public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png` | Live |
| `assets` | Tradingo logo used at the top of this README | `assets/logo.svg` | Live |
| `planning` | GSD core project notes, current state, roadmap and changelog | `.planning/PROJECT.md`, `.planning/STATE.md`, `ROADMAP.md`, `CHANGELOG.md` | Live |
| Root config | Package, TypeScript, Vite and ignore rules | `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.tsbuildinfo`, `vite.config.ts`, `.gitignore` | Live |

Live means wired into the current app or docs. Kept in repo means the own canvas engine code is still here, but `src/App.tsx` does not import it right now.

### Full file tree

```text
tradingo/
  .gitignore
  .planning/
    PROJECT.md
    STATE.md
  assets/
    logo.svg
  functions/
    api/
      candles.ts
  public/
    icon-192.png
    icon-512.png
    icon-maskable-512.png
    icon.svg
    manifest.webmanifest
    sw.js
  src/
    App.tsx
    main.tsx
    styles.css
    vite-env.d.ts
    modules/
      chart/
        BottomBar.tsx
        ChartCanvas.tsx
        RightRail.tsx
        TopBar.tsx
      data/
        symbols.ts
        types.ts
      drawing/
        LeftToolbar.tsx
        ToolIcon.tsx
        tools.ts
        types.ts
      favourites/
        FavouritesBar.tsx
      feed/
        exchanges.ts
        feed.ts
        fold.ts
        stream.ts
      indicators/
        calc.ts
      settings/
        SettingsPanel.tsx
        store.ts
      tv/
        TvChart.tsx
        datafeed.ts
        exchanges.ts
        fold.ts
        stream.ts
      watchlist/
        Watchlist.tsx
  CHANGELOG.md
  README.md
  ROADMAP.md
  index.html
  package-lock.json
  package.json
  tsconfig.json
  tsconfig.tsbuildinfo
  vite.config.ts
```

Local generated folders like `node_modules/`, `dist/` and `preview/` are not part of the repo map.

One module, one job. No big files.

## GSD core

- `.planning/PROJECT.md` what this is, the rules
- `.planning/STATE.md` current state, next steps
- `ROADMAP.md` what is done, what is next
- `CHANGELOG.md` every change under Added / Fixed / Improved
- Rule of the house: preview first, approval, then commit

## Graphify

- Small repo, graphify not needed yet. Rule: graphify only large repos, 50+ files, 10k+ lines, many modules.
- Log: 2026-12-28 checked, repo under threshold, skipped. Re-checked 2026-12-28 after the module map update, still small, skipped again. Next check when the repo crosses 50+ files or 10k+ lines.

## Roadmap bits

- [x] 16 crypto exchanges real-time, forex and gold proxy
- [x] All 25 timeframes (seconds included) plus custom
- [x] Dark and light bot candles, clean chart default
- [x] Installable PWA, tiny side install button, new app icon
- [x] Default chart `BINANCE:BTCUSDT`, Tradingo logo theme aware
- [x] Seconds timeframes, native history where served, live-built elsewhere, no fake bars
- [ ] `OANDA_TOKEN` secret in Cloudflare, forex and gold go live after that
- [ ] tradingo.eu.org domain once approved
- [ ] README screenshot, waiting on a real phone screenshot, no fake one
- [ ] UI polish pass, hauli hauli

---

<p align="center">Developed by <strong>Yallah Habibi</strong></p>
