// Cloudflare Pages Function: Binance public data proxy.
// data-api.binance.vision sends no CORS header, so browsers block it directly.
const PATHS = new Set(["klines", "ticker/bookTicker"]);
const PARAMS = ["symbol", "symbols", "interval", "limit", "startTime", "endTime"];
export const onRequestGet = async ({ request }: { request: Request }) => {
  const u = new URL(request.url);
  const path = u.searchParams.get("path") || "klines";
  if (!PATHS.has(path))
    return new Response(JSON.stringify({ error: "unknown path" }), { status: 400, headers: { "content-type": "application/json" } });
  const q = new URLSearchParams();
  for (const p of PARAMS) { const v = u.searchParams.get(p); if (v) q.set(p, v); }
  const r = await fetch(`https://data-api.binance.vision/api/v3/${path}?${q}`);
  return new Response(await r.text(), {
    status: r.status,
    headers: { "content-type": "application/json", "cache-control": "public, max-age=1" },
  });
};
