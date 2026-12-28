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
 onSymbol:(s:string)=>void;onRes:(r:string)=>void;onCustom:(r:string)=>void;
 onKind:(k:'candles'|'line')=>void;onInd:(i:Indicators)=>void;onUndo:()=>void;onRedo:()=>void;
 canUndo:boolean;canRedo:boolean;onSettings:()=>void}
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
  <button className="indbtn" onClick={()=>setMenu(menu==='ind'?'':'ind')}>Indicators</button>
  <button title="Undo" disabled={!p.canUndo} onClick={p.onUndo}><ToolIcon name="undo"/></button>
  <button title="Redo" disabled={!p.canRedo} onClick={p.onRedo}><ToolIcon name="redo"/></button>
  <button title="Settings" onClick={p.onSettings}><ToolIcon name="gear"/></button>
  <button title="Fullscreen" onClick={()=>document.documentElement.requestFullscreen?.().catch(()=>{})}>
   <ToolIcon name="full"/></button>
  {search&&<div className="searchpop"><input autoFocus value={q} onChange={e=>setQ(e.target.value)}
    placeholder="BTC, XAUUSD, EURUSD..."/>
   <div className="hits">{hits.map(h=><button key={h.full} onClick={()=>{p.onSymbol(h.full);setSearch(false)}}>
    <b>{h.symbol}</b><span>{h.desc}</span><em>{h.exchange}</em></button>)}
    {!hits.length&&<p className="muted">Kujh nyi mileya</p>}</div></div>}
  {menu==='ind'&&<div className="menupop indpop">{(['ema','rsi','ict','killzones']as const).map(k=>
   <label key={k}><input type="checkbox" checked={p.ind[k]}
    onChange={e=>p.onInd({...p.ind,[k]:e.target.checked})}/>
    {k==='ema'?'EMA 20':k==='rsi'?'RSI 14':k==='ict'?'ICT zones':'Killzones'}</label>)}</div>}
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
     if(r){p.onCustom(r);setMenu('')}}}>La do</button></div>
  </div>}
 </header>}
interface LeftProps{tool:Tool;magnet:boolean;locked:boolean;hidden:boolean;favs:Tool[];
 onTool:(t:Tool)=>void;onMagnet:()=>void;onLock:()=>void;onHide:()=>void;
 onFav:(t:Tool)=>void;onDeleteAll:()=>void}
export function LeftToolbar(p:LeftProps){
 const[open,setOpen]=useState('');
 return <aside className="leftbar">
  {TOOL_GROUPS.map(g=><div className="toolgroup" key={g.id}>
   <button className={g.tools.some(t=>t.id===p.tool)?'on':''} title={g.tools[0].label}
    onClick={()=>{p.onTool(g.tools[0].id);setOpen(open===g.id?'':g.id)}}>
    <ToolIcon name={g.tools.find(t=>t.id===p.tool)?.id||g.tools[0].id}/>
    {g.tools.length>1&&<i className="caret"/>}</button>
   {open===g.id&&<div className="flyout">{g.tools.map(t=><div className="flyrow" key={t.id}>
    <button onClick={()=>{p.onTool(t.id);setOpen('')}}><ToolIcon name={t.id}/>{t.label}</button>
    <button className={p.favs.includes(t.id)?'star on':'star'} title="Favourite"
     onClick={()=>p.onFav(t.id)}><ToolIcon name="star" size={15}/></button></div>)}</div>}
  </div>)}
  <button className={p.magnet?'on':''} title="Magnet" onClick={p.onMagnet}><ToolIcon name="magnet"/></button>
  <button className={p.locked?'on':''} title={p.locked?'Unlock drawings':'Lock drawings'}
   onClick={p.onLock}><ToolIcon name={p.locked?'lock':'unlock'}/></button>
  <button className={p.hidden?'on':''} title={p.hidden?'Show drawings':'Hide drawings'}
   onClick={p.onHide}><ToolIcon name={p.hidden?'eyeoff':'eye'}/></button>
  <button title="Delete all drawings" onClick={p.onDeleteAll}><ToolIcon name="trash"/></button>
 </aside>}
export function FavouritesBar({favs,tool,onTool}:{favs:Tool[];tool:Tool;onTool:(t:Tool)=>void}){
 const[pos,setPos]=useState(()=>{try{return JSON.parse(localStorage.getItem('tradingo:favpos')||'{"x":64,"y":90}')}catch{return{x:64,y:90}}});
 const[order,setOrder]=useState<Tool[]>(favs);useEffect(()=>setOrder(favs),[favs]);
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
   onClick={()=>onTool(t)}><ToolIcon name={t}/></button>)}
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
  <button className={log?'on':''} onClick={onLog}>log</button>
  <button onClick={onAuto}>auto</button><span className="clock">{clock}</span>
  <span className="devfoot">Developed by Yallah Habibi</span></footer>}
export function RightRail({drawings,onSymbol,onDelete}:
 {drawings:Drawing[];onSymbol:(s:string)=>void;onDelete:(id:string)=>void}){
 const[panel,setPanel]=useState('');
 const watch=['BINANCE:BTCUSDT','BINANCE:ETHUSDT','OKX:BTCUSDT','OANDA:XAUUSD','OANDA:EURUSD','OANDA:GBPUSD'];
 return <aside className="rightrail">
  <button title="Watchlist" className={panel==='watch'?'on':''}
   onClick={()=>setPanel(panel==='watch'?'':'watch')}><ToolIcon name="list"/></button>
  <button title="Objects" className={panel==='obj'?'on':''}
   onClick={()=>setPanel(panel==='obj'?'':'obj')}><ToolIcon name="objects"/></button>
  {panel==='watch'&&<div className="railpop"><h3>Watchlist</h3>{watch.map(s=>
   <button key={s} onClick={()=>onSymbol(s)}>{s}</button>)}</div>}
  {panel==='obj'&&<div className="railpop"><h3>Objects</h3>
   {drawings.map(d=><div className="objrow" key={d.id}><span>{TOOL_LABELS[d.tool]||d.tool}</span>
    <button onClick={()=>onDelete(d.id)}>Delete</button></div>)}
   {!drawings.length&&<p className="muted">Koi drawing nyi</p>}</div>}
 </aside>}
