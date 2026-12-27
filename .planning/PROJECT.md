# Tradingo

Clean chart website. Real-time data, no delayed source, no clutter.

- Live: https://tradingo.pages.dev
- Repo: https://github.com/kaileyventures/tradingo
- Domain: tradingo.eu.org applied 2026-12-28, approval pending, Cloudflare zone ready
- Stack: TypeScript + React + Vite, Cloudflare Pages, auto-deploy from `main`
- Chart UI: library embed at the owner's pick, risk noted and accepted by him, no third-party branding in UI
- Default chart: `BINANCE:BTCUSDT`, clean, no indicator by default
- Data: 16 crypto exchanges real-time, forex/metals/oil via OANDA proxy, token pending in Cloudflare
- Timeframes: all 19 plus seconds and custom, live
- Modules: only `src/modules/tv` remains, dead modules deleted 2026-12-28 at owner approval
- Look: dark/light bot candle colours, Tradingo logo white on dark black on light, new app icon, tiny side install button, PWA
- Rule: preview first, approval, then commit
- Rule: modular code, one module one job, no big files
- Rule: accuracy over coverage, honest no-data, never fake bars
- Rule: graphify large repos only, 50+ files or 10k+ lines
