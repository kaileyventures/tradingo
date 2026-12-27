import type{Tool}from './types';
// TradingView-style line icons, drawn as clean SVG strokes
const P:Record<string,React.ReactNode>={
 cursor:<><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3.2"/></>,
 trendline:<><path d="M5 19L19 5"/><circle cx="5" cy="19" r="2.4" fill="currentColor" stroke="none"/><circle cx="19" cy="5" r="2.4" fill="currentColor" stroke="none"/></>,
 horizontal:<><path d="M3 12h18"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/></>,
 vertical:<><path d="M12 3v18"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/></>,
 ray:<><path d="M4 20L20 4"/><circle cx="4" cy="20" r="2.4" fill="currentColor" stroke="none"/><path d="M15 4h5v5"/></>,
 fib:<><path d="M4 5h16M4 10h16M4 15h16M4 20h16"/><circle cx="7" cy="20" r="2" fill="currentColor" stroke="none"/><circle cx="17" cy="5" r="2" fill="currentColor" stroke="none"/></>,
 rectangle:<><rect x="4" y="6" width="16" height="12"/><circle cx="4" cy="6" r="1.8" fill="currentColor" stroke="none"/><circle cx="20" cy="18" r="1.8" fill="currentColor" stroke="none"/></>,
 text:<path d="M5 6V4h14v2M12 4v16M9 20h6"/>};
export default function ToolIcon({id}:{id:Tool}){
 return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[id]||P.cursor}</svg>}
