# Changelog

## 2026-12-28

### Added
- Tradingo live at https://tradingo.pages.dev, Cloudflare Pages auto-deploy from `main`.
- Chart UI library embed at the owner's pick, risk noted and accepted by him. No third-party branding shows in the UI.
- Default chart `BINANCE:BTCUSDT`, clean chart, no indicator loaded by default.
- 16 crypto exchanges real-time, WebSocket where supported, 1 second polling for the rest: Binance, Bybit, OKX, KuCoin, Coinbase, Kraken, Bitstamp, Gate.io, MEXC, Bitget, HTX, BingX, Crypto.com, Bitfinex, Gemini, Upbit.
- Forex, metals and oil through the OANDA proxy in `functions/api/candles.ts`. Token pending in Cloudflare, honest no-data until then.
- All 19 timeframes plus seconds (`1S` to `45S`) and custom (`7s`, `7m`, `25m`, `5h`, `3d`), folded accurately from base candles, no fake bars.
- Dark and light themes with bot candle colours. Dark cyan/pink, light teal/red.
- Tradingo logo, white on dark, black on light. New app icon, white mark on dark navy tile.
- Installable PWA, app feel on mobile, tiny install button on the side.
- README with module map, data-flow diagram, GSD core and graphify log.

### Fixed
- No delayed source anywhere. Stocks removed, the only source was delayed.
- No silent fallback. A failed or geo-blocked exchange shows honest no-data, never another exchange under its name.
- Third-party logo hidden in the chart, Tradingo mark in its place.

### Improved
- Dead modules deleted at the owner's approval: `chart`, `feed`, `drawing`, `favourites`, `indicators`, `settings`, `watchlist`, `data`. Only the live `tv` module remains, one module one job.
- Docs updated across README, ROADMAP and `.planning`, graphify log re-checked 2026-12-28.

### In progress
- tradingo.eu.org domain applied, approval pending.
- README screenshot waiting on a real phone screenshot.
