import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/utils.ts";

// Tradingo colour picker: swatch palette, custom gradient + hue,
// opacity slider with percent, hex code as the main input, recent colours.
// Opacity is stored as #RRGGBBAA (plain #RRGGBB when fully opaque).

type Hsv = { h: number; s: number; v: number };

const PALETTE = [
  "#000000", "#434343", "#666666", "#999999", "#CCCCCC", "#EEEEEE", "#F3F3F3", "#FFFFFF",
  "#980000", "#FF0000", "#FF9900", "#FFFF00", "#00FF00", "#00FFFF", "#4A86E8", "#0000FF", "#9900FF", "#FF00FF",
  "#E6B8AF", "#F4CCCC", "#FCE5CD", "#FFF2CC", "#D9EAD3", "#D0E0E3", "#C9DAF8", "#CFE2F3", "#D9D2E9", "#EAD1DC",
  "#DD7E6B", "#EA9999", "#F9CB9C", "#FFE599", "#B6D7A8", "#A2C4C9", "#A4C2F4", "#9FC5E8", "#B4A7D6", "#D5A6BD",
  "#CC4125", "#E06666", "#F6B26B", "#FFD966", "#93C47D", "#76A5AF", "#6D9EEB", "#6FA8DC", "#8E7CC3", "#C27BA0",
  "#A61C00", "#CC0000", "#E69138", "#F1C232", "#6AA84F", "#45818E", "#3C78D8", "#3D85C6", "#674EA7", "#A64D79",
  "#85200C", "#990000", "#B45F06", "#BF9000", "#38761D", "#134F5C", "#1155CC", "#0B5394", "#351C75", "#741B47",
  "#5B0F00", "#660000", "#783F04", "#7F6000", "#274E13", "#0C343D", "#1C4587", "#073763", "#20124D", "#4C1130",
];

const RECENT_KEY = "tradingo:recent-colors";
const CHECKER = "repeating-conic-gradient(#9aa0a6 0% 25%, #e8eaed 0% 50%) 0 0 / 10px 10px";

function parseHex(raw: string): { rgb: string; alpha: number } | null {
  const t = raw.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(t)) return { rgb: `#${[...t].map((c) => c + c).join("")}`.toUpperCase(), alpha: 1 };
  if (/^[0-9a-f]{6}$/i.test(t)) return { rgb: `#${t}`.toUpperCase(), alpha: 1 };
  if (/^[0-9a-f]{8}$/i.test(t)) return { rgb: `#${t.slice(0, 6)}`.toUpperCase(), alpha: parseInt(t.slice(6), 16) / 255 };
  return null;
}

export function normalizeHex(raw: string): string | null {
  const p = parseHex(raw);
  if (!p) return null;
  return p.alpha >= 1 ? p.rgb : p.rgb + Math.round(p.alpha * 255).toString(16).padStart(2, "0").toUpperCase();
}

function hexToHsv(hex: string): Hsv {
  const rgb = parseHex(hex)?.rgb ?? "#FFFFFF";
  const n = parseInt(rgb.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

function hsvToHex({ h, s, v }: Hsv): string {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

function loadRecent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((c) => typeof c === "string" && parseHex(c)).slice(0, 10) : [];
  } catch { return []; }
}

export default function HexColorPicker({ value, onChange, title, className }: {
  value: string;
  onChange: (hex: string) => void;
  title?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [alpha, setAlpha] = useState(() => parseHex(value)?.alpha ?? 1);
  const [hexText, setHexText] = useState(value.toUpperCase());
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const syncFrom = (v: string) => {
    setHsv(hexToHsv(v));
    setAlpha(parseHex(v)?.alpha ?? 1);
    setHexText(v.toUpperCase());
  };

  useEffect(() => { if (!open) syncFrom(value); }, [value, open]);

  const emit = (nextHsv: Hsv, nextAlpha: number) => {
    const rgb = hsvToHex(nextHsv);
    const full = nextAlpha >= 1 ? rgb : rgb + Math.round(nextAlpha * 255).toString(16).padStart(2, "0").toUpperCase();
    setHexText(full);
    onChange(full);
  };

  const applyHsv = (next: Hsv) => { setHsv(next); emit(next, alpha); };
  const applyAlpha = (a: number) => { setAlpha(a); emit(hsv, a); };

  const pick = (color: string) => {
    const p = parseHex(color); if (!p) return;
    const nextHsv = hexToHsv(p.rgb);
    setHsv(nextHsv); setAlpha(p.alpha);
    emit(nextHsv, p.alpha);
  };

  const saveRecent = () => {
    const current = normalizeHex(valueRef.current);
    if (!current) return;
    setRecent((prev) => {
      const next = [current, ...prev.filter((c) => c !== current)].slice(0, 10);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const close = () => { saveRecent(); setOpen(false); };

  const toggle = () => {
    if (open) { close(); return; }
    if (btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const W = 252, H = 470;
      setPos({
        left: Math.min(Math.max(8, r.left), window.innerWidth - W - 8),
        top: r.bottom + H + 8 <= window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - H - 6),
      });
      syncFrom(value);
      setRecent(loadRecent());
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!popRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) close();
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pickArea = (e: React.PointerEvent) => {
    const el = areaRef.current; if (!el) return;
    const start = hsv;
    const move = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      applyHsv({ ...start, h: hsv.h,
        s: Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)),
        v: 1 - Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)) });
    };
    move(e.nativeEvent);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const commitHex = () => {
    const hex = normalizeHex(hexText);
    if (hex) { syncFrom(hex); onChange(hex); }
    else setHexText(value.toUpperCase());
  };

  const rgb = hsvToHex(hsv);
  const pct = Math.round(alpha * 100);
  const swatch = (color: string, label: string) => (
    <button key={label + color} type="button" title={color} onClick={() => pick(color)}
      className={cn("h-[18px] w-full cursor-pointer rounded-[3px] border border-black/30",
        normalizeHex(value) === normalizeHex(color) && "ring-2 ring-primary ring-offset-1 ring-offset-card")}
      style={{ background: `linear-gradient(${color}, ${color}), ${CHECKER}` }} />
  );

  return (
    <>
      <button ref={btnRef} type="button" title={title ?? value.toUpperCase()}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); toggle(); }}
        className={cn("h-7 w-10 shrink-0 cursor-pointer rounded-md border border-border p-[3px]", className)}>
        <span className="block h-full w-full rounded-[3px]"
          style={{ background: `linear-gradient(${value}, ${value}), ${CHECKER}` }} />
      </button>
      {open && createPortal(
        <div ref={popRef} style={{ left: pos.left, top: pos.top }}
          onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}
          className="fixed z-[999] max-h-[calc(100vh-16px)] w-[252px] overflow-y-auto rounded-lg border border-border bg-card p-2.5 text-card-foreground shadow-2xl">
          <div className="grid grid-cols-10 gap-1">{PALETTE.slice(0, 8).map((c) => swatch(c, "g"))}</div>
          <div className="mt-1 grid grid-cols-10 gap-1">{PALETTE.slice(8).map((c) => swatch(c, "p"))}</div>

          <div ref={areaRef} onPointerDown={pickArea}
            className="relative mt-2.5 h-[110px] w-full cursor-crosshair touch-none rounded-md"
            style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)` }}>
            <span className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
              style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: rgb }} />
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <span className="h-7 w-7 shrink-0 rounded-full border border-border"
              style={{ background: `linear-gradient(${rgb}${Math.round(alpha * 255).toString(16).padStart(2, "0")}, ${rgb}${Math.round(alpha * 255).toString(16).padStart(2, "0")}), ${CHECKER}` }} />
            <div className="flex flex-1 flex-col gap-1.5">
              <input type="range" min={0} max={360} step={1} value={Math.round(hsv.h)} title="Hue"
                onChange={(e) => applyHsv({ ...hsv, h: Number(e.target.value) })}
                className="h-3 w-full cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-transparent [&::-webkit-slider-thumb]:shadow"
                style={{ background: "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" }} />
              <input type="range" min={0} max={100} step={1} value={pct} title="Opacity"
                onChange={(e) => applyAlpha(Number(e.target.value) / 100)}
                className="h-3 w-full cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-transparent [&::-webkit-slider-thumb]:shadow"
                style={{ background: `linear-gradient(to right, transparent, ${rgb}), ${CHECKER}` }} />
            </div>
          </div>

          <div className="mt-2.5 flex items-end gap-2">
            <label className="flex-1">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Hex</span>
              <input value={hexText} spellCheck={false} autoComplete="off"
                onChange={(e) => { setHexText(e.target.value.toUpperCase());
                  const hex = normalizeHex(e.target.value);
                  if (hex) { setHsv(hexToHsv(hex)); setAlpha(parseHex(hex)?.alpha ?? 1); onChange(hex); } }}
                onBlur={commitHex}
                onKeyDown={(e) => { if (e.key === "Enter") { commitHex(); close(); } }}
                placeholder="#RRGGBB"
                className="h-10 w-full rounded-md border border-border bg-secondary px-2 text-center font-mono text-[14px] font-semibold tracking-wider text-foreground outline-none focus:border-primary" />
            </label>
            <label className="w-[72px]">
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Opacity</span>
              <span className="flex h-10 items-center rounded-md border border-border bg-secondary px-2 focus-within:border-primary">
                <input type="number" min={0} max={100} value={pct}
                  onChange={(e) => applyAlpha(Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100)}
                  className="w-full bg-transparent text-center font-mono text-[14px] font-semibold text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                <span className="text-muted-foreground">%</span>
              </span>
            </label>
          </div>

          {recent.length > 0 && (
            <>
              <span className="mb-1 mt-2.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Recent</span>
              <div className="grid grid-cols-10 gap-1">{recent.map((c) => swatch(c, "r"))}</div>
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
