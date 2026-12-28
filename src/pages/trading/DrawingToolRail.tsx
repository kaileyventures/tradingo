import { Activity, Flag, Image, Lightbulb, Pencil, Smile, Table, AlignJustify, AlignStartHorizontal, ArrowDown, ArrowDownRight, ArrowRight, ArrowUp, ArrowUpRight, AudioWaveform, Brush, ChartLine, Circle, Clock, Crosshair, Equal, Expand, Eye, EyeOff, Fan, GitFork, Grid3x3, GripVertical, Highlighter, Info, Layers, Layers3, Lock, Magnet, MessageSquare, Minus, Mountain, MousePointer2, MoveHorizontal, MoveRight, MoveUpRight, MoveVertical, Pin, Rainbow, Repeat, Route, Rows3, Ruler, Shell, Slice, Spline, Square, SquareDashed, Star, StickyNote, Tag, Trash2, TrendingUp, Triangle, Type, Unlock, Waves, Waypoints, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { chartBottom, cn } from "../../lib/utils.ts";
import type { DrawingLine, DrawingTool, MagnetMode } from "./constants.ts";

interface ToolMeta { tool: DrawingTool; icon: LucideIcon; label: string; shortcut?: string }
interface ToolSection { label: string; tools: ToolMeta[] }
interface ToolGroup { id: string; icon: LucideIcon; label: string; sections: ToolSection[] }

// Left rail flyouts, sections exactly as the reference screenshots.
const GROUPS: ToolGroup[] = [
  { id: "lines", icon: TrendingUp, label: "Lines", sections: [
    { label: "LINES", tools: [
      { tool: "trendline", icon: TrendingUp, label: "Trendline", shortcut: "Alt + T" },
      { tool: "ray", icon: MoveUpRight, label: "Ray" },
      { tool: "infoline", icon: Info, label: "Info line" },
      { tool: "extended", icon: Spline, label: "Extended line" },
      { tool: "trendangle", icon: Triangle, label: "Trend angle" },
      { tool: "horizontal", icon: Minus, label: "Horizontal line", shortcut: "Alt + H" },
      { tool: "hray", icon: MoveRight, label: "Horizontal ray", shortcut: "Alt + J" },
      { tool: "vertical", icon: MoveVertical, label: "Vertical line", shortcut: "Alt + V" },
      { tool: "crossline", icon: Crosshair, label: "Crossline", shortcut: "Alt + C" }] },
    { label: "CHANNELS", tools: [
      { tool: "channel", icon: Equal, label: "Parallel channel" },
      { tool: "regression", icon: ChartLine, label: "Regression trend" },
      { tool: "flattop", icon: AlignStartHorizontal, label: "Flat top/bottom" },
      { tool: "disjoint", icon: Rows3, label: "Disjoint channel" }] },
    { label: "PITCHFORKS", tools: [
      { tool: "pitchfork", icon: GitFork, label: "Pitchfork" },
      { tool: "schiff", icon: GitFork, label: "Schiff pitchfork" },
      { tool: "modifiedschiff", icon: GitFork, label: "Modified Schiff pitchfork" },
      { tool: "insidepitchfork", icon: GitFork, label: "Inside pitchfork" }] }] },
  { id: "fib", icon: Layers, label: "Fibonacci", sections: [
    { label: "FIBONACCI", tools: [
      { tool: "fibonacci", icon: Layers, label: "Fib retracement", shortcut: "Alt + F" },
      { tool: "fibextension", icon: Layers3, label: "Trend-based fib extension" },
      { tool: "fibchannel", icon: AlignJustify, label: "Fib channel" },
      { tool: "fibtime", icon: Clock, label: "Fib time zone" },
      { tool: "fibfan", icon: Fan, label: "Fib speed resistance fan" },
      { tool: "fibtrendtime", icon: Clock, label: "Trend-based fib time" },
      { tool: "fibcircle", icon: Circle, label: "Fib circles" },
      { tool: "fibspiral", icon: Shell, label: "Fib spiral" },
      { tool: "fibarc", icon: Rainbow, label: "Fib speed resistance arcs" },
      { tool: "fibwedge", icon: Slice, label: "Fib wedge" },
      { tool: "pitchfan", icon: Fan, label: "Pitchfan" }] },
    { label: "GANN", tools: [
      { tool: "gannbox", icon: Grid3x3, label: "Gann box" },
      { tool: "gannsquarefixed", icon: Square, label: "Gann square fixed" },
      { tool: "gannsquare", icon: SquareDashed, label: "Gann square" },
      { tool: "gannfan", icon: Fan, label: "Gann fan" }] }] },
  { id: "patterns", icon: Waypoints, label: "Patterns", sections: [
    { label: "CHART PATTERNS", tools: [
      { tool: "xabcd", icon: Waypoints, label: "XABCD pattern" },
      { tool: "cypher", icon: Waypoints, label: "Cypher pattern" },
      { tool: "headshoulders", icon: Mountain, label: "Head and shoulders" },
      { tool: "abcd", icon: Waypoints, label: "ABCD pattern" },
      { tool: "trianglepattern", icon: Triangle, label: "Triangle pattern" },
      { tool: "threedrives", icon: Waves, label: "Three drives pattern" }] },
    { label: "ELLIOTT WAVES", tools: [
      { tool: "elliott", icon: Activity, label: "Elliott impulse wave (1-2-3-4-5)" },
      { tool: "elliottcorrection", icon: Activity, label: "Elliott correction wave (A-B-C)" },
      { tool: "elliotttriangle", icon: Activity, label: "Elliott triangle wave (A-B-C-D-E)" },
      { tool: "elliottdouble", icon: Activity, label: "Elliott double combo wave (W-X-Y)" },
      { tool: "elliotttriple", icon: Activity, label: "Elliott triple combo wave (W-X-Y-X-Z)" }] },
    { label: "CYCLES", tools: [
      { tool: "cyclic", icon: Repeat, label: "Cyclic lines" },
      { tool: "timecycles", icon: Clock, label: "Time cycles" },
      { tool: "sine", icon: AudioWaveform, label: "Sine line" }] }] },
  { id: "forecast", icon: Ruler, label: "Forecasting", sections: [
    { label: "FORECASTING", tools: [
      { tool: "long-position", icon: ArrowUpRight, label: "Long position" },
      { tool: "short-position", icon: ArrowDownRight, label: "Short position" },
      { tool: "positionforecast", icon: ChartLine, label: "Position forecast" },
      { tool: "barspattern", icon: Rows3, label: "Bars pattern" },
      { tool: "ghostfeed", icon: AudioWaveform, label: "Ghost feed" },
      { tool: "sector", icon: Slice, label: "Sector" }] },
    { label: "VOLUME-BASED", tools: [
      { tool: "anchoredvwap", icon: Waves, label: "Anchored VWAP" },
      { tool: "fixedvp", icon: AlignJustify, label: "Fixed range volume profile" },
      { tool: "anchoredvp", icon: AlignJustify, label: "Anchored volume profile" }] },
    { label: "MEASURERS", tools: [
      { tool: "pricerange", icon: MoveVertical, label: "Price range" },
      { tool: "daterange", icon: MoveHorizontal, label: "Date range" },
      { tool: "datepricerange", icon: Expand, label: "Date and price range" }] }] },
  { id: "shapes", icon: Square, label: "Shapes", sections: [
    { label: "BRUSHES", tools: [
      { tool: "brush", icon: Brush, label: "Brush" },
      { tool: "highlighter", icon: Highlighter, label: "Highlighter" }] },
    { label: "ARROWS", tools: [
      { tool: "arrowmarker", icon: ArrowUpRight, label: "Arrow marker" },
      { tool: "arrow", icon: ArrowRight, label: "Arrow" },
      { tool: "arrowup", icon: ArrowUp, label: "Arrow mark up" },
      { tool: "arrowdown", icon: ArrowDown, label: "Arrow mark down" }] },
    { label: "SHAPES", tools: [
      { tool: "rectangle", icon: Square, label: "Rectangle", shortcut: "Alt + Shift + R" },
      { tool: "rotrect", icon: SquareDashed, label: "Rotated rectangle" },
      { tool: "path", icon: Route, label: "Path" },
      { tool: "circle", icon: Circle, label: "Circle" },
      { tool: "ellipse", icon: Circle, label: "Ellipse" },
      { tool: "polyline", icon: Spline, label: "Polyline" },
      { tool: "triangle", icon: Triangle, label: "Triangle" },
      { tool: "arc", icon: Rainbow, label: "Arc" },
      { tool: "curve", icon: Spline, label: "Curve" },
      { tool: "doublecurve", icon: Waves, label: "Double curve" }] }] },
  { id: "text", icon: Type, label: "Text and notes", sections: [
    { label: "TEXT AND NOTES", tools: [
      { tool: "text", icon: Type, label: "Text" },
      { tool: "note", icon: StickyNote, label: "Note" },
      { tool: "pricenote", icon: Tag, label: "Price note" },
      { tool: "pin", icon: Pin, label: "Pin" },
      { tool: "table", icon: Table, label: "Table" },
      { tool: "callout", icon: MessageSquare, label: "Callout" },
      { tool: "comment", icon: MessageSquare, label: "Comment" },
      { tool: "pricelabel", icon: Tag, label: "Price label" },
      { tool: "signpost", icon: Pin, label: "Signpost" },
      { tool: "flagmark", icon: Flag, label: "Flag mark" }] },
    { label: "CONTENT", tools: [
      { tool: "image", icon: Image, label: "Image" },
      { tool: "post", icon: MessageSquare, label: "Post" },
      { tool: "idea", icon: Lightbulb, label: "Idea" }] }] },
];

const EMOJIS = "😀😃😄😁😆😅🤣😂🙂🙃😉😊😇🥰😍🤩😘😗☺️😚😙🥲😋😛😜🤪😝🤑🤗🤭🤫🤔🤐🤨😐😑😶😏😒🙄😬🤥😌😔😪🤤😴😷🤒🤕🤢🤮🤧🥵🥶🥴😵🤯🤠🥳🥸😎🤓🧐😕😟🙁☹️😮😯😲😳🥺😦😧😨😰😥😢😭😱😖😣😞😓😩😫🥱😤😡😠🤬😈👿💀☠️💩🤡👹👺👻👽👾🤖😺😸😹😻😼😽🙀😿😾🙈🙉🙊💋💌💘💝💖💗💓💞💕💟❣️💔❤️🧡💛💚💙💜🖤🤍🤎💯💢💥💫💦💨🕳️💣💬👁️‍🗨️🗨️🗯️💭💤👋🤚🖐️✋🖖👌🤌🤏✌️🤞🤟🤘🤙👈👉👆🖕👇☝️👍👎✊👊🤛🤜👏🙌👐🤲🤝🙏✍️💅🤳💪🦾🦿🦵🦶👂🦻👃🧠🫀🫁🦷🦴👀👁️👅👄";
const STICKERS = "🚀📈📉💎🔥⭐🌙☀️⚡🎯🏆💰💵🪙🐂🐻🦅🐺🦁🐯🐸🦄🐉🌈🍀🎲♠️♥️♦️♣️✅❌⚠️🔔📌📍🧲🛡️⚔️🏹🎣🧭⏰📅🔮🪄🎩👑💡🔑🔓🔒";
const ICONS = "★☆▲△▼▽◆◇●○■□✚✖✔✘⚑⚐➤➜⬆⬇⬅➡↗↘↙↖⤴⤵⟳⟲∞±×÷≈≠≤≥∑πΩαβλΔθφΨ$€£¥₹₿%#@&!?";


function RailButton({ icon: Icon, title, active, onClick }: {
  icon: LucideIcon; title: string; active?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" title={title} onClick={onClick}
      className={cn("flex h-[clamp(28px,calc((100vh-150px)/17),36px)] w-9 shrink-0 items-center justify-center rounded hover:bg-secondary",
        active ? "bg-secondary text-primary" : "text-muted-foreground hover:text-foreground")}>
      <Icon className="h-[18px] w-[18px]" />
    </button>
  );
}

// Flyout opens downward from the clicked icon; shifts up only if it would
// run past the bottom of the viewport (no space below).
function ClampFlyout({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Max height from the chart area, not % of the 36px rail button wrapper
    // (that clipped the flyout into a thin blank bar).
    el.style.maxHeight = `${Math.max(160, chartBottom() - 16)}px`;
    const r = el.getBoundingClientRect();
    const overflow = r.bottom - (chartBottom() - 8);
    if (overflow > 0) setShift(-Math.min(overflow, Math.max(0, r.top - 8)));
  }, []);
  return (
    <div ref={ref} style={shift ? { transform: `translateY(${shift}px)` } : undefined}
      className={cn("absolute left-full top-0 z-50 ml-1 overflow-y-auto rounded-md border border-border bg-[#171c23] shadow-xl", className)}>
      {children}
    </div>
  );
}

function RailGroup({ group, activeTool, open, onToggle, onSelect, favs, onFav }: {
  group: ToolGroup; activeTool: DrawingTool; open: boolean; onToggle: () => void;
  onSelect: (t: DrawingTool) => void; favs: DrawingTool[]; onFav: (t: DrawingTool) => void;
}) {
  const activeMeta = group.sections.flatMap((x) => x.tools).find((t) => t.tool === activeTool);
  const Icon = activeMeta?.icon ?? group.icon;
  return (
    <div className="relative">
      <RailButton icon={Icon} title={group.label} active={Boolean(activeMeta)} onClick={onToggle} />
      <span className="pointer-events-none absolute bottom-1 right-0.5 h-0 w-0 border-b-4 border-l-4 border-b-muted-foreground/60 border-l-transparent" />
      {open && (
        <ClampFlyout className="min-w-[260px] py-1">
          {group.sections.map((sec) => (
            <div key={sec.label} className="border-b border-border/40 py-1 last:border-0">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{sec.label}</div>
              {sec.tools.map((t) => (
                <button key={t.tool} type="button" onClick={() => onSelect(t.tool)}
                  className={cn("flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-secondary",
                    activeTool === t.tool && "bg-secondary text-primary")}>
                  <t.icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{t.label}</span>
                  {t.shortcut && <span className="text-xs text-muted-foreground">{t.shortcut}</span>}
                  <Star className={favs.includes(t.tool) ? "h-3.5 w-3.5 fill-white text-white" : "h-3.5 w-3.5 text-muted-foreground/40"}
                    onClick={(e) => { e.stopPropagation(); onFav(t.tool); }} />
                </button>
              ))}
            </div>
          ))}
        </ClampFlyout>
      )}
    </div>
  );
}

export function DrawingToolRail({ drawingTool, onDrawingTool, magnetMode = "none", onCycleMagnet, drawings = [], onUpdateDrawing, onClearDrawings, stayInDrawingMode = false, onToggleStayInDrawingMode }: {
  drawingTool: DrawingTool;
  onDrawingTool: (t: DrawingTool) => void;
  magnetMode?: MagnetMode;
  onCycleMagnet?: () => void;
  drawings?: DrawingLine[];
  onUpdateDrawing?: (d: DrawingLine) => void;
  onClearDrawings?: () => void;
  stayInDrawingMode?: boolean;
  onToggleStayInDrawingMode?: () => void;
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [pointerMode, setPointerMode] = useState<"crosshair" | "cursor">("crosshair");
  const [emojiTab, setEmojiTab] = useState<"Emojis"|"Stickers"|"Icons">("Emojis");
  const [hidden, setHidden] = useState(() => localStorage.getItem("tradingo:toolbar-hidden") === "1");
  const setToolbarHidden = (v: boolean) => { setHidden(v); try { localStorage.setItem("tradingo:toolbar-hidden", v ? "1" : "0"); } catch { /* ignore */ } };
  const [favVertical, setFavVertical] = useState(() => localStorage.getItem("tradingo:fav-vertical") === "1");
  const [favs, setFavs] = useState<DrawingTool[]>(() => {
    try { return JSON.parse(localStorage.getItem("tradingo:fav-tools") || "[]"); }
    catch { return []; }
  });
  const saveFavs = (next: DrawingTool[]) => {
    setFavs(next);
    try { localStorage.setItem("tradingo:fav-tools", JSON.stringify(next)); } catch { /* ignore */ }
  };
  const toggleFav = (t: DrawingTool) => {
    saveFavs(favs.includes(t) ? favs.filter((x) => x !== t) : [...favs, t]);
  };
  const [favDragState, setFavDragState] = useState<{ tool: DrawingTool; from: number; to: number; dx: number; dy: number; size: number } | null>(null);
  const suppressFavClick = useRef(false);
  const startFavDrag = (e: ReactPointerEvent, tool: DrawingTool, from: number) => {
    const el = e.currentTarget as HTMLElement;
    const size = (favVertical ? el.offsetHeight : el.offsetWidth) + 2;
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      const delta = favVertical ? dy : dx;
      const to = Math.max(0, Math.min(favs.length - 1, from + Math.round(delta / size)));
      setFavDragState({ tool, from, to, dx, dy, size });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (!moved) return;
      suppressFavClick.current = true;
      setTimeout(() => { suppressFavClick.current = false; }, 0);
      const delta = favVertical ? ev.clientY - sy : ev.clientX - sx;
      const to = Math.max(0, Math.min(favs.length - 1, from + Math.round(delta / size)));
      if (to !== from) {
        const next = favs.filter((x) => x !== tool);
        next.splice(to, 0, tool);
        saveFavs(next);
      }
      setFavDragState(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const ref = useRef<HTMLDivElement>(null);
  // Favourite bar drag, clamped above price/time borderline, never under bottom panel
  const [favOffset, setFavOffset] = useState({ x: 0, y: 0 });
  const favRef = useRef<HTMLDivElement>(null);
  const clampFav = () => {
    const el = favRef.current, area = document.querySelector("[data-chart-area]");
    if (!el || !area) return;
    const r = el.getBoundingClientRect(), a = area.getBoundingClientRect();
    const dx = r.left < a.left + 56 ? a.left + 56 - r.left : r.right > a.right - 8 ? a.right - 8 - r.right : 0;
    const dy = r.top < a.top + 8 ? a.top + 8 - r.top : r.bottom > a.bottom - 36 ? a.bottom - 36 - r.bottom : 0;
    if (dx || dy) setFavOffset((o) => ({ x: o.x + dx, y: o.y + dy }));
  };
  useLayoutEffect(() => { clampFav(); });
  useEffect(() => {
    const area = document.querySelector("[data-chart-area]");
    if (!area) return;
    const ro = new ResizeObserver(() => clampFav());
    ro.observe(area); return () => ro.disconnect();
  }, []);
  const favDrag = {
    style: { transform: `translate(calc(-50% + ${favOffset.x}px), ${favOffset.y}px)` },
    onPointerDown: (e: ReactPointerEvent) => {
      const el = favRef.current, area = document.querySelector("[data-chart-area]");
      if (!el || !area) return;
      const r = el.getBoundingClientRect(), a = area.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY, base = { ...favOffset };
      const minX = base.x - (r.left - (a.left + 56)), maxX = base.x + ((a.right - 8) - r.right);
      const minY = base.y - (r.top - (a.top + 8)), maxY = base.y + ((a.bottom - 36) - r.bottom);
      const move = (ev: PointerEvent) => setFavOffset({
        x: Math.max(minX, Math.min(maxX, base.x + ev.clientX - sx)),
        y: Math.max(minY, Math.min(maxY, base.y + ev.clientY - sy)),
      });
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    },
  };

  useEffect(() => {
    if (!openGroup) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenGroup(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openGroup]);

  const select = (t: DrawingTool) => { onDrawingTool(drawingTool === t ? "none" : t); setOpenGroup(null); };
  const allLocked = drawings.length > 0 && drawings.every((d) => d.locked);
  const allHidden = drawings.length > 0 && drawings.every((d) => d.hidden);
  const patchAll = (patch: Partial<DrawingLine>) => drawings.forEach((d) => onUpdateDrawing?.({ ...d, ...patch }));

  if (hidden) {
    return (
      <button type="button" title="Show drawing tools" onClick={() => setToolbarHidden(false)}
        className="relative z-20 flex h-full w-6 shrink-0 flex-col items-center border-r border-border bg-card pt-2 text-muted-foreground hover:text-primary">
        <Eye className="h-4 w-4" />
      </button>
    );
  }

  const allMetas = GROUPS.flatMap((g) => g.sections.flatMap((x) => x.tools));
  const favMetas = favs.flatMap((tool) => allMetas.filter((t) => t.tool === tool));
  return (
    <>
      {favMetas.length > 0 && (
        <div ref={favRef} style={favDrag.style}
          className={cn("absolute bottom-10 left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-[8px] border border-white/10 bg-[#171c23] p-1 shadow-2xl",
            favVertical && "flex-col")}>
          <div onPointerDown={favDrag.onPointerDown}
            onDoubleClick={() => { const v = !favVertical; setFavVertical(v); try { localStorage.setItem("tradingo:fav-vertical", v ? "1" : "0"); } catch { /* ignore */ } }}
            title="Drag to move, double-click for vertical/horizontal"
            className={cn("flex cursor-move items-center justify-center px-1 text-muted-foreground/70 hover:text-foreground", favVertical && "rotate-90 py-1")}>
            <GripVertical className="h-4 w-4" />
          </div>
          {favMetas.map((t, i) => {
            const d = favDragState;
            const isDrag = d?.tool === t.tool;
            let shift = 0;
            if (d && !isDrag) {
              if (d.from < d.to && i > d.from && i <= d.to) shift = -d.size;
              if (d.from > d.to && i >= d.to && i < d.from) shift = d.size;
            }
            return (
            <div key={t.tool}
              title={`${t.label} - drag to reorder`}
              onPointerDown={(e) => startFavDrag(e, t.tool, i)}
              style={{
                transform: isDrag ? `translate(${d.dx}px, ${d.dy}px) scale(1.08)` : favVertical ? `translateY(${shift}px)` : `translateX(${shift}px)`,
                transition: isDrag ? "none" : "transform 160ms ease",
                zIndex: isDrag ? 10 : undefined,
                position: "relative",
                touchAction: "none",
              }}
              className="cursor-grab active:cursor-grabbing">
              <RailButton icon={t.icon} title={`${t.label} - drag to reorder`}
                active={drawingTool === t.tool} onClick={() => { if (!suppressFavClick.current) select(t.tool); }} />
            </div>
            );
          })}
        </div>
      )}
      <div ref={ref}
        className="relative z-40 flex h-full min-h-0 w-[52px] shrink-0 flex-col items-center gap-0 overflow-visible border-r border-border bg-card py-0.5">
        <RailButton icon={Crosshair} title="Crosshair" active={drawingTool === "none" && pointerMode === "crosshair"}
          onClick={() => { setPointerMode("crosshair"); onDrawingTool("none"); setOpenGroup(null); }} />
        <RailButton icon={MousePointer2} title="Cursor" active={drawingTool === "none" && pointerMode === "cursor"}
          onClick={() => { setPointerMode("cursor"); onDrawingTool("none"); setOpenGroup(null); }} />
        {GROUPS.map((g) => (
          <RailGroup key={g.id} group={g} activeTool={drawingTool} open={openGroup === g.id}
            onToggle={() => setOpenGroup((o) => (o === g.id ? null : g.id))}
            onSelect={select} favs={favs} onFav={toggleFav} />
        ))}
        <div className="relative">
          <RailButton icon={Smile} title="Emojis, stickers, icons" active={drawingTool === "emoji"}
            onClick={() => setOpenGroup((o) => (o === "emoji" ? null : "emoji"))} />
          {openGroup === "emoji" && (
            <ClampFlyout className="w-[320px]">
              <div className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {emojiTab === "Emojis" ? "Smiles & People" : emojiTab}
              </div>
              <div className="grid max-h-[45vh] grid-cols-8 gap-0.5 overflow-y-auto p-2">
                {[...(emojiTab === "Emojis" ? EMOJIS : emojiTab === "Stickers" ? STICKERS : ICONS)].map((ch, i) => (
                  <button key={i} type="button" title={ch}
                    className="flex h-9 items-center justify-center rounded text-xl hover:bg-secondary"
                    onClick={() => { try { localStorage.setItem("tradingo:pending-emoji", ch); } catch { /* ignore */ }
                      onDrawingTool("emoji"); setOpenGroup(null); }}>{ch}</button>
                ))}
              </div>
              <div className="flex border-t border-border/50">
                {(["Emojis","Stickers","Icons"] as const).map((tab) => (
                  <button key={tab} type="button" onClick={() => setEmojiTab(tab)}
                    className={cn("flex-1 py-2 text-sm", emojiTab === tab ? "border-t-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground")}>{tab}</button>
                ))}
              </div>
            </ClampFlyout>
          )}
        </div>
        <div className="my-0.5 w-full border-t border-border/50" />
        <RailButton icon={Magnet} title={`Magnet: ${magnetMode}`} active={magnetMode !== "none"}
          onClick={() => onCycleMagnet?.()} />
        <RailButton icon={Pencil} title={stayInDrawingMode ? "Stay in drawing mode: on" : "Stay in drawing mode: off"}
          active={stayInDrawingMode} onClick={() => onToggleStayInDrawingMode?.()} />
        <RailButton icon={allLocked ? Lock : Unlock} title={allLocked ? "Unlock all drawings" : "Lock all drawings"}
          active={allLocked} onClick={() => patchAll({ locked: !allLocked })} />
        <RailButton icon={allHidden ? EyeOff : Eye} title={allHidden ? "Show all drawings" : "Hide all drawings"}
          active={allHidden} onClick={() => patchAll({ hidden: !allHidden })} />
        <RailButton icon={Trash2} title="Delete all drawings" onClick={() => onClearDrawings?.()} />
        <RailButton icon={Star} title="Favourite tools: star tools in flyouts" active={favMetas.length > 0}
          onClick={() => setOpenGroup("lines")} />
        <RailButton icon={EyeOff} title="Hide toolbar" onClick={() => { setOpenGroup(null); setToolbarHidden(true); }} />
      </div>
    </>
  );
}
