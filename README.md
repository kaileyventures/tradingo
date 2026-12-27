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
| Chart UI | Full chart UI library embed: drawing tools, flyout favourites, crosshair, candle countdown |
| Candle colours | Bot colours. Dark: cyan `#26c6da` / pink `#e91e63`. Light: teal `#4db6ac` / red `#ef5350` |
| Theme | Dark and light toggle, tiny button on the side, choice saved |
| Logo | Tradingo mark only, white on dark, black on light |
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

All 19, every one working:

`1m 2m 3m 5m 10m 15m 30m 45m 1h 90m 2h 3h 4h 6h 8h 12h 1D 1W 1M`

Plus custom. Tap **Custom TF**, type `7m`, `25m`, `2h`, `5h`, `3d`, `2w`, done. Customs save to your favourites. Non-native timeframes fold accurately from base candles, weekly buckets start Monday UTC, monthly follows the calendar.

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

```text
tradingo/
  index.html                    app shell, PWA meta
  assets/
    logo.svg                    Tradingo mark, README logo
  functions/
    api/candles.ts              OANDA proxy, token secret server-side
  public/
    manifest.webmanifest        PWA manifest
    sw.js                       service worker, live data never cached
    icon.svg                    app icon
  src/
    main.tsx                    entry, install prompt, service worker
    App.tsx                     layout, theme, logo, install button
    styles.css                  theme, layout, mobile app feel
    modules/
      tv/                       live chart
        TvChart.tsx             chart UI library embed, themes, custom TF button
        datafeed.ts             symbol resolve, bars, live subscribe
        exchanges.ts            16 crypto exchange adapters
        stream.ts               websocket live streams
        fold.ts                 timeframe folding, custom TF parsing
      chart/                    own canvas engine, kept in repo
        ChartCanvas.tsx         pan, pinch, price squeeze, timer
        TopBar.tsx              symbol search, timeframes, indicators
        BottomBar.tsx           ranges, log scale, NY clock
        RightRail.tsx           watchlist and objects panels
      feed/                     own feed layer for the canvas engine
        feed.ts                 search, fetch, subscribe
        exchanges.ts            exchange adapters
        stream.ts               websocket streams
        fold.ts                 timeframe folding
      drawing/
        LeftToolbar.tsx         flyout tool groups, star favourites
        ToolIcon.tsx            SVG tool icons
        tools.ts                tool definitions, fib levels
        types.ts                drawing types
      favourites/
        FavouritesBar.tsx       draggable icon-only favourites
      indicators/
        calc.ts                 EMA, RSI, ICT zones, killzones
      settings/
        store.ts                settings, bot candle colours
        SettingsPanel.tsx       theme, colours, grid, timer, magnet
      data/
        symbols.ts              price formatting
        types.ts                candle types
      watchlist/
        Watchlist.tsx           watchlist panel
  .planning/                    GSD core, see below
  ROADMAP.md                    tick list
  CHANGELOG.md                  Added / Fixed / Improved
```

One module, one job. No big files.

## GSD core

- `.planning/PROJECT.md` what this is, the rules
- `.planning/STATE.md` current state, next steps
- `ROADMAP.md` what is done, what is next
- `CHANGELOG.md` every change under Added / Fixed / Improved
- Rule of the house: preview first, approval, then commit

## Graphify

- Small repo, graphify not needed yet. Rule: graphify only large repos, 50+ files, 10k+ lines, many modules.
- Log: 2026-12-28 checked, repo under threshold, skipped. Re-check when modules grow.

## Roadmap bits

- [x] 16 crypto exchanges real-time, forex and gold proxy
- [x] All 19 timeframes plus custom
- [x] Dark and light bot candles, clean chart default
- [x] Installable PWA, tiny side install button
- [ ] `OANDA_TOKEN` secret in Cloudflare
- [ ] Custom domain once approved
- [ ] UI polish pass, hauli hauli

---

<p align="center">Developed by <strong>Yallah Habibi</strong></p>
