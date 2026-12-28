import { useCallback, useRef, useState, type CSSProperties, type PointerEvent } from "react";

/**
 * Drag-to-move for floating dialogs/panels (TradingView-style).
 *
 * Attach `onPointerDown` to the drag handle (usually the dialog header) and
 * spread `style` onto the floating element. The offset accumulates across
 * drags and `reset()` re-centres (call it when the dialog closes so it
 * reopens centred).
 */
export function useDragOffset(storageKey?: string): {
  style: CSSProperties;
  offset: { x: number; y: number };
  setOffset: (o: { x: number; y: number }) => void;
  onPointerDown: (e: PointerEvent<HTMLElement>) => void;
  reset: () => void;
} {
  const [offset, setOffsetState] = useState(() => {
    if (!storageKey) return { x: 0, y: 0 };
    try {
      const s = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (Number.isFinite(s?.x) && Number.isFinite(s?.y)) return { x: s.x, y: s.y };
    } catch { /* ignore */ }
    return { x: 0, y: 0 };
  });
  const setOffset = useCallback((o: { x: number; y: number }) => {
    setOffsetState(o);
    if (storageKey) try { localStorage.setItem(storageKey, JSON.stringify(o)); } catch { /* ignore */ }
  }, [storageKey]);
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(
    null,
  );

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      // Ignore drags starting on interactive elements inside the handle.
      if ((e.target as HTMLElement).closest("button, input, select, textarea, a")) return;
      e.preventDefault();
      dragRef.current = { startX: e.clientX, startY: e.clientY, baseX: offset.x, baseY: offset.y };
      // Clamp inside chart area, above footer/time bar: menus never go behind it.
      const el = (e.currentTarget as HTMLElement).parentElement;
      const area = document.querySelector("[data-chart-area]")?.getBoundingClientRect();
      const r = el?.getBoundingClientRect();
      const lim = area && r ? {
        minX: offset.x - (r.left - (area.left + 4)), maxX: offset.x + (area.right - 4 - r.right),
        minY: offset.y - (r.top - (area.top + 4)), maxY: offset.y + (area.bottom - 40 - r.bottom),
      } : null;

      const onMove = (ev: globalThis.PointerEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const nx = drag.baseX + (ev.clientX - drag.startX);
        const ny = drag.baseY + (ev.clientY - drag.startY);
        setOffset(lim ? {
          x: Math.max(lim.minX, Math.min(lim.maxX, nx)),
          y: Math.max(lim.minY, Math.min(lim.maxY, ny)),
        } : { x: nx, y: ny });
      };
      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [offset.x, offset.y, setOffset],
  );

  const reset = useCallback(() => setOffset({ x: 0, y: 0 }), [setOffset]);

  return {
    style:
      offset.x !== 0 || offset.y !== 0
        ? { transform: `translate(${offset.x}px, ${offset.y}px)` }
        : {},
    offset,
    setOffset,
    onPointerDown,
    reset,
  };
}
