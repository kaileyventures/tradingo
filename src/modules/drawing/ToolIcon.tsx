import type{Tool}from './types';
const paths:Record<string,string>={
 cursor:'M5 3l14 7-6 2-2 6z',crosshair:'M12 3v18M3 12h18M12 12h.01',
 trend:'M4 20L20 4M4 20h.01M20 4h.01',
 ray:'M4 20L17 7M4 20h.01M14 4l6 0-1 6M17 7l3-3',
 extended:'M2 22L22 2M7 17h.01M17 7h.01',
 hline:'M3 12h18M12 5v14',vline:'M12 3v18M5 12h14',
 channel:'M3 17L15 5M9 21L21 9M3 17h.01M15 5h.01M9 21h.01M21 9h.01',
 fib:'M4 5h16M4 10h16M4 15h16M4 20h16M6 20L18 5',
 fibext:'M4 20h16M4 15h16M4 9h16M4 4h16M6 20L12 12l6-8',
 pitchfork:'M4 20L12 10M12 10L8 4M12 10l8-6M5 21L13 11M11 21l8-10',
 rect:'M4 6h16v12H4z',ellipse:'M12 5a8 7 0 1 0 0 14 8 7 0 1 0 0-14z',
 triangle:'M12 4L21 20H3z',
 arrow:'M4 20L18 6M11 5h7v7',text:'M5 5h14M12 5v14',
 pricellabel:'M4 12h11l5-4v8l-5-4M8 12h.01',
 measure:'M3 17L17 3l4 4L7 21zM8 16l2 2M11 13l2 2M14 10l2 2',
 brush:'M4 20c4 0 5-1 7-4l7-9-4-4-9 7c-3 2-4 5-1 10zM14 7l3 3',
 eraser:'M7 20h13M5 15l9-10 5 5-6 6H8zM9 20l4-4',
 magnet:'M6 3v8a6 6 0 0 0 12 0V3M6 3h4v5H6zM14 3h4v5h-4z',
 lock:'M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4M12 15v3',
 unlock:'M6 11h12v10H6zM9 11V7a3 3 0 0 1 6-1M12 15v3',
 eye:'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
 eyeoff:'M4 4l16 16M9.9 5.2A9.6 9.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6 7.5A16.6 16.6 0 0 0 2 12s3.5 7 10 7c1.5 0 2.8-.3 4-1',
 trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',undo:'M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3',
 redo:'M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3',gear:'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8',
 full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',search:'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM16 16l5 5',
 candles:'M7 4v16M5 8h4v7H5zM17 3v18M15 6h4v9h-4z',line:'M4 18L9 10l4 3 7-8',
 star:'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z',
 list:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
 objects:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'};
export default function ToolIcon({name,size=19}:{name:Tool|string;size?:number}){
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
  strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
  <path d={paths[name]||paths.cursor}/></svg>}
