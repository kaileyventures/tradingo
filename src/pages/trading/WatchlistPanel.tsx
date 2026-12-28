import { lazy, Suspense, useState, useCallback, useMemo } from "react";
import { Plus, Search, Star } from "lucide-react";
import { formatNumber, cn } from "../../lib/utils.ts";
import { getPipDigits } from "./utils.ts";
import { safeStorage } from "../../lib/safe-storage.ts";
import { isHyperliquidMode } from "../../hyperliquid/ui/mode.ts";

// The Hyperliquid watchlist (categories, search, windowing, risk badges) is
// loaded on demand so it never reaches the default demo bundle.
const HlWatchlist = lazy(() =>
  import("../../hyperliquid/ui/HlWatchlist.tsx").then((m) => ({ default: m.HlWatchlist })),
);

export interface WatchlistPanelProps {
  symbols: Array<{
    id?: string;
    name: string;
    displayName?: string | null;
    assetClass?: string;
    category?: string;
    isActive?: boolean;
    tickSize?: number;
  }>;
  ticks: Record<string, { bid: number; ask: number; timestamp: number }>;
  selectedSymbol: string;
  onSelect: (s: string) => void;
  oneClick?: boolean;
  accountId?: string | null;
  isFeedConnected?: boolean;
  candles?: Array<{ close: number; high?: number; low?: number }>;
  symbolInfo?: { displayName?: string | null; category?: string; assetClass?: string } | null;
}

/** The instrument list: the Hyperliquid variant when that adapter is installed, else the generic one. */
export function WatchlistPanel(props: WatchlistPanelProps) {
  if (isHyperliquidMode()) {
    return (
      <Suspense fallback={null}>
        <HlWatchlist {...props} />
      </Suspense>
    );
  }
  return <GenericWatchlistPanel {...props} />;
}

function GenericWatchlistPanel({
  symbols,
  ticks,
  selectedSymbol,
  onSelect,
  isFeedConnected = true,
  candles = [],
  symbolInfo,
}: WatchlistPanelProps) {
  const [filter, setFilter] = useState("");

  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const saved = safeStorage.getItem("watchlist_favorites");
      return saved ? new Set(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const toggleFavorite = useCallback((name: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      safeStorage.setItem("watchlist_favorites", JSON.stringify([...next]));
      return next;
    });
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(symbols.map((s) => s.category || "Other"));
    return Array.from(cats).sort();
  }, [symbols]);

  const [selectedCat, setSelectedCat] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return symbols
      .filter((s) => {
        if (filter && !s.name.toLowerCase().includes(filter.toLowerCase())) return false;
        if (selectedCat === "★") return favorites.has(s.name);
        if (selectedCat && selectedCat !== "★" && s.category !== selectedCat) return false;
        return s.isActive !== false;
      })
      .sort((a, b) => {
        const aFav = favorites.has(a.name) ? 0 : 1;
        const bFav = favorites.has(b.name) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        return a.name.localeCompare(b.name);
      });
  }, [symbols, filter, selectedCat, favorites]);

  const sel = symbols.find((x) => x.name === selectedSymbol);
  const selTick = ticks[selectedSymbol];
  const last = selTick ? (selTick.bid + selTick.ask) / 2 : candles.at(-1)?.close;
  const first = candles[0]?.close;
  const change = last != null && first ? last - first : null;
  const changePct = change != null && first ? (change / first) * 100 : null;
  const hi = candles.length ? Math.max(...candles.map((c) => c.high ?? c.close)) : null;
  const lo = candles.length ? Math.min(...candles.map((c) => c.low ?? c.close)) : null;
  const cat = sel?.category || symbolInfo?.category || sel?.assetClass;
  const source = cat === "FOREX" || cat === "INDICES" ? "OANDA" : "Binance";
  const initials = (n: string) => n.replace(/USD.*$/, "").slice(0, 2).toUpperCase();

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <h3 className="flex-1 text-sm font-semibold">Watchlist</h3>
        <Search className="h-4 w-4 text-muted-foreground" />
        <Plus className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="px-3 pb-2">
        <input placeholder="Search..." value={filter} onChange={(e) => setFilter(e.target.value)}
          className="w-full rounded bg-secondary px-2 py-1.5 text-xs outline-none" />
      </div>
      <div className="flex gap-1 overflow-x-auto border-b border-border px-2 pb-1.5 text-[10px]">
        {[null, "★", ...categories].map((c) => (
          <button key={c ?? "all"} onClick={() => setSelectedCat(c)}
            className={cn("whitespace-nowrap rounded-full px-2 py-0.5",
              selectedCat === c ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-secondary/70")}>
            {c ?? "All"}
          </button>
        ))}
      </div>
      <div className="flex items-center px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="flex-1">Symbol</span><span>Last</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.map((s) => {
          const t = ticks[s.name];
          const isFav = favorites.has(s.name);
          const selected = s.name === selectedSymbol;
          return (
            <div key={s.id || s.name}
              className={cn("group mx-1.5 mb-0.5 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-secondary",
                selected && "bg-secondary shadow-[inset_0_0_0_1px_#8b7cf6]")}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#252c36] text-[10px] font-bold text-foreground">
                {initials(s.name)}
              </span>
              <button onClick={() => onSelect(s.name)} className="min-w-0 flex-1 text-left">
                <div className="truncate font-semibold">{s.name}</div>
                <div className="truncate text-[10px] text-muted-foreground">{s.displayName || s.category}</div>
              </button>
              <button onClick={() => toggleFavorite(s.name)} title="Favourite"
                className={cn("shrink-0", isFav ? "text-yellow-400" : "text-muted-foreground/25 hover:text-yellow-400/70")}>
                <Star className="h-3.5 w-3.5" fill={isFav ? "currentColor" : "none"} />
              </button>
              <div className="w-[76px] shrink-0 text-right font-mono text-[11px]">
                {t ? <>
                  <div className="text-buy">{formatNumber(t.bid, getPipDigits(s, s.name))}</div>
                  <div className="text-sell">{formatNumber(t.ask, getPipDigits(s, s.name))}</div>
                </> : <span className="text-muted-foreground">--</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="shrink-0 border-t border-border p-3">
        <div className="flex items-start gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#252c36] text-xs font-bold">
            {initials(selectedSymbol)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{sel?.displayName || symbolInfo?.displayName || selectedSymbol}</div>
            <div className="text-[11px] text-muted-foreground">{selectedSymbol} · {source}</div>
          </div>
          <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold",
            isFeedConnected && selTick ? "bg-emerald-500/15 text-emerald-400" : "bg-secondary text-muted-foreground")}>
            {isFeedConnected && selTick ? "Open" : "Closed"}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums">{last != null ? formatNumber(last, getPipDigits(sel, selectedSymbol)) : "--"}</span>
          {change != null && changePct != null && (
            <span className={cn("text-xs font-medium tabular-nums", change >= 0 ? "text-buy" : "text-sell")}>
              {change >= 0 ? "+" : ""}{formatNumber(change, getPipDigits(sel, selectedSymbol))} ({changePct.toFixed(2)}%)
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
          {hi != null && <span className="rounded-full bg-secondary px-2 py-0.5">High {formatNumber(hi, getPipDigits(sel, selectedSymbol))}</span>}
          {lo != null && <span className="rounded-full bg-secondary px-2 py-0.5">Low {formatNumber(lo, getPipDigits(sel, selectedSymbol))}</span>}
          {selTick && <span className="rounded-full bg-secondary px-2 py-0.5">Spread {formatNumber(selTick.ask - selTick.bid, getPipDigits(sel, selectedSymbol))}</span>}
          {changePct != null && <span className={cn("rounded-full px-2 py-0.5", changePct >= 0 ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400")}>
            Session {changePct >= 0 ? "+" : ""}{changePct.toFixed(2)}%</span>}
        </div>
      </div>
    </div>
  );
}
