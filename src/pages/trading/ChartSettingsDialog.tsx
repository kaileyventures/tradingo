import {
  AlarmClock, CalendarDays, CandlestickChart, GripVertical, ListTree, Paintbrush,
  Repeat, Scaling, X, type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isHyperliquidMode } from "../../hyperliquid/ui/mode.ts";
import {
  type ChartPreferences, TEMPLATE_PREF_KEYS, updateChartPreferences,
} from "../../hooks/useChartPreferences.ts";
import { useDragOffset } from "../../hooks/useDragOffset.ts";
import { cn } from "../../lib/utils.ts";
import { chartTemplatesApi } from "../../services/api/chart-templates.ts";
import { CHART_COLORS, type ChartColors } from "./constants.ts";

// TradingView-style Settings: Symbol / Status line / Scales and lines /
// Canvas / Trading / Alerts / Events. Controls apply live and persist via
// updateChartPreferences; Cancel restores the snapshot taken on open.

export interface ChartSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  prefs: ChartPreferences;
  isDark: boolean;
  activePlugins: string[];
  onTogglePlugin?: (id: string) => void;
  onOpenNewsConfig: () => void;
  hasAccount: boolean;
}

type TabId = "symbol" | "status" | "scales" | "canvas" | "trading" | "alerts" | "events" | "challenge";
const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: "symbol", label: "Symbol", icon: CandlestickChart },
  { id: "status", label: "Status line", icon: ListTree },
  { id: "scales", label: "Scales and lines", icon: Scaling },
  { id: "canvas", label: "Canvas", icon: Paintbrush },
  { id: "trading", label: "Trading", icon: Repeat },
  { id: "alerts", label: "Alerts", icon: AlarmClock },
  { id: "events", label: "Events", icon: CalendarDays },
];
const set = updateChartPreferences;
const selCls = "h-9 min-w-[150px] rounded-md border border-border bg-secondary px-2 text-[13px] text-foreground outline-none";

function Section({ children }: { children: ReactNode }) {
  return <div className="mb-2 mt-5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground first:mt-0">{children}</div>;
}
function Check({ label, checked, onChange, hint, indent }: {
  label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; indent?: boolean;
}) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2.5 py-[7px] text-sm text-foreground", indent && "ml-7")}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="h-[18px] w-[18px] shrink-0 cursor-pointer appearance-none rounded-[4px] border border-muted-foreground/60 bg-transparent checked:border-foreground checked:bg-foreground checked:[background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 12 12%22><path d=%22M2 6.5 4.8 9 10 3%22 fill=%22none%22 stroke=%22%23111%22 stroke-width=%222%22/></svg>')] checked:bg-center checked:bg-no-repeat" />
      <span>{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
    </label>
  );
}
function Swatch({ value, fallback, onChange }: { value: string; fallback: string; onChange: (v: string) => void }) {
  return <input type="color" value={value || fallback} onChange={(e) => onChange(e.target.value)}
    className="h-9 w-10 cursor-pointer rounded-md border border-border bg-transparent p-[3px]" />;
}
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-[7px]">
      <span className="text-sm text-foreground">{label}</span>
      <span className="flex items-center gap-2">{children}</span>
    </div>
  );
}
function CandleRow({ label, checked, onCheck, a, b }: {
  label: string; checked: boolean; onCheck: (v: boolean) => void;
  a: { value: string; fallback: string; onChange: (v: string) => void };
  b: { value: string; fallback: string; onChange: (v: string) => void };
}) {
  return (
    <div className="flex items-center gap-2.5 py-[7px]">
      <span className="w-36"><Check label={label} checked={checked} onChange={onCheck} /></span>
      <Swatch {...a} /><Swatch {...b} />
    </div>
  );
}
function Select({ value, onChange, options }: {
  value: string; onChange: (v: string) => void; options: Array<[string, string]>;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={selCls}>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

function SymbolTab({ prefs, theme }: { prefs: ChartPreferences; theme: ChartColors }) {
  return (
    <div>
      <Section>Candles</Section>
      <Check label="Color bars based on previous close" checked={prefs.colorPrevClose}
        onChange={(v) => set({ colorPrevClose: v })} />
      <CandleRow label="Body" checked={prefs.showCandleBody} onCheck={(v) => set({ showCandleBody: v })}
        a={{ value: prefs.candleUpColor, fallback: theme.up, onChange: (v) => set({ candleUpColor: v }) }}
        b={{ value: prefs.candleDownColor, fallback: theme.down, onChange: (v) => set({ candleDownColor: v }) }} />
      <CandleRow label="Borders" checked={prefs.showCandleBorders} onCheck={(v) => set({ showCandleBorders: v })}
        a={{ value: prefs.borderUpColor, fallback: theme.up, onChange: (v) => set({ borderUpColor: v }) }}
        b={{ value: prefs.borderDownColor, fallback: theme.down, onChange: (v) => set({ borderDownColor: v }) }} />
      <CandleRow label="Wick" checked={prefs.showWicks} onCheck={(v) => set({ showWicks: v })}
        a={{ value: prefs.wickUpColor, fallback: theme.up, onChange: (v) => set({ wickUpColor: v }) }}
        b={{ value: prefs.wickDownColor, fallback: theme.down, onChange: (v) => set({ wickDownColor: v }) }} />
      <Section>Data modification</Section>
      <Row label="Precision">
        <Select value={prefs.precision} onChange={(v) => set({ precision: v })}
          options={[["default", "Default"], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => [String(n), String(n)] as [string, string])]} />
      </Row>
      <Row label="Timezone">
        <Select value={prefs.timezone} onChange={(v) => set({ timezone: v })} options={[
          ["local", "Local timezone"], ["Asia/Kolkata", "(UTC+5:30) Kolkata"],
          ["America/New_York", "(UTC-5) New York"], ["Europe/London", "(UTC+0) London"],
          ["UTC", "(UTC) UTC"], ["Asia/Dubai", "(UTC+4) Dubai"], ["Asia/Singapore", "(UTC+8) Singapore"],
        ]} />
      </Row>
    </div>
  );
}

function StatusTab({ prefs }: { prefs: ChartPreferences }) {
  return (
    <div>
      <Section>Instrument</Section>
      <Check label="Logo" checked={prefs.statusLogo} onChange={(v) => set({ statusLogo: v })} />
      <div className="flex items-center gap-4">
        <span className="w-40"><Check label="Title" checked={prefs.statusTitle} onChange={(v) => set({ statusTitle: v })} /></span>
        <Select value={prefs.titleMode} onChange={(v) => set({ titleMode: v })}
          options={[["name", "Name"], ["ticker", "Ticker"], ["both", "Name and ticker"]]} />
      </div>
      <Check label="Open market status" checked={prefs.statusMarket} onChange={(v) => set({ statusMarket: v })} />
      <Check label="Chart values" checked={prefs.showOhlcLegend} onChange={(v) => set({ showOhlcLegend: v })} />
      <Check label="Bar change values" checked={prefs.statusBarChange} onChange={(v) => set({ statusBarChange: v })} />
      <Check label="Volume" checked={prefs.statusVolume} onChange={(v) => set({ statusVolume: v })} />
      <Check label="Last day change values" checked={prefs.statusLastDay} onChange={(v) => set({ statusLastDay: v })} />
      <Check label="Buy/sell buttons" hint="Displays buy and sell buttons directly on the chart"
        checked={prefs.statusBuySell} onChange={(v) => set({ statusBuySell: v })} />
      <Section>Indicators</Section>
      <Check label="Titles" checked={prefs.indTitles} onChange={(v) => set({ indTitles: v })} />
      <Check label="Inputs" indent checked={prefs.indInputs} onChange={(v) => set({ indInputs: v })} />
      <Check label="Values" checked={prefs.indValues} onChange={(v) => set({ indValues: v })} />
      <div className="flex items-center gap-4">
        <span className="w-40"><Check label="Background" checked={prefs.indBackground} onChange={(v) => set({ indBackground: v })} /></span>
        <input type="range" min={0} max={100} value={prefs.indBgOpacity}
          onChange={(e) => set({ indBgOpacity: Number(e.target.value) })} className="w-44 accent-[#2962ff]" />
      </div>
    </div>
  );
}

function ScalesTab({ prefs, theme }: { prefs: ChartPreferences; theme: ChartColors }) {
  return (
    <div>
      <Section>Price lines</Section>
      <Check label="Bid line" checked={prefs.showBidLine} onChange={(v) => set({ showBidLine: v })} />
      <Check label="Ask line" checked={prefs.showAskLine} onChange={(v) => set({ showAskLine: v })} />
      <Check label="Candle countdown" checked={prefs.showCountdown} onChange={(v) => set({ showCountdown: v })} />
      <Section>Scales</Section>
      <Row label="Text">
        <Swatch value={prefs.colorScaleText} fallback={theme.text} onChange={(v) => set({ colorScaleText: v })} />
        <Select value={String(prefs.scaleFontSize)} onChange={(v) => set({ scaleFontSize: Number(v) })}
          options={[9, 10, 11, 12, 13, 14].map((n) => [String(n), String(n)] as [string, string])} />
      </Row>
      <Row label="Lines">
        <Swatch value={prefs.colorScaleLines} fallback={theme.grid} onChange={(v) => set({ colorScaleLines: v })} />
      </Row>
      <Row label="Crosshair">
        <Swatch value={prefs.colorCrosshair} fallback={theme.crosshair} onChange={(v) => set({ colorCrosshair: v })} />
      </Row>
    </div>
  );
}

function CanvasTab({ prefs, theme }: { prefs: ChartPreferences; theme: ChartColors }) {
  const btnOpts: Array<[string, string]> = [["hover", "Visible on mouse over"], ["always", "Always visible"], ["never", "Never visible"]];
  return (
    <div>
      <Section>Chart basic styles</Section>
      <Row label="Background">
        <Select value={prefs.bgStyle} onChange={(v) => set({ bgStyle: v })}
          options={[["solid", "Solid"], ["gradient", "Gradient"]]} />
        <Swatch value={prefs.colorBackground} fallback={theme.background} onChange={(v) => set({ colorBackground: v })} />
      </Row>
      <div className="flex items-center gap-4">
        <span className="w-52"><Check label="Vertical grid lines" checked={prefs.gridVert} onChange={(v) => set({ gridVert: v, showGrid: v || prefs.gridHorz })} /></span>
        <Swatch value={prefs.colorGrid} fallback={theme.grid} onChange={(v) => set({ colorGrid: v })} />
      </div>
      <div className="flex items-center gap-4">
        <span className="w-52"><Check label="Horizontal grid lines" checked={prefs.gridHorz} onChange={(v) => set({ gridHorz: v, showGrid: v || prefs.gridVert })} /></span>
        <Swatch value={prefs.colorGrid} fallback={theme.grid} onChange={(v) => set({ colorGrid: v })} />
      </div>
      <Row label="Cursor lines">
        <Swatch value={prefs.colorCrosshair} fallback={theme.crosshair} onChange={(v) => set({ colorCrosshair: v })} />
      </Row>
      <Row label="Watermark">
        <Select value={prefs.watermarkMode} onChange={(v) => set({ watermarkMode: v, showWatermark: v !== "none" })}
          options={[["symbol", "Symbol"], ["replay", "Replay mode"], ["none", "None"]]} />
      </Row>
      <Section>Buttons</Section>
      <Row label="Navigation"><Select value={prefs.navButtons} onChange={(v) => set({ navButtons: v })} options={btnOpts} /></Row>
      <Row label="Pane"><Select value={prefs.paneButtons} onChange={(v) => set({ paneButtons: v })} options={btnOpts} /></Row>
      <Section>Margins</Section>
      <Row label="Top">
        <input type="number" min={0} max={40} value={prefs.marginTop}
          onChange={(e) => set({ marginTop: Number(e.target.value) })}
          className="h-9 w-24 rounded-md border border-border bg-secondary px-2 text-sm text-foreground outline-none" /> %
      </Row>
      <Row label="Bottom">
        <input type="number" min={0} max={40} value={prefs.marginBottom}
          onChange={(e) => set({ marginBottom: Number(e.target.value) })}
          className="h-9 w-24 rounded-md border border-border bg-secondary px-2 text-sm text-foreground outline-none" /> %
      </Row>
    </div>
  );
}

function TradingTab({ prefs, theme }: { prefs: ChartPreferences; theme: ChartColors }) {
  const pair = (label: string, a: [string, string, (v: string) => void], b: [string, string, (v: string) => void]) => (
    <Row label={label}>
      <Swatch value={a[0]} fallback={a[1]} onChange={a[2]} />
      <Swatch value={b[0]} fallback={b[1]} onChange={b[2]} />
    </Row>
  );
  return (
    <div>
      <Section>Positions &amp; orders</Section>
      <Check label="Show positions and orders on chart" checked={prefs.overlayPositionsOnChart}
        onChange={(v) => set({ overlayPositionsOnChart: v })} />
      <Section>Price &amp; order lines</Section>
      <Row label="Bid line"><Swatch value={prefs.colorBidLine} fallback={theme.bidLine} onChange={(v) => set({ colorBidLine: v })} /></Row>
      <Row label="Ask line"><Swatch value={prefs.colorAskLine} fallback={theme.askLine} onChange={(v) => set({ colorAskLine: v })} /></Row>
      {pair("Open positions",
        [prefs.colorPositionLong, theme.positionLong, (v) => set({ colorPositionLong: v })],
        [prefs.colorPositionShort, theme.positionShort, (v) => set({ colorPositionShort: v })])}
      <Row label="Pending orders"><Swatch value={prefs.colorOrderLine} fallback={theme.orderLine} onChange={(v) => set({ colorOrderLine: v })} /></Row>
      <Row label="Take profit"><Swatch value={prefs.colorTpLine} fallback={theme.tpLine} onChange={(v) => set({ colorTpLine: v })} /></Row>
      <Row label="Stop loss"><Swatch value={prefs.colorSlLine} fallback={theme.slLine} onChange={(v) => set({ colorSlLine: v })} /></Row>
    </div>
  );
}

export function ChartSettingsDialog(props: ChartSettingsDialogProps) {
  const { open, onClose, prefs, isDark } = props;
  const [tab, setTab] = useState<TabId>("symbol");
  const [templates, setTemplates] = useState<Array<{ id: string; name: string; content: { prefs: Record<string, string | boolean> } }>>([]);
  const snapshot = useRef<ChartPreferences | null>(null);
  const drag = useDragOffset();
  useEffect(() => {
    if (open && !snapshot.current) snapshot.current = prefs;
    if (!open) snapshot.current = null;
    if (open) chartTemplatesApi.list().then((t) => setTemplates(t as never)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open) return null;
  const theme = isDark ? CHART_COLORS.dark : CHART_COLORS.light;
  const close = () => { drag.reset(); onClose(); };
  const cancel = () => { if (snapshot.current) set(snapshot.current); close(); };
  const tabs = props.hasAccount && !isHyperliquidMode()
    ? [...TABS, { id: "challenge" as TabId, label: "Challenge", icon: AlarmClock }] : TABS;

  const body: Record<TabId, ReactNode> = {
    symbol: <SymbolTab prefs={prefs} theme={theme} />,
    status: <StatusTab prefs={prefs} />,
    scales: <ScalesTab prefs={prefs} theme={theme} />,
    canvas: <CanvasTab prefs={prefs} theme={theme} />,
    trading: <TradingTab prefs={prefs} theme={theme} />,
    alerts: (
      <div>
        <Section>Alerts</Section>
        <Check label="Candle countdown" checked={prefs.showCountdown} onChange={(v) => set({ showCountdown: v })} />
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Price alerts are set from a drawing: select a line, open its menu and turn Alert on.
          You get a toast and beep when price crosses it.
        </p>
      </div>
    ),
    events: (
      <div>
        <Section>Sessions</Section>
        <Check label="Session breaks" checked={props.activePlugins.includes("session-breaks")}
          onChange={() => props.onTogglePlugin?.("session-breaks")} />
        <Check label="Session highlighting" checked={props.activePlugins.includes("session")}
          onChange={() => props.onTogglePlugin?.("session")} />
        <Section>News</Section>
        <button onClick={() => { close(); props.onOpenNewsConfig(); }}
          className="rounded-md border border-border px-3 py-2 text-sm text-foreground hover:bg-secondary">
          Configure news overlay…
        </button>
      </div>
    ),
    challenge: (
      <div>
        <Section>Challenge levels on chart</Section>
        <Check label="Show challenge levels" checked={prefs.challengeOverlay} onChange={(v) => set({ challengeOverlay: v })} />
        <Check label="Daily loss limit" checked={prefs.challengeDailyLossLine} onChange={(v) => set({ challengeDailyLossLine: v })} />
        <Check label="Max drawdown" checked={prefs.challengeMaxDrawdownLine} onChange={(v) => set({ challengeMaxDrawdownLine: v })} />
        <Check label="Profit target" checked={prefs.challengeProfitTargetLine} onChange={(v) => set({ challengeProfitTargetLine: v })} />
      </div>
    ),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={cancel}>
      <div style={drag.style} onClick={(e) => e.stopPropagation()}
        className="flex h-[620px] max-h-[94vh] w-[760px] max-w-[96vw] flex-col overflow-hidden rounded-xl border border-border bg-[#1c1c1e] shadow-2xl">
        <div onPointerDown={drag.onPointerDown}
          className="flex cursor-grab select-none items-center justify-between px-5 py-4 active:cursor-grabbing">
          <div className="flex items-center gap-2">
            <GripVertical className="h-4 w-4 text-muted-foreground/50" />
            <h2 className="text-lg font-semibold text-foreground">Settings</h2>
          </div>
          <button onClick={cancel} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="w-52 shrink-0 space-y-0.5 px-3">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn("flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                  tab === t.id ? "bg-secondary font-medium text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}>
                <t.icon className="h-4 w-4 shrink-0" />{t.label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{body[tab]}</div>
        </div>
        <div className="flex items-center justify-between px-5 py-4">
          <select value="" className={selCls} onChange={(e) => {
            const v = e.target.value;
            if (v === "__save") {
              const name = window.prompt("Template name");
              if (name) {
                const snap: Record<string, string | boolean> = {};
                for (const k of TEMPLATE_PREF_KEYS) snap[k] = prefs[k];
                chartTemplatesApi.save(name, { version: 1, prefs: snap, indicators: [], plugins: [] }).catch(() => undefined);
              }
            } else {
              const t = templates.find((x) => x.id === v);
              if (t) set(t.content.prefs as Partial<ChartPreferences>);
            }
          }}>
            <option value="">Template</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            <option value="__save">Save as template…</option>
          </select>
          <div className="flex gap-2">
            <button onClick={cancel} className="rounded-lg border border-border px-5 py-2 text-sm text-foreground hover:bg-secondary">Cancel</button>
            <button onClick={close} className="rounded-lg bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-90">Ok</button>
          </div>
        </div>
      </div>
    </div>
  );
}
