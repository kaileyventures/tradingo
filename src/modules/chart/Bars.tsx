import{useEffect,useRef,useState}from 'react';
import{RESOLUTIONS,parseCustomTf}from '../feed/fold';
import{searchSymbols,type SearchHit}from '../feed/feed';
import{TOOL_GROUPS,TOOL_LABELS,type Drawing,type Tool}from '../drawing/types';
import ToolIcon from '../drawing/ToolIcon';
import type{Indicators}from '../indicators/calc';
export const resLabel=(r:string)=>r.endsWith('S')?r.slice(0,-1)+'s':
 r==='60'?'1h':r==='120'?'2h':r==='180'?'3h':r==='240'?'4h':r==='360'?'6h':r==='480'?'8h':r==='720'?'12h':
 /^\d+$/.test(r)?r+'m':r;
interface TopProps{symbol:string;res:string;customs:string[];kind:'candles'|'line';ind:Indicators;
 theme:'dark'|'light';onTheme:()=>void;
 onSymbol:(s:string)=>void;onRes:(r:string)=>void;onCustom:(r:string)=>void;
 onKind:(k:'candles'|'line')=>void;onInd:(i:Indicators)=>void;onUndo:()=>void;onRedo:()=>void;
 canUndo:boolean;canRedo:boolean;onSettings:()=>void;onIndSettings:(w:'kz'|'ict')=>void}
export function TopBar(p:TopProps){
 const[search,setSearch]=useState(false);const[q,setQ]=useState('BTC');const[hits,setHits]=useState<SearchHit[]>([]);
 const[menu,setMenu]=useState('');const[custom,setCustom]=useState('');
 const[favTf,setFavTf]=useState<string[]>(()=>{try{
  return JSON.parse(localStorage.getItem('tradingo:fav-tf')||'["15S","1","15","60","240","1D"]')}
  catch{return['15S','1','15','60','240','1D']}});
 const toggleFavTf=(r:string)=>{const next=favTf.includes(r)?favTf.filter(x=>x!==r):[...favTf,r];
  setFavTf(next);try{localStorage.setItem('tradingo:fav-tf',JSON.stringify(next))}catch{/* ignore */}};
 const allRes=[...RESOLUTIONS,...p.customs.filter(c=>!RESOLUTIONS.includes(c))];
 const groups:[string,string[]][]=[
  ['Seconds',allRes.filter(r=>r.endsWith('S'))],
  ['Minutes',allRes.filter(r=>/^\d+$/.test(r)&&+r<60)],
  ['Hours',allRes.filter(r=>/^\d+$/.test(r)&&+r>=60)],
  ['Days',allRes.filter(r=>/[DWM]$/.test(r)&&!r.endsWith('S'))]];
 useEffect(()=>{if(search)setHits(searchSymbols(q))},[q,search]);
 return <header className="topbar">
  <span className="wordmark">Tradingo</span>
  <button className="symbolbtn" onClick={()=>setSearch(!search)}><ToolIcon name="search" size={16}/>
   {p.symbol.split(':').pop()}</button>
  <button className="intervalbtn" title="Timeframe"
   onClick={()=>setMenu(menu==='tfpanel'?'':'tfpanel')}>{resLabel(p.res)}<i className="caret down"/></button>
  <nav className="intervals favtf">{favTf.map(r=>
   <button key={r} className={r===p.res?'on':''} onClick={()=>p.onRes(r)}>{resLabel(r)}</button>)}</nav>
  <button title="Chart type" onClick={()=>p.onKind(p.kind==='candles'?'line':'candles')}>
   <ToolIcon name={p.kind}/></button>
  <button className="indbtn" onClick={()=>setMenu(menu==='ind'?'':'ind')}>Indicators ▾</button>
  <button title="Alert" onClick={()=>{const v=prompt('Alert price');if(v)alert('Alert set at '+v)}}>◔ Alert</button>
  <button title="Replay" onClick={()=>alert('Replay jald aa reha hai')}>⏮ Replay</button>
  <button title="Undo" disabled={!p.canUndo} onClick={p.onUndo}><ToolIcon name="undo"/></button>
  <button title="Redo" disabled={!p.canRedo} onClick={p.onRedo}><ToolIcon name="redo"/></button>
  <button title="Settings" onClick={p.onSettings}><ToolIcon name="gear"/></button>
  <button className="themebtn-top" title={p.theme==='dark'?'Light theme':'Dark theme'}
   aria-label={p.theme==='dark'?'Light theme':'Dark theme'} onClick={p.onTheme}>
   {p.theme==='dark'
    ?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
    :<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>}
  </button>
  <button className="fullbtn" title="Fullscreen" onClick={()=>document.documentElement.requestFullscreen?.().catch(()=>{})}>
   <ToolIcon name="full"/></button>
  {search&&<div className="searchpop"><input autoFocus value={q} onChange={e=>setQ(e.target.value)}
    placeholder="BTC, XAUUSD, EURUSD..."/>
   <div className="hits">{hits.map(h=><button key={h.full} onClick={()=>{p.onSymbol(h.full);setSearch(false)}}>
    <b>{h.symbol}</b><span>{h.desc}</span><em>{h.exchange}</em></button>)}
    {!hits.length&&<p className="muted">Nothing found</p>}</div></div>}
  {menu==='ind'&&<div className="menupop indpop">{(['ema','rsi','volume','macd','ict','killzones','bosob']as const).map(k=>
   <div className="indrow" key={k}><label><input type="checkbox" checked={p.ind[k]}
    onChange={e=>p.onInd({...p.ind,[k]:e.target.checked})}/>
    {k==='ema'?'EMA 20':k==='rsi'?'RSI 14':k==='ict'?'ICT zones':k==='bosob'?'BOS-OB':k==='volume'?'Volume':k==='macd'?'MACD':'ICT killzones'}</label>
   {(k==='ict'||k==='killzones')&&<button className="indgear" title="Settings"
     aria-label={(k==='ict'?'ICT zones':'ICT killzones')+' settings'}
     onClick={()=>{setMenu('');p.onIndSettings(k==='ict'?'ict':'kz')}}>
     <ToolIcon name="gear" size={16}/></button>}</div>)}</div>}
  {menu==='tfpanel'&&<div className="menupop tfpanel">
   {groups.map(([label,list])=><div className="tfgroup" key={label}><h4>{label}</h4>
    <div className="tfgrid">{list.map(r=><span className="tfcell" key={r}>
     <button className={r===p.res?'on':''}
      onClick={()=>{p.onRes(r);setMenu('')}}>{resLabel(r)}</button>
     <button className={favTf.includes(r)?'star on':'star'} title="Favourite timeframe"
      onClick={()=>toggleFavTf(r)}><ToolIcon name="star" size={12}/></button>
    </span>)}</div></div>)}
   <div className="tfcustom"><input value={custom}
     onChange={e=>setCustom(e.target.value)} placeholder="Custom: 7s, 25m, 5h, 3d"
     onKeyDown={e=>{if(e.key==='Enter'){const r=parseCustomTf(custom);
      if(r){p.onCustom(r);setMenu('')}}}}/>
    <button onClick={()=>{const r=parseCustomTf(custom);
     if(r){p.onCustom(r);setMenu('')}}}>Add</button></div>
  </div>}
 </header>}
interface LeftProps{tool:Tool;magnet:boolean;locked:boolean;hidden:boolean;favs:Tool[];
 onTool:(t:Tool)=>void;onMagnet:()=>void;onLock:()=>void;onHide:()=>void;
 onFav:(t:Tool)=>void;onDeleteAll:()=>void}
export function LeftToolbar(p:LeftProps){
 const[open,setOpen]=useState('');
 const[last,setLast]=useState<Record<string,Tool>>(()=>Object.fromEntries(
  TOOL_GROUPS.map(g=>[g.id,g.tools[0].id])));
 const barRef=useRef<HTMLElement>(null);
 const press=useRef<number|undefined>(undefined);
 const longPressed=useRef(false);
 useEffect(()=>{if(!open)return;
  const outside=(e:PointerEvent)=>{if(barRef.current&&!barRef.current.contains(e.target as Node))setOpen('')};
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen('')};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',esc);
  return()=>{document.removeEventListener('pointerdown',outside);
   document.removeEventListener('keydown',esc)}},[open]);
 const pick=(gid:string,t:Tool)=>{setLast(s=>({...s,[gid]:t}));p.onTool(t);setOpen('')};
 return <aside className="leftbar" ref={barRef}>
  {TOOL_GROUPS.map(g=>{const current=g.tools.find(t=>t.id===p.tool)?.id||last[g.id]||g.tools[0].id;
   const label=g.tools.find(t=>t.id===current)?.label||g.tools[0].label;
   return <div className="toolgroup" key={g.id}>
   <button className={g.tools.some(t=>t.id===p.tool)?'on':''} title={label}
    aria-haspopup={g.tools.length>1?'menu':undefined} aria-expanded={open===g.id}
    onPointerDown={e=>{if(g.tools.length<2||e.pointerType==='mouse')return;
     longPressed.current=false;
     press.current=window.setTimeout(()=>{longPressed.current=true;
      setOpen(open===g.id?'':g.id)},450)}}
    onPointerUp={()=>window.clearTimeout(press.current)}
    onPointerLeave={()=>window.clearTimeout(press.current)}
    onContextMenu={e=>{if(g.tools.length>1){e.preventDefault();setOpen(open===g.id?'':g.id)}}}
    onClick={e=>{if(longPressed.current){longPressed.current=false;return}
     const r=(e.currentTarget as HTMLButtonElement).getBoundingClientRect();
     const arrowZone=g.tools.length>1&&e.clientX>r.right-13&&e.clientY>r.bottom-15;
     if(arrowZone)setOpen(open===g.id?'':g.id);
     else pick(g.id,current)}}>
    <ToolIcon name={current}/>
    {g.tools.length>1&&<i className="caret"/>}</button>
   {open===g.id&&<div className="flyout" role="menu">{g.tools.map(t=>
    <div className={t.id===p.tool?'flyrow active':'flyrow'} key={t.id}>
    <button role="menuitem" onClick={()=>pick(g.id,t.id)}>
     <ToolIcon name={t.id}/><span>{t.label}</span></button>
    <button className={p.favs.includes(t.id)?'star on':'star'}
     title={p.favs.includes(t.id)?'Remove from favourites':'Add to favourites'}
     aria-label={(p.favs.includes(t.id)?'Remove ':'Add ')+t.label+' favourite'}
     aria-pressed={p.favs.includes(t.id)}
     onClick={e=>{e.stopPropagation();p.onFav(t.id)}}>
     <ToolIcon name="star" size={15}/></button></div>)}</div>}
  </div>})}
  <button className={p.magnet?'on':''} title="Magnet" onClick={p.onMagnet}><ToolIcon name="magnet"/></button>
  <button className={p.locked?'on':''} title={p.locked?'Unlock drawings':'Lock drawings'}
   onClick={p.onLock}><ToolIcon name={p.locked?'lock':'unlock'}/></button>
  <button className={p.hidden?'on':''} title={p.hidden?'Show drawings':'Hide drawings'}
   onClick={p.onHide}><ToolIcon name={p.hidden?'eyeoff':'eye'}/></button>
  <button title="Delete all drawings" onClick={p.onDeleteAll}><ToolIcon name="trash"/></button>
 </aside>}
export function FavouritesBar({favs,tool,onTool}:{favs:Tool[];tool:Tool;onTool:(t:Tool)=>void}){
 const[pos,setPos]=useState(()=>{try{return JSON.parse(localStorage.getItem('tradingo:favpos')||'{"x":64,"y":90}')}catch{return{x:64,y:90}}});
 const[order,setOrder]=useState<Tool[]>(favs);
 useEffect(()=>setOrder(prev=>[...prev.filter(t=>favs.includes(t)),
  ...favs.filter(t=>!prev.includes(t))]),[favs]);
 const drag=useRef<{x:number;y:number;px:number;py:number}|null>(null);
 if(!order.length)return null;
 return <div className="favbar" style={{left:pos.x,top:pos.y}}
  onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,px:pos.x,py:pos.y}}}
  onPointerMove={e=>{if(drag.current&&e.buttons)setPos({x:drag.current.px+e.clientX-drag.current.x,
   y:drag.current.py+e.clientY-drag.current.y})}}
  onPointerUp={()=>{drag.current=null;try{localStorage.setItem('tradingo:favpos',JSON.stringify(pos))}catch{/* ignore */}}}>
  <span className="grip">⠿</span>
  {order.map(t=><button key={t} draggable title={t} className={tool===t?'on':''}
   onDragStart={e=>e.dataTransfer.setData('text/plain',t)}
   onDragOver={e=>e.preventDefault()}
   onDrop={e=>{const from=e.dataTransfer.getData('text/plain')as Tool;
    const next=order.filter(x=>x!==from);next.splice(next.indexOf(t),0,from);setOrder(next)}}
   onClick={()=>onTool(t)}><ToolIcon name={t} size={22}/></button>)}
 </div>}
const RANGES:[string,number][]=[['1D',40],['5D',90],['1M',160],['3M',240],['6M',320],['YTD',360],['1Y',420],['All',500]];
export function BottomBar({log,onLog,onAuto,onSpan,source,sample}:
 {log:boolean;onLog:()=>void;onAuto:()=>void;onSpan:(n:number)=>void;source:string;sample:boolean}){
 const[clock,setClock]=useState('');
 useEffect(()=>{const f=()=>setClock(new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date())+' NY');
  f();const id=setInterval(f,1000);return()=>clearInterval(id)},[]);
 return <footer className="bottombar">
  {RANGES.map(([label,n])=><button key={label} onClick={()=>onSpan(n)}>{label}</button>)}
  <span className="spacer"/>
  <span className="muted">{sample?'SAMPLE preview':source}</span>
  <button title="Percent scale">%</button>
  <button className={log?'on':''} title="Log scale" onClick={onLog}>log</button>
  <button title="Auto scale" onClick={onAuto}>AUTO</button>
  <button title="Go to realtime" onClick={onAuto}>⤓</button><span className="clock">{clock}</span>
  <span className="devfoot">Developed by Yallah Habibi</span></footer>}
export function RightRail({drawings,onSymbol,onDelete}:
 {drawings:Drawing[];onSymbol:(s:string)=>void;onDelete:(id:string)=>void}){
 const[panel,setPanel]=useState('watch');
 const watch=['BINANCE:BTCUSDT','BINANCE:ETHUSDT','OKX:BTCUSDT','OANDA:XAUUSD','OANDA:EURUSD','OANDA:GBPUSD'];
 return <aside className={panel?"rightrail open":"rightrail"}><div className="railicons">
  <button title="Watchlist" className={panel==='watch'?'on':''}
   onClick={()=>setPanel(panel==='watch'?'':'watch')}><ToolIcon name="list"/></button>
  <button title="Objects" className={panel==='obj'?'on':''}
   onClick={()=>setPanel(panel==='obj'?'':'obj')}><ToolIcon name="objects"/></button></div>
  {panel==='watch'&&<div className="railpop"><h3>Watchlist</h3>{watch.map(s=>
   <button key={s} onClick={()=>onSymbol(s)}>{s}</button>)}</div>}
  {panel==='obj'&&<div className="railpop"><h3>Objects</h3>
   {drawings.map(d=><div className="objrow" key={d.id}><span>{TOOL_LABELS[d.tool]||d.tool}</span>
    <button onClick={()=>onDelete(d.id)}>Delete</button></div>)}
   {!drawings.length&&<p className="muted">No drawings yet</p>}</div>}
 </aside>}
