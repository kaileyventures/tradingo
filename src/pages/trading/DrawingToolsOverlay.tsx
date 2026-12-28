import {
  Bell,
  ChevronsDown,
  ChevronsUp,
  Copy,
  CopyPlus,
  Eye,
  EyeOff,
  GripVertical,
  LayoutTemplate,
  Lock,
  LockOpen,
  type LucideIcon,
  MoreHorizontal,
  PaintBucket,
  Pencil,
  Settings,
  Settings2,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDragOffset } from "../../hooks/useDragOffset.ts";
import { FIB_COLORS, FIB_EXT_LEVELS, FIB_LEVELS } from "../../lib/chart-plugins/drawing-tools/resolve.ts";
import { chartBottom, cn } from "../../lib/utils.ts";
import {
  DRAWING_COLORS,
  DRAWING_WIDTHS,
  type DrawingLine,
  type DrawingLineStyle,
} from "./constants.ts";
import {
  type DrawingTemplate,
  getTemplates,
  saveTemplate,
  setTypeDefault,
} from "./drawingStyles.ts";

// ── Floating toolbar (TradingView-style) shown while a drawing is selected ──

export interface DrawingToolbarProps {
  drawing: DrawingLine;
  onUpdate: (d: DrawingLine) => void;
  onClone: () => void;
  onRemove: () => void;
  onOpenSettings: () => void;
}

const LINE_STYLES: Array<{ style: DrawingLineStyle; dash: string }> = [
  { style: "solid", dash: "" },
  { style: "dashed", dash: "6 4" },
  { style: "dotted", dash: "2 3" },
];

function Divider() {
  return <div className="h-4 border-l border-border mx-0.5" />;
}

function IconButton({
  title,
  active,
  onClick,
  children,
}: {
  title: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "p-1 rounded hover:bg-secondary",
        active ? "text-primary bg-primary/15" : "text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

function ColorSwatches({ current, onPick }: { current: string; onPick: (color: string) => void }) {
  return (
    <div className="flex items-center gap-1">
      {DRAWING_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          onClick={() => onPick(c)}
          className={cn(
            "h-4 w-4 rounded-full border",
            current === c ? "ring-2 ring-primary border-transparent" : "border-border/60",
          )}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  );
}

function WidthButtons({ current, onPick }: { current: number; onPick: (w: number) => void }) {
  return (
    <div className="flex items-center gap-0.5">
      {DRAWING_WIDTHS.map((w) => (
        <button
          key={w}
          type="button"
          title={`${w}px`}
          onClick={() => onPick(w)}
          className={cn(
            "px-1.5 py-1.5 rounded hover:bg-secondary",
            current === w ? "bg-primary/15 text-primary" : "text-muted-foreground",
          )}
        >
          <span className="block w-4 rounded-full bg-current" style={{ height: w }} />
        </button>
      ))}
    </div>
  );
}

function LineStyleButtons({
  current,
  onPick,
}: {
  current: DrawingLineStyle;
  onPick: (s: DrawingLineStyle) => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {LINE_STYLES.map(({ style, dash }) => (
        <button
          key={style}
          type="button"
          title={style}
          onClick={() => onPick(style)}
          className={cn(
            "px-1 py-1.5 rounded hover:bg-secondary",
            current === style ? "bg-primary/15 text-primary" : "text-muted-foreground",
          )}
        >
          <svg width="20" height="4" viewBox="0 0 20 4" aria-hidden="true">
            <line
              x1="1"
              y1="2"
              x2="19"
              y2="2"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray={dash || undefined}
            />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function DrawingFloatingToolbar({
  drawing,
  onUpdate,
  onClone,
  onRemove,
  onOpenSettings,
}: DrawingToolbarProps) {
  const patch = (p: Partial<DrawingLine>) => onUpdate({ ...drawing, ...p });
  const drag = useDragOffset("tradingo:drawing-bar-pos");
  const [tab, setTab] = useState<"style" | "coords" | "vis">("style");
  const [panel, setPanel] = useState<string | null>(null);
  const [popUp, setPopUp] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = barRef.current?.getBoundingClientRect();
    const area = document.querySelector("[data-chart-area]")?.getBoundingClientRect();
    if (!r || !area) return;
    let { x, y } = drag.offset;
    if (r.bottom > area.bottom - 40) y -= r.bottom - (area.bottom - 40);
    if (r.top < area.top + 4) y += area.top + 4 - r.top;
    if (r.left < area.left + 4) x += area.left + 4 - r.left;
    if (r.right > area.right - 4) x -= r.right - (area.right - 4);
    if (x !== drag.offset.x || y !== drag.offset.y) drag.setOffset({ x, y });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toggle = (name: string) => {
    const r = barRef.current?.getBoundingClientRect();
    if (r) setPopUp(chartBottom() - r.bottom < 240);
    setPanel((o) => (o === name ? null : name));
  };
  const templates = getTemplates();
  const width = drawing.width ?? 2;
  const pop = cn("absolute left-1/2 z-30 -translate-x-1/2 rounded-lg border border-border bg-[#1e222d] p-2 shadow-xl",
    popUp ? "bottom-full mb-1" : "top-full mt-1");
  return (
    <div className="absolute bottom-12 left-1/2 z-40 -translate-x-1/2">
      <div ref={barRef} style={drag.style}
        className="relative flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#1e222d]/95 px-1.5 py-1 shadow-2xl">
        <div onPointerDown={drag.onPointerDown} title="Drag to move"
          className="flex cursor-move items-center px-0.5 text-muted-foreground/70 hover:text-foreground">
          <GripVertical className="h-4 w-4" />
        </div>
        <IconButton title="Template" active={panel === "template"} onClick={() => toggle("template")}>
          <LayoutTemplate className="h-4 w-4" />
        </IconButton>
        <Divider />
        <IconButton title="Line colour" active={panel === "color"} onClick={() => toggle("color")}>
          <span className="flex flex-col items-center"><Pencil className="h-3.5 w-3.5" />
            <span className="mt-0.5 h-[3px] w-4 rounded" style={{ backgroundColor: drawing.color }} /></span>
        </IconButton>
        <IconButton title="Fill colour" active={panel === "fill"} onClick={() => toggle("fill")}>
          <span className="flex flex-col items-center"><PaintBucket className="h-3.5 w-3.5" />
            <span className="mt-0.5 h-[3px] w-4 rounded" style={{ backgroundColor: drawing.fillColor ?? drawing.color }} /></span>
        </IconButton>
        <IconButton title="Text" active={panel === "text"} onClick={() => toggle("text")}>
          <Type className="h-4 w-4" />
        </IconButton>
        <Divider />
        <button type="button" title="Line width" onClick={() => toggle("width")}
          className={cn("flex items-center gap-1.5 rounded px-1.5 py-1 text-xs hover:bg-secondary",
            panel === "width" ? "bg-primary/15 text-primary" : "text-muted-foreground")}>
          <span className="block w-5 rounded-full bg-current" style={{ height: width }} />{width}px
        </button>
        <button type="button" title="Line style" onClick={() => toggle("style")}
          className={cn("rounded px-1.5 py-1.5 hover:bg-secondary",
            panel === "style" ? "bg-primary/15 text-primary" : "text-muted-foreground")}>
          <svg width="22" height="4" viewBox="0 0 22 4" aria-hidden="true">
            <line x1="1" y1="2" x2="21" y2="2" stroke="currentColor" strokeWidth="2"
              strokeDasharray={LINE_STYLES.find((x) => x.style === (drawing.lineStyle ?? "solid"))?.dash || undefined} />
          </svg>
        </button>
        <Divider />
        <IconButton title="Settings" onClick={onOpenSettings}><Settings className="h-4 w-4" /></IconButton>
        <IconButton title="Clone" onClick={onClone}><CopyPlus className="h-4 w-4" /></IconButton>
        <IconButton title={drawing.locked ? "Unlock" : "Lock"} active={drawing.locked}
          onClick={() => patch({ locked: !drawing.locked })}>
          {drawing.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
        </IconButton>
        <IconButton title="Delete (Del)" onClick={onRemove}><Trash2 className="h-4 w-4" /></IconButton>
        <IconButton title="More" active={panel === "more"} onClick={() => toggle("more")}>
          <MoreHorizontal className="h-4 w-4" />
        </IconButton>

        {panel === "template" && (
          <div className={cn(pop, "w-44 space-y-1")}>
            {templates.map((t) => (
              <button key={t.name} type="button" onClick={() => { patch(t.style); setPanel(null); }}
                className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-secondary">{t.name}</button>
            ))}
            <button type="button" className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-secondary"
              onClick={() => { const name = window.prompt("Template name")?.trim();
                if (name) saveTemplate(name, drawing); setPanel(null); }}>Save as template</button>
            <button type="button" className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-secondary"
              onClick={() => { setTypeDefault(drawing.type, drawing); setPanel(null); }}>Set as default</button>
          </div>
        )}
        {panel === "color" && (
          <div className={cn(pop, "flex items-center gap-2")}>
            <ColorSwatches current={drawing.color} onPick={(color) => patch({ color })} />
            <input type="color" value={drawing.color} title="Custom colour"
              onChange={(e) => patch({ color: e.target.value })}
              className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0.5" />
          </div>
        )}
        {panel === "fill" && (
          <div className={cn(pop, "flex items-center gap-2")}>
            <ColorSwatches current={drawing.fillColor ?? drawing.color}
              onPick={(fillColor) => patch({ fillColor })} />
            <input type="range" min={0} max={1} step={0.05} title="Fill opacity"
              value={drawing.fillOpacity ?? 0.14} className="w-20"
              onChange={(e) => patch({ fillOpacity: Number.parseFloat(e.target.value) })} />
          </div>
        )}
        {panel === "text" && (
          <div className={cn(pop, "w-56 space-y-2")}>
            <input type="text" value={drawing.text ?? ""} placeholder="Text"
              onChange={(e) => patch({ text: e.target.value })}
              className="w-full rounded border border-border bg-secondary px-2 py-1 text-xs" />
            <div className="flex items-center gap-1.5">
              <select value={drawing.fontSize ?? 14} title="Font size"
                onChange={(e) => patch({ fontSize: Number.parseInt(e.target.value, 10) })}
                className="h-7 rounded border border-border bg-secondary px-1.5 text-xs">
                {FONT_SIZES.map((sz) => <option key={sz} value={sz}>{sz}</option>)}
              </select>
              <button type="button" title="Bold" onClick={() => patch({ bold: !drawing.bold })}
                className={cn("h-7 w-7 rounded border border-border font-bold hover:bg-secondary", drawing.bold && "bg-primary/20 text-primary")}>B</button>
              <button type="button" title="Italic" onClick={() => patch({ italic: !drawing.italic })}
                className={cn("h-7 w-7 rounded border border-border font-serif italic hover:bg-secondary", drawing.italic && "bg-primary/20 text-primary")}>I</button>
            </div>
          </div>
        )}
        {panel === "width" && (
          <div className={pop}>
            {DRAWING_WIDTHS.map((w) => (
              <button key={w} type="button" onClick={() => { patch({ width: w }); setPanel(null); }}
                className={cn("flex w-28 items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-secondary",
                  width === w && "bg-primary/15 text-primary")}>
                <span className="block w-8 rounded-full bg-current" style={{ height: w }} />{w}px
              </button>
            ))}
          </div>
        )}
        {panel === "style" && (
          <div className={pop}>
            <LineStyleButtons current={drawing.lineStyle ?? "solid"}
              onPick={(lineStyle) => { patch({ lineStyle }); setPanel(null); }} />
          </div>
        )}
        {panel === "more" && (
          <div className={cn(pop, "w-44 space-y-1")}>
            <button type="button" onClick={() => { patch({ hidden: !drawing.hidden }); setPanel(null); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-secondary">
              {drawing.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {drawing.hidden ? "Show" : "Hide"}
            </button>
            {(drawing.type === "horizontal" || drawing.type === "trendline") && (
              <button type="button" onClick={() => { patch({ alertEnabled: !drawing.alertEnabled }); setPanel(null); }}
                className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-secondary">
                <Bell className="h-3.5 w-3.5" />{drawing.alertEnabled ? "Remove alert" : "Add alert"}
              </button>
            )}
            <button type="button" onClick={() => { setPanel(null); onOpenSettings(); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-secondary">
              <Settings2 className="h-3.5 w-3.5" />Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Settings dialog (double-click a drawing or gear button) ──────────────────

export interface DrawingSettingsProps {
  drawing: DrawingLine;
  /** Current chart timeframe — stamped as createdTf when scoping visibility. */
  currentTf: string;
  onUpdate: (d: DrawingLine) => void;
  onRemove: () => void;
  onClose: () => void;
}

function SettingsRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

function ExtendToggles({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  return (
    <SettingsRow label="Extend">
      <div className="flex items-center gap-3 text-xs">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={drawing.extendLeft ?? false}
            onChange={(e) => patch({ extendLeft: e.target.checked })}
          />
          Left
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={drawing.extendRight ?? false}
            onChange={(e) => patch({ extendRight: e.target.checked })}
          />
          Right
        </label>
      </div>
    </SettingsRow>
  );
}

const FILLABLE = new Set(["rectangle", "ellipse", "triangle", "channel"]);

function FillControls({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  return (
    <SettingsRow label="Fill">
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={drawing.fillColor ?? drawing.color}
          onChange={(e) => patch({ fillColor: e.target.value })}
          className="h-6 w-8 cursor-pointer bg-transparent border-0 p-0"
        />
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={drawing.fillOpacity ?? 0.14}
          onChange={(e) => patch({ fillOpacity: Number.parseFloat(e.target.value) })}
          className="w-20"
        />
      </div>
    </SettingsRow>
  );
}

function ArrowheadToggles({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  return (
    <SettingsRow label="Arrows">
      <div className="flex items-center gap-3 text-xs">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={drawing.arrowStart ?? false}
            onChange={(e) => patch({ arrowStart: e.target.checked })}
          />
          Start
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={drawing.arrowEnd ?? false}
            onChange={(e) => patch({ arrowEnd: e.target.checked })}
          />
          End
        </label>
      </div>
    </SettingsRow>
  );
}

// TV-style fib level rows: checkbox + value + colour per level.
function FibLevelsRow({ drawing, patch }: { drawing: DrawingLine; patch: (p: Partial<DrawingLine>) => void }) {
  const defaults = drawing.type === "fibextension" ? FIB_EXT_LEVELS : FIB_LEVELS;
  const levels = drawing.fibLevels ?? [...defaults];
  const hidden = drawing.fibHiddenLevels ?? [];
  const colors = drawing.fibLevelColors ?? [];
  const setLevel = (i: number, v: number) => { const n=[...levels]; n[i]=v; patch({ fibLevels: n }); };
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">Levels</div>
      <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
        {levels.map((lvl, i) => (
          <div key={i} className="flex items-center gap-2">
            <input type="checkbox" checked={!hidden.includes(i)} title="Show level"
              onChange={(e) => patch({ fibHiddenLevels: e.target.checked ? hidden.filter((x) => x !== i) : [...hidden, i] })} />
            <input type="number" step="any" defaultValue={lvl} key={`${i}-${lvl}`}
              onBlur={(e) => { const v=Number.parseFloat(e.target.value); if (Number.isFinite(v)) setLevel(i, v); }}
              className="w-20 rounded border border-border bg-secondary px-1.5 py-1 text-xs" />
            <input type="color" value={colors[i] ?? FIB_COLORS[i] ?? "#2196F3"} title="Level colour"
              onChange={(e) => { const n=[...colors]; n[i]=e.target.value; patch({ fibLevelColors: n }); }}
              className="h-6 w-9 cursor-pointer rounded border border-border bg-transparent p-0.5" />
          </div>
        ))}
      </div>
      <button type="button" className="rounded bg-secondary px-2 py-1 text-xs hover:bg-secondary/70"
        onClick={() => patch({ fibLevels: [...levels, 0] })}>Add level</button>
    </div>
  );
}

function NumRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <SettingsRow label={label}>
      <input
        type="number"
        step="any"
        value={value != null && Number.isFinite(value) ? value : ""}
        onChange={(e) => {
          const v = Number.parseFloat(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        className="bg-secondary text-xs rounded px-1.5 py-1 border border-border w-28 text-right"
      />
    </SettingsRow>
  );
}

// Precise numeric coordinate entry (TradingView "Coordinates" tab).
function CoordinateInputs({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  const isPos = drawing.type === "position";
  return (
    <>
      <NumRow
        label={isPos ? "Entry" : "Price"}
        value={drawing.price}
        onChange={(price) => patch({ price })}
      />
      {drawing.price2 != null && !isPos && (
        <NumRow label="Price 2" value={drawing.price2} onChange={(price2) => patch({ price2 })} />
      )}
      {isPos && (
        <NumRow
          label="Stop"
          value={drawing.stopPrice}
          onChange={(stopPrice) => patch({ stopPrice })}
        />
      )}
      {isPos && (
        <NumRow
          label="Target"
          value={drawing.targetPrice}
          onChange={(targetPrice) => patch({ targetPrice })}
        />
      )}
      {isPos && (
        <NumRow
          label="Risk %"
          value={drawing.riskPct ?? 1}
          onChange={(riskPct) => patch({ riskPct })}
        />
      )}
    </>
  );
}

const FONT_SIZES = [8, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48];

function TextFormatBar({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  const toggle =
    "h-7 w-7 rounded border border-border flex items-center justify-center text-sm hover:bg-secondary";
  const on = "bg-primary/20 text-primary border-primary/40";
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        value={drawing.color}
        onChange={(e) => patch({ color: e.target.value })}
        title="Text color"
        className="h-7 w-9 cursor-pointer rounded bg-transparent border border-border p-0.5"
      />
      <select
        value={drawing.fontSize ?? 14}
        onChange={(e) => patch({ fontSize: Number.parseInt(e.target.value, 10) })}
        className="h-7 rounded border border-border bg-secondary px-1.5 text-xs"
        title="Font size"
      >
        {FONT_SIZES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <button
        type="button"
        title="Bold"
        onClick={() => patch({ bold: !drawing.bold })}
        className={cn(toggle, "font-bold", drawing.bold && on)}
      >
        B
      </button>
      <button
        type="button"
        title="Italic"
        onClick={() => patch({ italic: !drawing.italic })}
        className={cn(toggle, "italic font-serif", drawing.italic && on)}
      >
        I
      </button>
    </div>
  );
}

function TextToggleRow({
  label,
  enabled,
  color,
  fallback,
  onToggle,
  onColor,
}: {
  label: string;
  enabled: boolean;
  color: string;
  fallback: string;
  onToggle: (v: boolean) => void;
  onColor: (c: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <label className="flex flex-1 items-center gap-2 text-xs cursor-pointer">
        <input type="checkbox" checked={enabled} onChange={(e) => onToggle(e.target.checked)} />
        {label}
      </label>
      <input
        type="color"
        value={color || fallback}
        onChange={(e) => onColor(e.target.value)}
        className="h-6 w-8 cursor-pointer rounded bg-transparent border border-border p-0.5"
      />
    </div>
  );
}

// TradingView-style text editor: large multi-line input plus rich styling.
function TextSettings({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  return (
    <div className="space-y-2.5">
      <TextFormatBar drawing={drawing} patch={patch} />
      <textarea
        value={drawing.text ?? ""}
        onChange={(e) => patch({ text: e.target.value })}
        placeholder="Text"
        rows={5}
        style={{
          fontWeight: drawing.bold ? 700 : 400,
          fontStyle: drawing.italic ? "italic" : "normal",
        }}
        className="min-h-[120px] w-full resize-y rounded-md border border-border bg-secondary px-2.5 py-2 text-sm leading-relaxed focus:outline-none focus:ring-1 focus:ring-primary/40"
      />
      <TextToggleRow
        label="Background"
        enabled={Boolean(drawing.textBg)}
        color={drawing.textBgColor ?? ""}
        fallback="#1e222d"
        onToggle={(textBg) => patch({ textBg })}
        onColor={(textBgColor) => patch({ textBgColor, textBg: true })}
      />
      <TextToggleRow
        label="Border"
        enabled={Boolean(drawing.textBorder)}
        color={drawing.textBorderColor ?? ""}
        fallback={drawing.color}
        onToggle={(textBorder) => patch({ textBorder })}
        onColor={(textBorderColor) => patch({ textBorderColor, textBorder: true })}
      />
    </div>
  );
}

// Line/shape style controls (everything except text drawings).
function LineStyleSection({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  return (
    <>
      <SettingsRow label="Color">
        <input
          type="color"
          value={drawing.color}
          onChange={(e) => patch({ color: e.target.value })}
          className="h-6 w-10 cursor-pointer bg-transparent border-0 p-0"
        />
      </SettingsRow>
      <SettingsRow label="Width">
        <WidthButtons current={drawing.width ?? 2} onPick={(width) => patch({ width })} />
      </SettingsRow>
      <SettingsRow label="Style">
        <LineStyleButtons
          current={drawing.lineStyle ?? "solid"}
          onPick={(lineStyle) => patch({ lineStyle })}
        />
      </SettingsRow>
      {(drawing.type === "trendline" || drawing.type === "fibonacci" || drawing.type === "fibextension") && <ExtendToggles drawing={drawing} patch={patch} />}
      {(drawing.type === "trendline" || drawing.type === "arrow") && (
        <ArrowheadToggles drawing={drawing} patch={patch} />
      )}
      {FILLABLE.has(drawing.type) && <FillControls drawing={drawing} patch={patch} />}
      {(drawing.type === "fibonacci" || drawing.type === "fibextension") && (
        <FibLevelsRow drawing={drawing} patch={patch} />
      )}
    </>
  );
}

// Save the drawing's look as the per-type default (new drawings inherit it) or
// as a named template that can be re-applied to any drawing.
function StyleTools({
  drawing,
  patch,
}: {
  drawing: DrawingLine;
  patch: (p: Partial<DrawingLine>) => void;
}) {
  const [templates, setTemplates] = useState<DrawingTemplate[]>(() => getTemplates());
  const btn = "px-2 py-1 rounded text-xs bg-secondary hover:bg-secondary/70";
  return (
    <div className="space-y-2 pt-1 border-t border-border/60">
      <div className="flex items-center gap-2">
        <button type="button" className={btn} onClick={() => setTypeDefault(drawing.type, drawing)}>
          Set as default
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => {
            const name = window.prompt("Template name")?.trim();
            if (name) {
              saveTemplate(name, drawing);
              setTemplates(getTemplates());
            }
          }}
        >
          Save template
        </button>
      </div>
      {templates.length > 0 && (
        <SettingsRow label="Template">
          <select
            value=""
            onChange={(e) => {
              const t = templates.find((x) => x.name === e.target.value);
              if (t) patch(t.style);
            }}
            className="bg-secondary text-xs rounded px-1.5 py-1 border border-border"
          >
            <option value="">Apply…</option>
            {templates.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </SettingsRow>
      )}
    </div>
  );
}

export function DrawingSettingsDialog({
  drawing,
  currentTf,
  onUpdate,
  onRemove,
  onClose,
}: DrawingSettingsProps) {
  const patch = (p: Partial<DrawingLine>) => onUpdate({ ...drawing, ...p });
  const drag = useDragOffset();
  const [tab, setTab] = useState<"style" | "coords" | "vis">("style");
  const isText = drawing.type === "text";
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40">
      <div
        className={cn(
          "rounded-lg bg-card border border-border shadow-2xl p-3 space-y-3",
          isText ? "w-80" : "w-72",
        )}
        style={drag.style}
      >
        <div
          onPointerDown={drag.onPointerDown}
          className="flex cursor-grab select-none items-center justify-between active:cursor-grabbing"
        >
          <span className="flex items-center gap-1.5 text-sm font-semibold capitalize">
            <GripVertical className="h-3.5 w-3.5 text-muted-foreground/60" />
            {drawing.type} settings
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-secondary text-muted-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-border/60 pb-1">
          {([["style","Style"],["coords","Coordinates"],["vis","Visibility"]] as const).map(([k,label]) => (
            <button key={k} type="button" onClick={() => setTab(k)}
              className={cn("rounded px-2 py-1 text-xs", tab===k ? "bg-primary/20 text-primary" : "text-muted-foreground hover:bg-secondary")}>{label}</button>
          ))}
        </div>
        {tab === "style" && (isText ? <TextSettings drawing={drawing} patch={patch} /> : <LineStyleSection drawing={drawing} patch={patch} />)}
        {tab === "coords" && <CoordinateInputs drawing={drawing} patch={patch} />}
        {tab === "vis" && (
        <SettingsRow label="Visibility">
          <select
            value={drawing.visibility === "tf" ? "tf" : "all"}
            onChange={(e) =>
              patch(
                e.target.value === "tf"
                  ? { visibility: "tf", createdTf: drawing.createdTf ?? currentTf }
                  : { visibility: "all" },
              )
            }
            className="bg-secondary text-xs rounded px-1.5 py-1 border border-border"
          >
            <option value="all">All timeframes</option>
            <option value="tf">Only {drawing.createdTf ?? currentTf}</option>
          </select>
        </SettingsRow>
        )}

        <StyleTools drawing={drawing} patch={patch} />

        <div className="flex items-center justify-between pt-1 border-t border-border">
          <button
            type="button"
            onClick={() => {
              onRemove();
              onClose();
            }}
            className="flex items-center gap-1.5 px-2 py-1 rounded text-xs text-[#f6465d] hover:bg-[#f6465d]/10"
          >
            <Trash2 className="h-3 w-3" />
            Delete
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded text-xs bg-primary text-primary-foreground hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Right-click context menu ─────────────────────────────────────────────────

export interface DrawingContextMenuProps {
  drawing: DrawingLine;
  x: number;
  y: number;
  onClose: () => void;
  onSettings: () => void;
  onDuplicate: () => void;
  onReorder: (dir: "front" | "back") => void;
  onToggleLock: () => void;
  onToggleAlert: () => void;
  onRemove: () => void;
}

function MenuItem({
  icon: Icon,
  label,
  danger,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 px-3 py-1.5 text-xs hover:bg-secondary text-left",
        danger ? "text-[#f6465d]" : "text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export function DrawingContextMenu({
  drawing,
  x,
  y,
  onClose,
  onSettings,
  onDuplicate,
  onReorder,
  onToggleLock,
  onToggleAlert,
  onRemove,
}: DrawingContextMenuProps) {
  const canAlert = drawing.type === "horizontal" || drawing.type === "trendline";
  const act = (fn: () => void) => () => {
    fn();
    onClose();
  };
  return (
    <>
      <button
        type="button"
        aria-label="Close menu"
        className="fixed inset-0 z-40 cursor-default"
        onClick={onClose}
      />
      <div
        className="fixed z-40 w-44 rounded-md bg-card border border-border shadow-2xl py-1"
        style={{ left: x, top: Math.max(8, Math.min(y, chartBottom() - 260)) }}
      >
        <MenuItem icon={Settings2} label="Settings" onClick={act(onSettings)} />
        <MenuItem icon={Copy} label="Duplicate" onClick={act(onDuplicate)} />
        <MenuItem
          icon={ChevronsUp}
          label="Bring to front"
          onClick={act(() => onReorder("front"))}
        />
        <MenuItem icon={ChevronsDown} label="Send to back" onClick={act(() => onReorder("back"))} />
        <MenuItem
          icon={drawing.locked ? LockOpen : Lock}
          label={drawing.locked ? "Unlock" : "Lock"}
          onClick={act(onToggleLock)}
        />
        {canAlert && (
          <MenuItem
            icon={Bell}
            label={drawing.alertEnabled ? "Remove alert" : "Add alert"}
            onClick={act(onToggleAlert)}
          />
        )}
        <div className="my-1 border-t border-border/60" />
        <MenuItem icon={Trash2} label="Delete" danger onClick={act(onRemove)} />
      </div>
    </>
  );
}
