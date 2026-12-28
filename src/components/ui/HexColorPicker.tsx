import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/utils.ts";

// Colour picker with the hex code as the main input (no RGB boxes).
// Gradient + hue slider like the native picker, hex field front and centre.

type Hsv = { h: number; s: number; v: number };

function hexToHsv(hex: string): Hsv {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { h: 0, s: 0, v: 1 };
  const n = parseInt(m[1], 16);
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

export function normalizeHex(raw: string): string | null {
  const t = raw.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(t)) return `#${[...t].map((c) => c + c).join("")}`.toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(t)) return `#${t}`.toUpperCase();
  return null;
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
  const [hexText, setHexText] = useState(value.toUpperCase());
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (!open) { setHsv(hexToHsv(value)); setHexText(value.toUpperCase()); } }, [value, open]);

  const apply = (next: Hsv) => {
    setHsv(next);
    const hex = hsvToHex(next);
    setHexText(hex);
    onChange(hex);
  };

  const toggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const W = 232, H = 268;
      setPos({
        left: Math.min(Math.max(8, r.left), window.innerWidth - W - 8),
        top: r.bottom + H + 8 <= window.innerHeight ? r.bottom + 6 : Math.max(8, r.top - H - 6),
      });
      setHsv(hexToHsv(value));
      setHexText(value.toUpperCase());
    }
    setOpen(!open);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!popRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const pickArea = (e: React.PointerEvent) => {
    const el = areaRef.current; if (!el) return;
    const move = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      apply({ ...hsv,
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
    if (hex) { setHexText(hex); setHsv(hexToHsv(hex)); onChange(hex); }
    else setHexText(value.toUpperCase());
  };

  return (
    <>
      <button ref={btnRef} type="button" title={title ?? value.toUpperCase()} onClick={toggle}
        className={cn("h-7 w-10 shrink-0 cursor-pointer rounded-md border border-border p-[3px]", className)}>
        <span className="block h-full w-full rounded-[3px]" style={{ background: value }} />
      </button>
      {open && createPortal(
        <div ref={popRef} style={{ left: pos.left, top: pos.top }}
          className="fixed z-[120] w-[232px] rounded-lg border border-border bg-popover p-2.5 shadow-xl">
          <div ref={areaRef} onPointerDown={pickArea}
            className="relative h-[132px] w-full cursor-crosshair touch-none rounded-md"
            style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)` }}>
            <span className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
              style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hsvToHex(hsv) }} />
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="h-7 w-7 shrink-0 rounded-full border border-border" style={{ background: hsvToHex(hsv) }} />
            <input type="range" min={0} max={360} step={1} value={Math.round(hsv.h)} title="Hue"
              onChange={(e) => apply({ ...hsv, h: Number(e.target.value) })}
              className="h-3 flex-1 cursor-pointer appearance-none rounded-full [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-transparent [&::-webkit-slider-thumb]:shadow"
              style={{ background: "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" }} />
          </div>
          <label className="mt-2.5 block">
            <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Hex</span>
            <input value={hexText} spellCheck={false} autoComplete="off"
              onChange={(e) => { setHexText(e.target.value.toUpperCase());
                const hex = normalizeHex(e.target.value);
                if (hex) { setHsv(hexToHsv(hex)); onChange(hex); } }}
              onBlur={commitHex}
              onKeyDown={(e) => { if (e.key === "Enter") { commitHex(); setOpen(false); } }}
              placeholder="#RRGGBB"
              className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-center font-mono text-[15px] font-semibold tracking-widest text-foreground outline-none focus:border-primary" />
          </label>
        </div>,
        document.body,
      )}
    </>
  );
}
