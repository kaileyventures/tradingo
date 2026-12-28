import { useMemo } from "react";
import { useEconomicCalendar } from "../../services/queries.ts";
import { extractCurrencies } from "./utils.ts";

// News lives in the right sidebar now, not as a floating box over the chart.
// Real economic calendar events for the selected symbol currencies only.
export function NewsPanel({ symbol }: { symbol: string }) {
  const currencies = useMemo(() => extractCurrencies(symbol), [symbol]);
  const { data, isLoading } = useEconomicCalendar(currencies);
  const events = [...(data ?? [])].sort((a, b) => a.time.localeCompare(b.time));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border px-3 py-2 text-[13px] font-semibold">News</div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading && <div className="px-3 py-4 text-xs text-muted-foreground">Loading events...</div>}
        {!isLoading && events.length === 0 && (
          <div className="px-3 py-4 text-xs text-muted-foreground">No events for {symbol}.</div>
        )}
        {events.map((e) => (
          <div key={e.id} className="border-b border-border/50 px-3 py-2">
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>{new Date(e.time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
              <span className={e.impact === "high" ? "text-red-400" : e.impact === "medium" ? "text-amber-400" : ""}>
                {e.currency} {e.impact}
              </span>
            </div>
            <div className="mt-0.5 text-[13px]">{e.event}</div>
            {(e.forecast || e.previous || e.actual) && (
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {e.actual ? `Actual ${e.actual} ` : ""}{e.forecast ? `Forecast ${e.forecast} ` : ""}{e.previous ? `Previous ${e.previous}` : ""}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
