// Cloudflare Pages Function: crypto public data proxy.
// Binance vision sends no CORS header and 403s some Cloudflare IPs, so try
// Binance, then OKX, then Coinbase server-side and normalise to Binance shape.
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function get(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<any>;
}

export const onRequestGet = async ({ request }: { request: Request }) => {
  const u = new URL(request.url);
  const path = u.searchParams.get("path") || "klines";
  const symbol = u.searchParams.get("symbol") || "BTCUSDT";
  const base = symbol.replace(/USDT$/, "");
  const interval = u.searchParams.get("interval") || "1h";
  const limit = u.searchParams.get("limit") || "1000";
  try {
    if (path === "ticker/bookTicker") {
      try {
        return json(await get(`https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=${symbol}`));
      } catch { /* OKX below */ }
      try {
        const t = (await get(`https://www.okx.com/api/v5/market/ticker?instId=${base}-USDT`)).data?.[0];
        if (t) return json({ symbol, bidPrice: t.bidPx, askPrice: t.askPx });
      } catch { /* Coinbase below */ }
      const c = await get(`https://api.exchange.coinbase.com/products/${base}-USD/ticker`);
      return json({ symbol, bidPrice: c.bid, askPrice: c.ask });
    }
    if (path === "klines") {
      try {
        return json(await get(
          `https://data-api.binance.vision/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`));
      } catch { /* OKX below */ }
      const bar = interval.replace("h", "H").replace("d", "D").replace("w", "W");
      let rows: string[][] = [];
      try { rows = (await get(
        `https://www.okx.com/api/v5/market/candles?instId=${base}-USDT&bar=${bar}&limit=${Math.min(300, +limit)}`)).data ?? []; } catch { /* Coinbase below */ }
      if (rows.length) return json(rows.reverse().map((k: string[]) => [+k[0], k[1], k[2], k[3], k[4], k[5]]));
      const gran: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
      if (!gran[interval]) throw new Error("unsupported interval " + interval); // never serve wrong timeframe bars
      const cb = await get(`https://api.exchange.coinbase.com/products/${base}-USD/candles?granularity=${gran[interval]}`);
      // Coinbase: [time,low,high,open,close,vol] newest first.
      return json(cb.reverse().map((k: number[]) => [k[0] * 1000, String(k[3]), String(k[2]), String(k[1]), String(k[4]), String(k[5])]));
    }
    return json({ error: "unknown path" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 502);
  }
};
