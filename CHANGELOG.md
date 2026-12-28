# Changelog

## 2026-12-28

### Fixed
- Colour picker now opens in settings: popover had no background colour in theme (transparent/invisible), now solid card background on top layer with click isolation; Canvas settings gets a clear Grid on/off toggle plus vertical/horizontal, checkboxes show tick properly.
- Accurate data: OANDA real bid/ask spread (was mid, spread 0), live host first, 3m/3d aggregated from real bars instead of wrong timeframe, no stale cache on quotes, crypto chart/watchlist same source chain, per-symbol price precision in watchlist.
- Tool rail flyouts no longer clip into a thin blank bar over the chart: flyout max height now comes from the chart area instead of a percent of the small rail button, rail buttons shrink on short screens so every group and bottom action stays visible, rail layer raised above chart overlays.
- Drawing floating bar defaults at bottom above footer instead of top, remembers last dragged position across drawings and refresh, saved position clamped inside chart.
- Flying favourite and drawing menus never go behind footer bar, drag clamps above chart bottom borderline, menus on top layer.
- Official logo transparent background in chart, favicon, README and PWA icons, thin dark edge so white mark stays visible on light and dark.
- Favourite bar clamped above price/time borderline, never hides under collapsed bottom bar, drag and resize both clamp inside chart.
- Cursor and crosshair no longer both stay highlighted, only the active one; Gann box crash fixed, missing useRef import in drawing overlay.
- All flyout menus stay above the chart bottom borderline and never cross into the bottom panel: chart area clips overflow, drawing bar, tool rail, emoji, context and top bar menus clamp or flip upward at that line.
- Drawing bar dropdowns open upward when the bar is near the bottom so they stay on screen, with rounded corners.
- Tool flyouts open downward from the clicked rail icon, shifting up only when there is no space below; selected drawing gets a draggable floating toolbar with template, colour, fill, text, width, line style, settings, clone, lock, delete and more.
- Drawing tool flyouts for lower rail groups now open upward so every tool shows on screen, rail buttons compact so bottom actions fit, favourite pill bar stays inside chart panel. All 88 tools audited for create/render/hit paths.
- Real data only: demo seeded bars no longer mix with live quotes (fake BTC drop line), crypto history retries real exchanges, forex/indices OANDA only, quote polling sequential so ADAUSD price shows.

### Added
- Chart now matches the bot chart A-Z: background #111521, cyan #26c6da up and pink #e91e63 down candles, volume, bid/ask and last-price labels, grid #262e42, scale text #96afa0, RSI/MACD/Stochastic bot colours, session breaks blue, logo watermark bottom-left at 40% opacity. Name stays Tradingo only.
- Colour picker full TradingView style app-wide: swatch palette grid, custom gradient and hue, opacity slider with percent input stored as #RRGGBBAA, hex code main input, recent colours row; drawing and news renderers honour the alpha.
- Hex colour picker app-wide: gradient and hue slider with big hex code input as the main field, no RGB boxes; replaces every native colour input in chart settings, drawing settings, Fib levels and news overlay.
- Chart Settings TradingView style: Symbol, Status line, Scales and lines, Canvas, Trading, Alerts, Events tabs; candle body/borders/wick colours, precision, timezone, status line and indicator legend options, canvas background/grid/watermark/margins, Template/Cancel/Ok with cancel restoring previous settings.
- Drawing settings TradingView style tabs Style/Coordinates/Visibility, Fib level rows with checkbox, editable value and colour per level, add level, extend left/right.
- Indicators add/remove from top menu with Add/Remove labels including Volume, indicator legend on chart with eye hide/show, settings and X remove for each, Volume removable.
- All timeframes seconds to years in grouped dropdown (1s-12M), quick row stays clean; direct exchange bars where available, real base bars aggregated for 5s/15s/30s/45m/3h/3M/6M/12M, OANDA seconds honestly empty. Official logo PWA icons regenerated, top bar clean solid dark.
- Favourite bar smooth pointer drag like an app, item follows cursor and others shift animated, solid bar colour; News moved to right sidebar tab with real calendar events, floating News box over chart removed; AUTO button bottom right auto fits price scale to visible candles.
- Favourite bar items can be dragged to reorder, order saved; bar corners small 8px radius instead of full pill.
- Drawing toolbar docked in page layout instead of floating over chart, hide/show toggle at bottom, collapsed strip to reopen, choice saved.
- Remaining tools: Text and Notes (Table, Comment, Price label, Signpost, Flag mark), Content (Image, Post, Idea), emoji/sticker/icon picker placing on chart, stay-in-drawing-mode pencil in bottom rail with magnet, lock, hide, delete.
- Drawing flyouts by exact sections: Lines/Channels/Pitchforks, Fibonacci/Gann, Chart Patterns/Elliott Waves/Cycles, Forecasting/Volume-Based/Measurers, Brushes/Arrows/Shapes, with Schiff pitchforks, Pitchfan, Gann square fixed, Elliott variants, position forecast, bars pattern, ghost feed, sector, anchored VWAP and volume profiles, arrow marker, shortcuts and star favourites.
- Right sidebar watchlist layout: Symbol/Last columns, symbol icons, selected row outline, symbol detail card with source, Open badge, big price, change and performance chips, far-right icon rail. Sample news removed, no fake news.
- All TradingView drawing tools in left rail flyouts: lines, channels, fib, gann, patterns, shapes, text, brush, measure/forecast, magnet, lock, hide, delete, favourite star. Floating favourite pill bar with grip drag and double-click vertical/horizontal.
- TradingView style UI: full-height left drawing rail with flyouts, right watchlist with icons rail, bottom panel collapse/expand, clean top bar, modern chart settings dialog. Crypto proxy falls back to OKX/Coinbase when Binance blocks.
- Forex and indices from OANDA proxy: EURUSD, GBPUSD, USDJPY, AUDUSD, USDCAD, XAUUSD, XAGUSD, US30, NAS100, SPX500, GER40, UK100.
- Live Binance feed by default with 1000 bars history, favourite drawing tools floating bar.
- OpenCharts terminal as the Tradingo app, TradingView widgets and logo removed.
- Chart pan in crosshair too, time axis drag zoom direction fixed, zoom buttons and keyboard zoom.
- TradingView style top bar, double click chart opens settings to customise colours, grid, watermark, last price line.
- Right sidebar opens as a full panel, AUTO scale and TradingView style bottom bar options.
- All TradingView drawing tools: lines, channels, fib, gann, patterns, cycles, shapes, notes.
- Drawing finishes back to cursor, click a drawing to select and Delete removes it, favourites bar TradingView style icons.
- Chart pan and zoom like TradingView: smooth drag, cursor-anchored wheel zoom, price and time axis drag, right margin, snapped crosshair with time label. Volume and MACD indicators.
- BOS-OB indicator, BOS and CHoCH breaks with OB and BB zones, same as Pepe Lord bot.
- Tradingo live at https://tradingo.pages.dev, Cloudflare Pages auto-deploy from `main`.
- Own canvas chart, bot style, no third-party branding.
- Default chart `BINANCE:BTCUSDT`, clean chart, no indicator loaded by default.
- 16 crypto exchanges real-time, WebSocket where supported, 1 second polling for the rest: Binance, Bybit, OKX, KuCoin, Coinbase, Kraken, Bitstamp, Gate.io, MEXC, Bitget, HTX, BingX, Crypto.com, Bitfinex, Gemini, Upbit.
- Forex, metals and oil through the OANDA proxy in `functions/api/candles.ts`. Token pending in Cloudflare, honest no-data until then.
- All 19 timeframes plus seconds (`1S` to `45S`) and custom (`7s`, `7m`, `25m`, `5h`, `3d`), folded accurately from base candles, no fake bars.
- Dark and light themes with bot candle colours. Dark cyan/pink, light teal/red.
- Tradingo logo, white on dark, black on light. New app icon, white mark on dark navy tile.
- Installable PWA, app feel on mobile, tiny install button on the side.
- README with module map, data-flow diagram, GSD core and graphify log.

### Fixed
- Watchlist prices: Binance CORS proxy, quote polling for crypto and forex/indices, no 0.00000 prime.
- Best free exchanges fallback chain (Binance vision, OKX, Coinbase, Kraken, KuCoin, Bybit), forex/gold via Deriv, modern dark UI polish.
- Blank chart: Binance geo-blocked host replaced with data-api.binance.vision, demo fallback on fetch fail.
- No delayed source anywhere. Stocks removed, the only source was delayed.
- No silent fallback. A failed or geo-blocked exchange shows honest no-data, never another exchange under its name.
- Third-party logo hidden in the chart, Tradingo mark in its place.

### Improved
- Dead modules deleted at the owner's approval: `chart`, `feed`, `drawing`, `favourites`, `indicators`, `settings`, `watchlist`, `data`. Only the live `tv` module remains, one module one job.
- Docs updated across README, ROADMAP and `.planning`, graphify log re-checked 2026-12-28.

### In progress
- tradingo.eu.org domain applied, approval pending.
- README screenshot waiting on a real phone screenshot.

- Official logo in chart, top bar and favicon

- Fresh Tradingo design: own charcoal and violet look across top bar, tools rail, flyouts, favourite bar, drawing bar, settings, colour picker, sidebar and bottom bar. No copied layout or colours.
