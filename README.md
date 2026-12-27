# Tradingo

Smooth trading charts with drawing tools, ICT zones and killzones. TradingView-style clean UI, no clutter.

## Run

```sh
npm install
npm run dev
npm run build
```

## Data

- OANDA primary for forex/gold/indices via Cloudflare Pages Function `functions/api/candles.ts`.
  Set secret `OANDA_TOKEN` in Cloudflare Pages settings. Token never ships to the client.
- Binance public for crypto.
- Yahoo fallback, source label always shown in the footer. Offline fallback is labelled SAMPLE.

## Structure (modular, one module one job)

- `src/modules/chart` canvas engine, top/bottom bars
- `src/modules/data` symbols and feed adapters
- `src/modules/drawing` tools, flyout toolbar
- `src/modules/indicators` EMA, RSI, ICT zones, killzones
- `src/modules/settings` chart settings + localStorage store
- `src/modules/watchlist`, `src/modules/favourites`

Drawings, favourites and settings save in localStorage per symbol.

Developed by Yallah Habibi

## Mobile / PWA

Installable as an app (manifest + service worker + icons), standalone display, safe-area insets, no tap highlights, pinch zoom on chart. Live data is never cached by the service worker.
