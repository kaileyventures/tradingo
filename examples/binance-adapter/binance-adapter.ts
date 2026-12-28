import type {
  CandleRequest,
  ConnectionState,
  MarketDataSource,
  MarketEvent,
  OpenChartsAdapter,
  Quote,
  Unsubscribe,
} from "../../src/adapter/types.ts";
import type { Candle, Symbol } from "../../src/services/schemas.ts";

/**
 * A live market-data adapter for Binance's public API.
 *
 * This exists to show that the OpenCharts adapter contract is implementable
 * against a real backend, in one file, with no changes to the terminal. It
 * needs no API key: klines and book tickers are public endpoints.
 *
 * Market data is live. Trading is whatever you compose with it — see
 * `createBinancePaperAdapter()` below, which pairs this feed with the bundled
 * paper-trading engine so you can trade live prices without risking anything.
 *
 * Caveats worth knowing before you ship this:
 *   - Binance restricts access from some jurisdictions, and rate-limits by IP.
 *   - Ticks are best bid/ask (`@bookTicker`), not trades.
 *   - Symbols are hardcoded below; a production adapter would read
 *     `/api/v3/exchangeInfo` and derive tick sizes from the filters.
 */

const REST_BASE = "https://data-api.binance.vision/api/v3";
const WS_BASE = "wss://data-stream.binance.vision/stream";

/** Display name → Binance pair. USD here means USDT on Binance. */
const SYMBOL_MAP: Record<string, { pair: string; label: string; tickSize: number; cat?: string }> = {
  BTCUSD: { pair: "BTCUSDT", label: "Bitcoin", tickSize: 0.01 },
  ETHUSD: { pair: "ETHUSDT", label: "Ethereum", tickSize: 0.01 },
  SOLUSD: { pair: "SOLUSDT", label: "Solana", tickSize: 0.01 },
  BNBUSD: { pair: "BNBUSDT", label: "BNB", tickSize: 0.01 },
  XRPUSD: { pair: "XRPUSDT", label: "XRP", tickSize: 0.0001 },
  ADAUSD: { pair: "ADAUSDT", label: "Cardano", tickSize: 0.0001 },
  EURUSD: { pair: "oanda:EURUSD", label: "Euro / U.S. Dollar", tickSize: 0.00001, cat: "FOREX" },
  GBPUSD: { pair: "oanda:GBPUSD", label: "Pound / U.S. Dollar", tickSize: 0.00001, cat: "FOREX" },
  USDJPY: { pair: "oanda:USDJPY", label: "U.S. Dollar / Yen", tickSize: 0.001, cat: "FOREX" },
  AUDUSD: { pair: "oanda:AUDUSD", label: "Australian Dollar / U.S. Dollar", tickSize: 0.00001, cat: "FOREX" },
  USDCAD: { pair: "oanda:USDCAD", label: "U.S. Dollar / Canadian Dollar", tickSize: 0.00001, cat: "FOREX" },
  XAUUSD: { pair: "oanda:XAUUSD", label: "Gold", tickSize: 0.01, cat: "FOREX" },
  XAGUSD: { pair: "oanda:XAGUSD", label: "Silver", tickSize: 0.001, cat: "FOREX" },
  US30: { pair: "oanda:US30", label: "Dow Jones 30", tickSize: 0.1, cat: "INDICES" },
  NAS100: { pair: "oanda:NAS100", label: "Nasdaq 100", tickSize: 0.1, cat: "INDICES" },
  SPX500: { pair: "oanda:SPX500", label: "S&P 500", tickSize: 0.1, cat: "INDICES" },
  GER40: { pair: "oanda:GER40", label: "Germany 40", tickSize: 0.1, cat: "INDICES" },
  UK100: { pair: "oanda:UK100", label: "UK 100", tickSize: 0.1, cat: "INDICES" },
};

const PAIR_TO_SYMBOL = new Map(
  Object.entries(SYMBOL_MAP).map(([symbol, { pair }]) => [pair, symbol]),
);

/** OpenCharts timeframes happen to match Binance's interval strings. */
const INTERVALS = new Set(["1m", "5m", "15m", "30m", "1h", "4h", "1d", "1w"]);

// ── Pure helpers (exported for tests) ─────────────────────

export function toBinancePair(symbol: string): string | null {
  return SYMBOL_MAP[symbol]?.pair ?? null;
}

export function fromBinancePair(pair: string): string | null {
  return PAIR_TO_SYMBOL.get(pair.toUpperCase()) ?? null;
}

export type BinanceKline = [
  openTime: number,
  open: string,
  high: string,
  low: string,
  close: string,
  volume: string,
  ...rest: unknown[],
];

/**
 * Binance sends prices as strings and times in milliseconds; OpenCharts wants
 * numbers and seconds.
 */
export function klineToCandle(kline: BinanceKline): Candle {
  return {
    time: Math.floor(kline[0] / 1000),
    open: Number(kline[1]),
    high: Number(kline[2]),
    low: Number(kline[3]),
    close: Number(kline[4]),
    volume: Number(kline[5]),
  };
}

export function buildKlineUrl(request: CandleRequest): string | null {
  const pair = toBinancePair(request.symbol);
  if (!pair || !INTERVALS.has(request.timeframe)) return null;

  const params = new URLSearchParams({ symbol: pair, interval: request.timeframe });
  // Binance caps at 1000 bars per call.
  params.set("limit", String(Math.min(1000, Math.max(1, Math.floor(request.limit ?? 1000)))));
  if (request.fromMs != null) params.set("startTime", String(Math.floor(request.fromMs)));
  // `toMs` is exclusive in the OpenCharts contract but Binance's `endTime` is
  // inclusive, so the boundary bar would come back twice while the chart pages
  // backwards. Step back a millisecond.
  if (request.toMs != null) params.set("endTime", String(Math.floor(request.toMs) - 1));
  return `${REST_BASE}/klines?${params.toString()}`;
}

export function buildStreamUrl(symbols: readonly string[]): string {
  const streams = symbols
    .map((s) => toBinancePair(s))
    .filter((pair): pair is string => pair !== null && !pair.includes(":"))
    .map((pair) => `${pair.toLowerCase()}@bookTicker`)
    .join("/");
  return `${WS_BASE}?streams=${streams}`;
}

function symbolSpec(name: string, tickSize: number, label: string, cat = "CRYPTO"): Symbol {
  return {
    id: name,
    name,
    displayName: label,
    category: cat,
    contractSize: 1,
    tickSize,
    tickValue: tickSize,
    marginPercent: 1,
    maxLeverage: 100,
    commission: 0,
    swapLong: 0,
    swapShort: 0,
    tradingHoursStart: null,
    tradingHoursEnd: null,
    isActive: true,
  } as Symbol;
}

export interface BinanceOptions {
  /** Restrict to a subset of the symbols above. */
  symbols?: string[];
  /** Injected in tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
  /** Injected in tests; defaults to the global WebSocket. */
  webSocketImpl?: typeof WebSocket;
}


const TF_SEC: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "30m": 1800, "1h": 3600, "4h": 14400, "1d": 86400, "1w": 604800 };
async function fetchJson(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
const candle = (t: number, o: unknown, h: unknown, l: unknown, c: unknown, v: unknown): Candle =>
  ({ time: Math.floor(t > 1e12 ? t / 1000 : t), open: +String(o), high: +String(h), low: +String(l), close: +String(c), volume: +String(v ?? 0) });
/** Best free exchanges in order, first with data wins. */
export async function exchangeCandles(req: CandleRequest): Promise<Candle[]> {
  const base = req.symbol.replace(/USD$/, "");
  const pair = SYMBOL_MAP[req.symbol]?.pair;
  if (pair?.startsWith("oanda:")) {
    try {
      const j = await fetchJson(`/api/candles?symbol=${req.symbol}&tf=${req.timeframe}&count=${Math.min(1000, req.limit ?? 1000)}`);
      const rows = (j.candles ?? []).map((k: {t:number;o:number;h:number;l:number;c:number;v:number}) => candle(k.t, k.o, k.h, k.l, k.c, k.v));
      if (rows.length) return rows;
    } catch { /* Deriv/demo fallback */ }
    return derivCandles("frx" + req.symbol, req);
  }
  const tf = req.timeframe, lim = Math.min(1000, req.limit ?? 1000);
  const tries: (() => Promise<Candle[]>)[] = [
    async () => (await fetchJson(`/api/binance?path=klines&symbol=${base}USDT&interval=${tf}&limit=${lim}`)).map((k: BinanceKline) => klineToCandle(k)),
    async () => (await fetchJson(`https://data-api.binance.vision/api/v3/klines?symbol=${base}USDT&interval=${tf}&limit=${lim}`)).map((k: BinanceKline) => klineToCandle(k)),
    async () => (await fetchJson(`https://www.okx.com/api/v5/market/candles?instId=${base}-USDT&bar=${tf.replace("m", "m").replace("h", "H").replace("d", "D").replace("w", "W")}&limit=${Math.min(300, lim)}`)).data.map((k: string[]) => candle(+k[0], k[1], k[2], k[3], k[4], k[5])).reverse(),
    async () => (await fetchJson(`https://api.exchange.coinbase.com/products/${base}-USD/candles?granularity=${TF_SEC[tf] ?? 3600}`)).map((k: number[]) => candle(k[0], k[3], k[2], k[1], k[4], k[5])).reverse(),
    async () => { const j = await fetchJson(`https://api.kraken.com/0/public/OHLC?pair=${base === "BTC" ? "XBT" : base}USD&interval=${(TF_SEC[tf] ?? 3600) / 60}`);
      const rows = Object.values(j.result).find(Array.isArray) as unknown[][]; return rows.map((k) => candle(+String(k[0]), k[1], k[2], k[3], k[4], k[6])); },
    async () => (await fetchJson(`https://api.kucoin.com/api/v1/market/candles?type=${tf.replace("m", "min").replace("h", "hour").replace("d", "day").replace("w", "week")}&symbol=${base}-USDT`)).data.map((k: string[]) => candle(+k[0], k[1], k[3], k[4], k[2], k[5])).reverse(),
    async () => (await fetchJson(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${base}USDT&interval=${tf === "1d" ? "D" : tf === "1w" ? "W" : (TF_SEC[tf] ?? 3600) / 60}&limit=${lim}`)).result.list.map((k: string[]) => candle(+k[0], k[1], k[2], k[3], k[4], k[5])).reverse(),
  ];
  for (const t of tries) { try { const rows = (await t()).filter((c) => Number.isFinite(c.close)); if (rows.length) return rows; } catch { /* next */ } }
  return [];
}
function derivCandles(symbol: string, req: CandleRequest): Promise<Candle[]> {
  return new Promise((resolve) => {
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=1089");
    const done = (rows: Candle[]) => { try { ws.close(); } catch { /* */ } resolve(rows); };
    const timer = setTimeout(() => done([]), 8000);
    ws.onopen = () => ws.send(JSON.stringify({ ticks_history: symbol, style: "candles", granularity: TF_SEC[req.timeframe] ?? 3600, count: Math.min(1000, req.limit ?? 1000), end: "latest" }));
    ws.onmessage = (m) => { clearTimeout(timer); try { const j = JSON.parse(String(m.data));
      done((j.candles ?? []).map((k: { epoch: number; open: number; high: number; low: number; close: number }) => candle(k.epoch, k.open, k.high, k.low, k.close, 0))); } catch { done([]); } };
    ws.onerror = () => { clearTimeout(timer); done([]); };
  });
}

export function createBinanceMarketData(options: BinanceOptions = {}): MarketDataSource {
  const names = options.symbols?.filter((s) => s in SYMBOL_MAP) ?? Object.keys(SYMBOL_MAP);
  const doFetch = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const SocketImpl = options.webSocketImpl ?? globalThis.WebSocket;

  const handlers = new Set<(event: MarketEvent) => void>();
  const stateListeners = new Set<(state: ConnectionState) => void>();
  let socket: WebSocket | null = null;
  let state: ConnectionState = "disconnected";
  let reconnectAttempt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let closedByUs = false;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  // Watchlist prices come only from tick events; the bookTicker socket is
  // unreliable from some networks, so poll quotes and emit ticks too.
  const pollQuotes = async () => {
    await Promise.all(names.map(async (name) => {
      try {
        const pair = toBinancePair(name);
        if (!pair) return;
        let bid = 0, ask = 0;
        if (pair.startsWith("oanda:")) {
          try {
            const j = await fetchJson(`/api/candles?symbol=${name}&tf=1m&count=2`);
            bid = ask = +(j.candles?.[j.candles.length - 1]?.c ?? 0);
          } catch { /* Deriv below */ }
          if (!bid) {
            const rows = await derivCandles("frx" + name, { symbol: name, timeframe: "1m", limit: 2 });
            bid = ask = rows[rows.length - 1]?.close ?? 0;
          }
        } else {
          try {
            const d = await fetchJson(`/api/binance?path=ticker/bookTicker&symbol=${pair}`);
            bid = Number(d.bidPrice); ask = Number(d.askPrice);
          } catch { /* OKX below */ }
          if (!bid) {
            const base = name.replace(/USD$/, "");
            const d = await fetchJson(`https://www.okx.com/api/v5/market/ticker?instId=${base}-USDT`);
            bid = Number(d.data?.[0]?.bidPx); ask = Number(d.data?.[0]?.askPx);
          }
        }
        if (bid > 0 && ask > 0) emit({ type: "tick", symbol: name, bid, ask, timestamp: Date.now() });
      } catch { /* keep last price */ }
    }));
  };

  const setState = (next: ConnectionState) => {
    if (state === next) return;
    state = next;
    for (const listener of [...stateListeners]) {
      try {
        listener(next);
      } catch (err) {
        console.error("[binance] connection listener threw", err);
      }
    }
  };

  const emit = (event: MarketEvent) => {
    for (const handler of [...handlers]) {
      try {
        handler(event);
      } catch (err) {
        console.error("[binance] subscriber threw", err);
      }
    }
  };

  const open = () => {
    if (socket || names.length === 0) return;
    closedByUs = false;
    setState(reconnectAttempt === 0 ? "connecting" : "reconnecting");

    socket = new SocketImpl(buildStreamUrl(names));

    socket.onopen = () => {
      reconnectAttempt = 0;
      setState("connected");
    };

    socket.onmessage = (message: MessageEvent) => {
      try {
        const payload = JSON.parse(String(message.data)) as {
          data?: { s?: string; b?: string; a?: string };
        };
        const data = payload.data;
        if (!data?.s || data.b == null || data.a == null) return;
        const symbol = fromBinancePair(data.s);
        if (!symbol) return;
        emit({
          type: "tick",
          symbol,
          bid: Number(data.b),
          ask: Number(data.a),
          timestamp: Date.now(),
        });
      } catch {
        // A malformed frame is not worth tearing the stream down for.
      }
    };

    socket.onclose = () => {
      socket = null;
      if (closedByUs) {
        setState("disconnected");
        return;
      }
      // Exponential backoff, capped — Binance drops idle sockets every 24h and
      // rate-limits reconnect storms.
      setState("reconnecting");
      const delay = Math.min(30_000, 1_000 * 2 ** reconnectAttempt);
      reconnectAttempt += 1;
      reconnectTimer = setTimeout(open, delay);
    };

    socket.onerror = () => {
      // `onclose` always follows, which is where reconnection is handled.
    };
  };

  return {
    getSymbols: () =>
      Promise.resolve(
        names.map((name) => {
          const spec = SYMBOL_MAP[name]!;
          return symbolSpec(name, spec.tickSize, spec.label, spec.cat);
        }),
      ),

    getCandles: async (request: CandleRequest): Promise<Candle[]> => exchangeCandles(request),

    getQuote: async (symbol: string): Promise<Quote | null> => {
      const pair = toBinancePair(symbol);
      if (!pair) return null;
      const quote = (bid: number, ask: number): Quote | null =>
        bid > 0 && ask > 0 ? { symbol, bid, ask, timestamp: Date.now() } : null;
      if (pair.startsWith("oanda:")) {
        // Forex/indices: last close from OANDA proxy, else Deriv, else demo.
        try {
          const j = await fetchJson(`/api/candles?symbol=${symbol}&tf=1m&count=2`);
          const last = j.candles?.[j.candles.length - 1];
          if (last?.c) return quote(+last.c, +last.c);
        } catch { /* fall through */ }
        const rows = await derivCandles("frx" + symbol, { symbol, timeframe: "1m", limit: 2 });
        const last = rows[rows.length - 1];
        return last ? quote(last.close, last.close) : null;
      }
      const base = symbol.replace(/USD$/, "");
      const tries: (() => Promise<Quote | null>)[] = [
        async () => { const d = await fetchJson(`/api/binance?path=ticker/bookTicker&symbol=${pair}`);
          return quote(Number(d.bidPrice), Number(d.askPrice)); },
        async () => { const d = await fetchJson(`https://www.okx.com/api/v5/market/ticker?instId=${base}-USDT`);
          const t = d.data?.[0]; return t ? quote(Number(t.bidPx), Number(t.askPx)) : null; },
        async () => { const d = await fetchJson(`https://api.exchange.coinbase.com/products/${base}-USD/ticker`);
          return quote(Number(d.bid), Number(d.ask)); },
      ];
      for (const t of tries) { try { const q = await t(); if (q) return q; } catch { /* next */ } }
      return null;
    },

    subscribe: (handler: (event: MarketEvent) => void): Unsubscribe => {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },

    connect: () => {
      open();
      if (!pollTimer) { void pollQuotes(); pollTimer = setInterval(() => void pollQuotes(), 5000); }
    },

    disconnect: () => {
      closedByUs = true;
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = null;
      socket?.close();
      socket = null;
      setState("disconnected");
    },

    getConnectionState: () => state,

    onConnectionChange: (listener) => {
      stateListeners.add(listener);
      listener(state);
      return () => {
        stateListeners.delete(listener);
      };
    },
  };
}

/**
 * Live Binance prices with the bundled paper-trading engine behind them.
 *
 * The engine needs to be told the price to mark positions and trigger resting
 * orders, so each incoming tick is forwarded to it — which is exactly the
 * composition you would write when pairing a real feed with your own
 * execution.
 */
export async function createBinancePaperAdapter(
  options: BinanceOptions = {},
): Promise<OpenChartsAdapter> {
  const [{ createDemoAdapter }, engine] = await Promise.all([
    import("../../src/adapter/demo.ts"),
    import("../../src/services/demo/engine.ts"),
  ]);

  const marketData = createBinanceMarketData(options);
  const paper = createDemoAdapter();

  marketData.subscribe((event) => {
    if (event.type !== "tick") return;
    engine.mark(event.symbol, (event.bid + event.ask) / 2);
  });

  const demo = paper.marketData;
  const withFallback: MarketDataSource = {
    ...marketData,
    getCandles: async (request) => {
      try {
        const rows = await marketData.getCandles(request);
        if (rows.length) return rows;
        throw new Error("empty");
      } catch {
        return demo.getCandles(request);
      }
    },
    getQuote: async (symbol) => {
      try {
        return (await marketData.getQuote(symbol)) ?? demo.getQuote(symbol);
      } catch {
        return demo.getQuote(symbol);
      }
    },
  };

  return {
    name: "binance-paper",
    marketData: withFallback,
    trading: paper.trading,
    storage: paper.storage,
  };
}
