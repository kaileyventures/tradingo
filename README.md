# Tradingo

Own chart website. Clean chart by default, drawing tools, real-time data, no clutter.

- Live: https://tradingo.pages.dev
- Repo: https://github.com/kaileyventures/tradingo
- Developed by Yallah Habibi

## Run

```sh
npm install
npm run dev
npm run build
```

## Data

- 16 crypto exchanges, real-time websocket or 1s polling, `EXCHANGE:BTCUSDT` search.
- Forex, gold, silver, oil via OANDA proxy `functions/api/candles.ts`.
  Set secret `OANDA_TOKEN` in Cloudflare Pages settings. Token never ships to the client.
- No delayed source, no silent fallback. A failed source shows honest no-data.
- All 19 timeframes plus custom, folded accurately from base candles.

## Module map

```text
tradingo/
  index.html                  app shell, PWA meta
  functions/
    api/candles.ts            OANDA proxy, token secret server-side
  public/
    manifest.webmanifest      PWA manifest
    sw.js                     service worker, live data never cached
    icon.svg                  app icon
  src/
    main.tsx                  entry, install prompt, service worker
    App.tsx                   layout, state, feed wiring
    styles.css                theme, layout, mobile app feel
    modules/
      chart/
        ChartCanvas.tsx       own canvas: pan, pinch, price squeeze, timer, drawings render
        TopBar.tsx            logo, symbol search, timeframes, custom TF, indicators
        BottomBar.tsx         source status, timezone, credit
      feed/
        feed.ts               symbol search, fetch, subscribe, resolution labels
        exchanges.ts          16 crypto exchange adapters
        stream.ts             websocket live streams
        fold.ts               timeframe folding, custom TF parsing
      drawing/
        LeftToolbar.tsx       flyout tool groups, star favourites
        ToolIcon.tsx          SVG tool icons
        tools.ts              tool definitions, fib levels
        types.ts              drawing types
      favourites/
        FavouritesBar.tsx     draggable icon-only favourites, reorder
      indicators/
        calc.ts               EMA, RSI, ICT zones, killzones
      settings/
        store.ts              settings, bot candle colours, localStorage
        SettingsPanel.tsx     theme, colours, grid, timer, magnet, timezone
      data/
        symbols.ts            price formatting
        types.ts              candle types
      watchlist/
        Watchlist.tsx         watchlist panel
  .planning/                  GSD core: PROJECT.md, STATE.md
  ROADMAP.md                  GSD roadmap
  CHANGELOG.md                Added / Fixed / Improved
```

## GSD core

- `.planning/PROJECT.md` what this is, rules
- `.planning/STATE.md` current state, next steps
- `ROADMAP.md` tick list
- `CHANGELOG.md` every change, Added / Fixed / Improved
- Preview first, approval, then commit. Modular code, one module one job.

## Graphify

- Small repo, graphify not needed yet. Rule: graphify only large repos (50+ files, 10k+ lines, many modules).
- Log: 2026-12-28 checked, repo under threshold, skipped. Re-check when modules grow.

## Mobile / PWA

Installable as an app, standalone display, safe-area insets, no tap highlights, pinch zoom and price squeeze. Install button tiny on the side. Live data is never cached by the service worker.
