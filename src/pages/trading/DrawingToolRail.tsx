import { Activity, AlignJustify, AlignStartHorizontal, ArrowDown, ArrowDownRight, ArrowRight, ArrowUp, ArrowUpRight, AudioWaveform, Brush, ChartLine, Circle, Clock, Crosshair, Equal, Expand, Eye, EyeOff, Fan, GitFork, Grid3x3, GripVertical, Highlighter, Info, Layers, Layers3, Lock, Magnet, MessageSquare, Minus, Mountain, MousePointer2, MoveHorizontal, MoveRight, MoveUpRight, MoveVertical, PenTool, Pin, Rainbow, Repeat, Route, Rows3, Ruler, Shell, Slice, Spline, Square, SquareDashed, Star, StickyNote, Tag, Trash2, TrendingUp, Triangle, Type, Unlock, Waves, Waypoints, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDragOffset } from "../../hooks/useDragOffset.ts";
import { cn } from "../../lib/utils.ts";
import type { DrawingLine, DrawingTool, MagnetMode } from "./constants.ts";

interface ToolMeta { tool: DrawingTool; icon: LucideIcon; label: string }
interface ToolGroup { id: string; icon: LucideIcon; label: string; tools: ToolMeta[] }

// TradingView-style left rail: every tool grouped behind a flyout.
const GROUPS: ToolGroup[] = [
  { id: "lines", icon: TrendingUp, label: "Lines", tools: [{ tool: "trendline", icon: TrendingUp, label: "Trend Line" }, { tool: "ray", icon: MoveUpRight, label: "Ray" }, { tool: "infoline", icon: Info, label: "Info Line" }, { tool: "extended", icon: Spline, label: "Extended Line" }, { tool: "trendangle", icon: Triangle, label: "Trend Angle" }, { tool: "horizontal", icon: Minus, label: "Horizontal Line" }, { tool: "hray", icon: MoveRight, label: "Horizontal Ray" }, { tool: "vertical", icon: MoveVertical, label: "Vertical Line" }, { tool: "crossline", icon: Crosshair, label: "Crossline" }] },
  { id: "channels", icon: Equal, label: "Channels", tools: [{ tool: "channel", icon: Equal, label: "Parallel Channel" }, { tool: "regression", icon: ChartLine, label: "Regression Trend" }, { tool: "flattop", icon: AlignStartHorizontal, label: "Flat Top/Bottom" }, { tool: "disjoint", icon: Rows3, label: "Disjoint Channel" }, { tool: "pitchfork", icon: GitFork, label: "Pitchfork" }] },
  { id: "fib", icon: Layers, label: "Fibonacci", tools: [{ tool: "fibonacci", icon: Layers, label: "Fib Retracement" }, { tool: "fibextension", icon: Layers3, label: "Fib Extension" }, { tool: "fibchannel", icon: AlignJustify, label: "Fib Channel" }, { tool: "fibtime", icon: Clock, label: "Fib Time Zone" }, { tool: "fibfan", icon: Fan, label: "Fib Speed Fan" }, { tool: "fibarc", icon: Rainbow, label: "Fib Speed Arcs" }, { tool: "fibspiral", icon: Shell, label: "Fib Spiral" }, { tool: "fibcircle", icon: Circle, label: "Fib Circles" }, { tool: "fibwedge", icon: Slice, label: "Fib Wedge" }] },
  { id: "gann", icon: Grid3x3, label: "Gann", tools: [{ tool: "gannbox", icon: Grid3x3, label: "Gann Box" }, { tool: "gannsquare", icon: Square, label: "Gann Square" }, { tool: "gannfan", icon: Fan, label: "Gann Fan" }] },
  { id: "patterns", icon: Waypoints, label: "Patterns", tools: [{ tool: "xabcd", icon: Waypoints, label: "XABCD Pattern" }, { tool: "cypher", icon: Waypoints, label: "Cypher Pattern" }, { tool: "headshoulders", icon: Mountain, label: "Head and Shoulders" }, { tool: "abcd", icon: Waypoints, label: "ABCD Pattern" }, { tool: "trianglepattern", icon: Triangle, label: "Triangle Pattern" }, { tool: "threedrives", icon: Waves, label: "Three Drives" }, { tool: "elliott", icon: Activity, label: "Elliott Wave" }, { tool: "cyclic", icon: Repeat, label: "Cyclic Lines" }, { tool: "timecycles", icon: Clock, label: "Time Cycles" }, { tool: "sine", icon: AudioWaveform, label: "Sine Line" }] },
  { id: "shapes", icon: Square, label: "Shapes", tools: [{ tool: "rectangle", icon: Square, label: "Rectangle" }, { tool: "rotrect", icon: SquareDashed, label: "Rotated Rectangle" }, { tool: "path", icon: Route, label: "Path" }, { tool: "circle", icon: Circle, label: "Circle" }, { tool: "ellipse", icon: Circle, label: "Ellipse" }, { tool: "polyline", icon: Spline, label: "Polyline" }, { tool: "triangle", icon: Triangle, label: "Triangle" }, { tool: "arc", icon: Rainbow, label: "Arc" }, { tool: "curve", icon: Spline, label: "Curve" }, { tool: "doublecurve", icon: Waves, label: "Double Curve" }, { tool: "arrow", icon: ArrowRight, label: "Arrow" }, { tool: "arrowup", icon: ArrowUp, label: "Arrow Up" }, { tool: "arrowdown", icon: ArrowDown, label: "Arrow Down" }] },
  { id: "text", icon: Type, label: "Text", tools: [{ tool: "text", icon: Type, label: "Text" }, { tool: "note", icon: StickyNote, label: "Note" }, { tool: "pricenote", icon: Tag, label: "Price Note" }, { tool: "pin", icon: Pin, label: "Pin" }, { tool: "callout", icon: MessageSquare, label: "Callout" }] },
  { id: "brush", icon: Brush, label: "Brush", tools: [{ tool: "brush", icon: Brush, label: "Brush" }, { tool: "highlighter", icon: Highlighter, label: "Highlighter" }] },
  { id: "measure", icon: Ruler, label: "Measure and Forecast", tools: [{ tool: "measure", icon: Ruler, label: "Measure" }, { tool: "pricerange", icon: MoveVertical, label: "Price Range" }, { tool: "daterange", icon: MoveHorizontal, label: "Date Range" }, { tool: "datepricerange", icon: Expand, label: "Date and Price Range" }, { tool: "long-position", icon: ArrowUpRight, label: "Long Position" }, { tool: "short-position", icon: ArrowDownRight, label: "Short Position" }] },
];

function RailButton({ icon: Icon, title, active, onClick }: {
  icon: LucideIcon; title: string; active?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" title={title} onClick={onClick}
      className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded hover:bg-secondary",
        active ? "bg-secondary text-primary" : "text-muted-foreground hover:text-foreground")}>
      <Icon className="h-[18px] w-[18px]" />
    </button>
  );
}

function RailGroup({ group, activeTool, open, onToggle, onSelect, favs, onFav }: {
  group: ToolGroup; activeTool: DrawingTool; open: boolean; onToggle: () => void;
  onSelect: (t: DrawingTool) => void; favs: DrawingTool[]; onFav: (t: DrawingTool) => void;
}) {
  const activeMeta = group.tools.find((t) => t.tool === activeTool);
  const Icon = activeMeta?.icon ?? group.icon;
  return (
    <div className="relative">
      <RailButton icon={Icon} title={group.label} active={Boolean(activeMeta)} onClick={onToggle} />
      <span className="pointer-events-none absolute bottom-1 right-0.5 h-0 w-0 border-b-4 border-l-4 border-b-muted-foreground/60 border-l-transparent" />
      {open && (
        <div className="absolute left-full top-0 z-30 ml-1 max-h-[80vh] min-w-[210px] overflow-y-auto rounded-md border border-border bg-card py-1 shadow-xl">
          <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</div>
          {group.tools.map((t) => (
            <button key={t.tool} type="button" onClick={() => onSelect(t.tool)}
              className={cn("flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-secondary",
                activeTool === t.tool && "bg-secondary text-primary")}>
              <t.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{t.label}</span>
              <Star className={favs.includes(t.tool) ? "h-3.5 w-3.5 fill-yellow-400 text-yellow-400" : "h-3.5 w-3.5 text-muted-foreground/40"}
                onClick={(e) => { e.stopPropagation(); onFav(t.tool); }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function DrawingToolRail({ drawingTool, onDrawingTool, magnetMode = "none", onCycleMagnet, drawings = [], onUpdateDrawing, onClearDrawings }: {
  drawingTool: DrawingTool;
  onDrawingTool: (t: DrawingTool) => void;
  magnetMode?: MagnetMode;
  onCycleMagnet?: () => void;
  drawings?: DrawingLine[];
  onUpdateDrawing?: (d: DrawingLine) => void;
  onClearDrawings?: () => void;
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [favVertical, setFavVertical] = useState(() => localStorage.getItem("tradingo:fav-vertical") === "1");
  const [favs, setFavs] = useState<DrawingTool[]>(() => {
    try { return JSON.parse(localStorage.getItem("tradingo:fav-tools") || '["trendline","horizontal","fibonacci","rectangle"]'); }
    catch { return ["trendline", "horizontal", "fibonacci", "rectangle"]; }
  });
  const toggleFav = (t: DrawingTool) => {
    const next = favs.includes(t) ? favs.filter((x) => x !== t) : [...favs, t];
    setFavs(next);
    try { localStorage.setItem("tradingo:fav-tools", JSON.stringify(next)); } catch { /* ignore */ }
  };
  const ref = useRef<HTMLDivElement>(null);
  const drag = useDragOffset();
  const favDrag = useDragOffset();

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
      <button type="button" title="Show drawing tools" onClick={() => setHidden(false)} style={drag.style}
        className="absolute left-0 top-0 z-20 flex h-full w-[52px] flex-col items-center border-r border-border bg-card pt-1 text-muted-foreground hover:text-primary">
        <PenTool className="h-4 w-4" />
      </button>
    );
  }

  const favMetas = GROUPS.flatMap((g) => g.tools).filter((t) => favs.includes(t.tool));
  return (
    <>
      {favMetas.length > 0 && (
        <div style={favDrag.style}
          className={cn("absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-white/10 bg-[#1e222d]/95 p-1 shadow-2xl",
            favVertical && "flex-col")}>
          <div onPointerDown={favDrag.onPointerDown}
            onDoubleClick={() => { const v = !favVertical; setFavVertical(v); try { localStorage.setItem("tradingo:fav-vertical", v ? "1" : "0"); } catch { /* ignore */ } }}
            title="Drag to move, double-click for vertical/horizontal"
            className={cn("flex cursor-move items-center justify-center px-1 text-muted-foreground/70 hover:text-foreground", favVertical && "rotate-90 py-1")}>
            <GripVertical className="h-4 w-4" />
          </div>
          {favMetas.map((t) => (
            <RailButton key={t.tool} icon={t.icon} title={t.label}
              active={drawingTool === t.tool} onClick={() => select(t.tool)} />
          ))}
        </div>
      )}
      <div ref={ref} style={drag.style}
        className="absolute left-0 top-0 z-20 flex h-full w-[52px] flex-col items-center gap-0.5 overflow-y-auto no-scrollbar border-r border-border bg-card py-1">
        <div onPointerDown={drag.onPointerDown} title="Drag to move"
          className="flex w-full cursor-move justify-center py-0.5 text-muted-foreground/50 hover:text-muted-foreground">
          <GripVertical className="h-3.5 w-3.5" />
        </div>
        <RailButton icon={Crosshair} title="Crosshair" active={drawingTool === "none"}
          onClick={() => { onDrawingTool("none"); setOpenGroup(null); }} />
        <RailButton icon={MousePointer2} title="Cursor" active={drawingTool === "none"}
          onClick={() => { onDrawingTool("none"); setOpenGroup(null); }} />
        {GROUPS.map((g) => (
          <RailGroup key={g.id} group={g} activeTool={drawingTool} open={openGroup === g.id}
            onToggle={() => setOpenGroup((o) => (o === g.id ? null : g.id))}
            onSelect={select} favs={favs} onFav={toggleFav} />
        ))}
        <div className="my-0.5 w-full border-t border-border/50" />
        <RailButton icon={Magnet} title={`Magnet: ${magnetMode}`} active={magnetMode !== "none"}
          onClick={() => onCycleMagnet?.()} />
        <RailButton icon={allLocked ? Lock : Unlock} title={allLocked ? "Unlock all drawings" : "Lock all drawings"}
          active={allLocked} onClick={() => patchAll({ locked: !allLocked })} />
        <RailButton icon={allHidden ? EyeOff : Eye} title={allHidden ? "Show all drawings" : "Hide all drawings"}
          active={allHidden} onClick={() => patchAll({ hidden: !allHidden })} />
        <RailButton icon={Trash2} title="Delete all drawings" onClick={() => onClearDrawings?.()} />
        <RailButton icon={Star} title="Favourite tools: star tools in flyouts" active={favMetas.length > 0}
          onClick={() => setOpenGroup("lines")} />
        <RailButton icon={EyeOff} title="Hide toolbar" onClick={() => { setOpenGroup(null); setHidden(true); }} />
      </div>
    </>
  );
}
