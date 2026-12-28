import type{ReactNode}from 'react';
import type{Tool}from './types';

// Original 28px drawing-tool glyphs: one thin-stroke language across the
// left toolbar, flyout menu and favourites bar. Line tools carry the small
// anchor dots users expect when placing a drawing on the chart.
const P=({d,fill=false,width=1.35}:{d:string;fill?:boolean;width?:number})=>
 <path d={d} fill={fill?'currentColor':'none'} strokeWidth={width}/>;
const Dot=({x,y,r=1.45}:{x:number;y:number;r?:number})=>
 <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none"/>;
const Ring=({x,y,r=1.65}:{x:number;y:number;r?:number})=>
 <circle cx={x} cy={y} r={r} fill="none" strokeWidth="1.25"/>;

const icons:Record<string,ReactNode>={
 cursor:<><P d="M7 3.5 21.5 13l-6.2 1.5L12.2 21 7 3.5Z"/><P d="m12.2 14.5 4.3 5.2"/></>,
 crosshair:<><P d="M14 3v6M14 19v6M3 14h6M19 14h6"/><Ring x={14} y={14} r={4.6}/><Dot x={14} y={14} r={1.15}/></>,
 trend:<><P d="M5.5 22.5 22.5 5.5"/><Dot x={5.5} y={22.5}/><Dot x={22.5} y={5.5}/></>,
 ray:<><P d="M5 23 20.5 7.5"/><P d="M15.8 6.2h6.7v6.7"/><Dot x={5} y={23}/><Dot x={15.5} y={12.5} r={1.25}/></>,
 extended:<><P d="M3 25 25 3"/><Dot x={8} y={20}/><Dot x={20} y={8}/></>,
 hline:<><P d="M3 14h22"/><P d="M14 7v14" width={1.05}/><Dot x={14} y={14}/></>,
 vline:<><P d="M14 3v22"/><P d="M7 14h14" width={1.05}/><Dot x={14} y={14}/></>,
 channel:<><P d="M3.5 18.5 16.5 5.5M11.5 25.5l13-13"/><P d="m7.5 22.5 13-13" width={0.85}/><Dot x={3.5} y={18.5}/><Dot x={16.5} y={5.5}/><Dot x={11.5} y={25.5}/></>,
 fib:<><P d="M5 5h19M5 9.5h19M5 14h19M5 18.5h19M5 23h19" width={1.05}/><P d="M8 23 20 5" width={1.15}/><Dot x={8} y={23}/><Dot x={20} y={5}/></>,
 fibext:<><P d="M4 23h20M4 18h20M4 12.5h20M4 7h20M4 3.5h20" width={1.15}/><P d="m6 23 6-7 4 3 6-10"/><Dot x={6} y={23}/><Dot x={12} y={16}/><Dot x={22} y={9}/></>,
 pitchfork:<><P d="M5 24 14 13M14 13 8.5 4.5M14 13l9-7.5"/><P d="M9.5 24.5 18 14M18.5 23.5 23 17" width={1.1}/><Dot x={5} y={24}/><Dot x={8.5} y={4.5}/><Dot x={23} y={5.5}/></>,
 rect:<><P d="M5 7h18v14H5Z"/><Dot x={5} y={7} r={1.25}/><Dot x={23} y={7} r={1.25}/><Dot x={5} y={21} r={1.25}/><Dot x={23} y={21} r={1.25}/></>,
 ellipse:<><ellipse cx="14" cy="14" rx="10" ry="7.5" fill="none" strokeWidth="1.35"/><Dot x={14} y={6.5} r={1.2}/><Dot x={24} y={14} r={1.2}/><Dot x={14} y={21.5} r={1.2}/><Dot x={4} y={14} r={1.2}/></>,
 triangle:<><P d="M14 4.5 24 23H4Z"/><Dot x={14} y={4.5} r={1.3}/><Dot x={24} y={23} r={1.3}/><Dot x={4} y={23} r={1.3}/></>,
 arrow:<><P d="M5 23 20.5 7.5"/><P d="M13 6.5h8.5V15"/><Dot x={5} y={23}/></>,
 text:<><P d="M5 5.5h18M14 5.5V22"/><P d="M9.5 22h9" width={1.1}/><Dot x={14} y={22} r={1.2}/></>,
 pricellabel:<><P d="M3.5 14h10"/><P d="M13.5 8.5h7l4 5.5-4 5.5h-7Z"/><Dot x={17.5} y={14} r={1.25}/></>,
 measure:<><P d="m4.5 19.5 15-15 4 4-15 15Z"/><P d="m8 18 2.5 2.5M11.5 14.5 14 17M15 11l2.5 2.5M18.5 7.5 21 10" width={1.1}/><Dot x={4.5} y={19.5} r={1.2}/><Dot x={19.5} y={4.5} r={1.2}/></>,
 brush:<><P d="m20 3.5 4.5 4.5-8.2 8.2-4.5-4.5L20 3.5Z"/><P d="m11.8 11.7 4.5 4.5c-2.4 2.2-5.2 3.2-8.6 3.1-.2 2-1.3 3.7-3.2 5.1 4.8.7 8.8-.8 12-4.4"/><P d="m17.2 6.3 4.5 4.5" width={1.1}/></>,
 eraser:<><P d="M4 24h20"/><P d="m7 20 10.5-13 5.5 5L15.5 20H9.8L5.5 15.7 7 20Z"/><P d="m13 20 4.5-5" width={1.1}/></>,
 magnet:<><P d="M7 3.5v10a7 7 0 0 0 14 0v-10"/><P d="M7 3.5h5v6.5H7ZM16 3.5h5v6.5h-5Z"/><P d="M10 24.5h.01M14 25.5h.01M18 24.5h.01" width={1.7}/></>,
 lock:<><P d="M6.5 12.5h15V24h-15Z"/><P d="M10 12.5V8.8a4 4 0 0 1 8 0v3.7"/><Dot x={14} y={17.2} r={1.35}/><P d="M14 18.2v2.6"/></>,
 unlock:<><P d="M6.5 12.5h15V24h-15Z"/><P d="M10 12.5V8.8a4 4 0 0 1 7.7-1.5"/><Dot x={14} y={17.2} r={1.35}/><P d="M14 18.2v2.6"/></>,
 eye:<><P d="M2.5 14s4-7 11.5-7S25.5 14 25.5 14 21.5 21 14 21 2.5 14 2.5 14Z"/><Ring x={14} y={14} r={3.6}/><Dot x={14} y={14} r={1.2}/></>,
 eyeoff:<><P d="M4 4l20 20"/><P d="M10.2 7.5A11 11 0 0 1 14 7c7.5 0 11.5 7 11.5 7a20 20 0 0 1-3.7 4.4M6.8 9.8A19 19 0 0 0 2.5 14S6.5 21 14 21c1.7 0 3.2-.35 4.6-1"/><P d="M11 10.8a3.6 3.6 0 0 1 6.2 2.4M17 17.2a3.6 3.6 0 0 1-6-2.4"/></>,
 trash:<><P d="M4 7.5h20M10.5 7.5V4h7v3.5M7 7.5l1.2 16.5h11.6L21 7.5"/><P d="M11.5 11.5v8M16.5 11.5v8" width={1.1}/></>,
 undo:<><P d="M9.5 6 4.5 11l5 5"/><P d="M5 11h11.5a6.5 6.5 0 0 1 0 13H12"/></>,
 redo:<><P d="m18.5 6 5 5-5 5"/><P d="M23 11H11.5a6.5 6.5 0 0 0 0 13H16"/></>,
 gear:<><Ring x={14} y={14} r={3.7}/><P d="M14 3.5v3M14 21.5v3M3.5 14h3M21.5 14h3M6.6 6.6l2.1 2.1M19.3 19.3l2.1 2.1M21.4 6.6l-2.1 2.1M8.7 19.3l-2.1 2.1"/></>,
 full:<><P d="M4 10V4h6M24 10V4h-6M4 18v6h6M24 18v6h-6"/></>,
 search:<><Ring x={12.5} y={12.5} r={7}/><P d="m17.8 17.8 6.2 6.2"/></>,
 candles:<><P d="M8.5 3.5v21M19.5 3.5v21" width={1.1}/><P d="M5.5 8h6v9h-6ZM16.5 6h6v12h-6Z"/></>,
 line:<><P d="m4 21 6-8 4.5 3.5L24 6"/><Dot x={4} y={21} r={1.2}/><Dot x={10} y={13} r={1.2}/><Dot x={14.5} y={16.5} r={1.2}/><Dot x={24} y={6} r={1.2}/></>,
 star:<P d="m14 3.5 3.2 6.6 7.3 1-5.3 5 1.3 7.2L14 19.8l-6.5 3.5 1.3-7.2-5.3-5 7.3-1Z"/>,
 list:<><P d="M9.5 7H24M9.5 14H24M9.5 21H24"/><Dot x={4.5} y={7} r={1.2}/><Dot x={4.5} y={14} r={1.2}/><Dot x={4.5} y={21} r={1.2}/></>,
 objects:<><P d="m14 3.5 10.5 5.5L14 14.5 3.5 9Z"/><P d="m4.5 15 9.5 5 9.5-5M4.5 20l9.5 5 9.5-5" width={1.15}/></>,
};

Object.assign(icons,{hray:icons.ray,crossline:icons.crosshair,infoline:icons.trend,
 trendangle:icons.trend,regression:icons.channel,flattop:icons.channel,
 disjoint:icons.channel,fibchannel:icons.fib,fibtime:icons.fib,fibfan:icons.fib,
 fibarc:icons.fib,fibspiral:icons.fib,fibcircle:icons.ellipse,fibwedge:icons.fib,
 gannbox:icons.rect,gannsquare:icons.rect,gannfan:icons.pitchfork,xabcd:icons.line,
 cypher:icons.line,headshoulders:icons.line,abcd:icons.line,trianglepattern:icons.triangle,
 threedrives:icons.line,elliott:icons.line,cyclic:icons.vline,timecycles:icons.ellipse,
 sine:icons.line,rotrect:icons.rect,path:icons.line,circle:icons.ellipse,
 polyline:icons.line,arc:icons.ellipse,curve:icons.line,doublecurve:icons.line,
 arrowmarker:icons.arrow,arrowup:icons.arrow,arrowdown:icons.arrow,note:icons.text,
 pricenote:icons.pricellabel,pin:icons.pricellabel,callout:icons.text,
 comment:icons.text,signpost:icons.text,flag:icons.pricellabel,highlighter:icons.brush,longpos:icons.trend,shortpos:icons.trend,pricerange:icons.measure,daterange:icons.measure,datepricerange:icons.measure});
export default function ToolIcon({name,size=28}:{name:Tool|string;size?:number}){
 return <svg width={size} height={size} viewBox="0 0 28 28" fill="none"
  stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
  {icons[name]||icons.cursor}</svg>}
