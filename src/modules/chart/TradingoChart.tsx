import{useCallback,useEffect,useRef,useState}from 'react';
import type{Bar}from '../feed/exchanges';
import{fetchBars,subscribeBars,sampleBars,resolveMeta}from '../feed/feed';
import{resLabel,TopBar,LeftToolbar,FavouritesBar,BottomBar,RightRail}from './Bars';
import ChartCanvas,{fmtPrice}from './ChartCanvas';
import type{ChartTheme}from './theme';
import type{Drawing,Tool}from '../drawing/types';
import type{Indicators}from '../indicators/calc';
import{loadIct,loadKillzones,saveIct,saveKillzones}from '../indicators/settings';
import{IctPopup,KillzonePopup}from '../indicators/IndicatorSettings';
const SAMPLE=import.meta.env.VITE_PREVIEW_SAMPLE==='1';
function load<T>(key:string,fallback:T):T{try{const v=localStorage.getItem(key);
 return v?JSON.parse(v)as T:fallback}catch{return fallback}}
export default function TradingoChart({theme,onTheme}:{theme:ChartTheme;onTheme:()=>void}){
 const[symbol,setSymbol]=useState('BINANCE:BTCUSDT');const[res,setRes]=useState('15');
 const[customs,setCustoms]=useState<string[]>(()=>load('tradingo:custom-tf',[]));
 const[bars,setBars]=useState<Bar[]>([]);const[status,setStatus]=useState('Loading...');
 const[kind,setKind]=useState<'candles'|'line'>('candles');
 const[ind,setIndState]=useState<Indicators>(()=>load('tradingo:indicators',
  {ema:false,rsi:false,ict:false,killzones:false,bosob:false}));
 const setInd=(next:Indicators)=>{setIndState(next);
  try{localStorage.setItem('tradingo:indicators',JSON.stringify(next))}catch{/* ignore */}};
 const[kz,setKz]=useState(loadKillzones);const[ict,setIct]=useState(loadIct);
 const[indPop,setIndPop]=useState<''|'kz'|'ict'>('');
 const[tool,setTool]=useState<Tool>('cursor');const[magnet,setMagnet]=useState(false);
 const[locked,setLocked]=useState(false);const[hidden,setHidden]=useState(false);
 const[drawings,setDrawings]=useState<Drawing[]>([]);
 const[undoStack,setUndoStack]=useState<Drawing[][]>([]);const[redoStack,setRedoStack]=useState<Drawing[][]>([]);
 const[favs,setFavs]=useState<Tool[]>(()=>load('tradingo:favs',['trend','hline']));
 const[hover,setHover]=useState<Bar|null>(null);const[log,setLog]=useState(false);
 const[span,setSpan]=useState<number|null>(null);const[autoKey,setAutoKey]=useState(0);
 const[settings,setSettings]=useState(false);
 const[style,setStyle]=useState(()=>{try{return{up:'#089981',down:'#f23645',bg:'#131722',
  grid:true,watermark:true,lastLine:true,...JSON.parse(localStorage.getItem('tradingo:style')||'{}')}}
  catch{return{up:'#089981',down:'#f23645',bg:'#131722',grid:true,watermark:true,lastLine:true}}});
 const saveStyle=(next:typeof style)=>{setStyle(next);
  try{localStorage.setItem('tradingo:style',JSON.stringify(next))}catch{/* ignore */}};
 const seq=useRef(0);
 useEffect(()=>{const h=(e:KeyboardEvent)=>{if(!e.altKey)return;
   const map:Record<string,Tool>={t:'trend',h:'hline',j:'hray',v:'vline',c:'crossline'};
   const t=map[e.key.toLowerCase()];if(t){e.preventDefault();setTool(t)}};
  window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[]);
 useEffect(()=>{setDrawings(load('tradingo:drawings:'+symbol,[]));setUndoStack([]);setRedoStack([])},[symbol]);
 const saveDrawings=useCallback((next:Drawing[])=>{setDrawings(next);
  try{localStorage.setItem('tradingo:drawings:'+symbol,JSON.stringify(next))}catch{/* ignore */}},[symbol]);
 const commitDrawings=(next:Drawing[])=>{setUndoStack(s=>[...s.slice(-30),drawings]);
  setRedoStack([]);saveDrawings(next)};
 useEffect(()=>{const my=++seq.current;setStatus('Loading...');
  if(SAMPLE){setBars(sampleBars());setStatus('');return}
  fetchBars(symbol,res,500).then(b=>{if(seq.current!==my)return;
   setBars(b);setStatus(b.length?'':'No data from this source')})
   .catch(()=>{if(seq.current===my){setBars([]);setStatus('No data from this source')}});
  const un=subscribeBars(symbol,res,tick=>{if(seq.current!==my)return;
   setBars(prev=>{if(!prev.length)return[tick];const last=prev[prev.length-1];
    if(tick.time===last.time)return[...prev.slice(0,-1),tick];
    if(tick.time>last.time)return[...prev.slice(-999),tick];return prev});
   setStatus('')});
  return un},[symbol,res]);
 const meta=resolveMeta(symbol);const shown=hover||bars[bars.length-1];
 const change=shown&&shown.open?(shown.close-shown.open)/shown.open*100:0;
 return <div className="chartcol">
  <TopBar symbol={symbol} res={res} customs={customs} kind={kind} ind={ind}
   theme={theme} onTheme={onTheme}
   onSymbol={setSymbol} onRes={setRes}
   onCustom={r=>{const next=[...new Set([...customs,r])].slice(-12);setCustoms(next);
    try{localStorage.setItem('tradingo:custom-tf',JSON.stringify(next))}catch{/* ignore */}
    setRes(r)}}
   onKind={setKind} onInd={setInd} onIndSettings={setIndPop}
   onUndo={()=>{const prev=undoStack[undoStack.length-1];if(!prev)return;
    setUndoStack(undoStack.slice(0,-1));setRedoStack(s=>[...s,drawings]);saveDrawings(prev)}}
   onRedo={()=>{const next=redoStack[redoStack.length-1];if(!next)return;
    setRedoStack(redoStack.slice(0,-1));setUndoStack(s=>[...s,drawings]);saveDrawings(next)}}
   canUndo={!!undoStack.length} canRedo={!!redoStack.length}
   onSettings={()=>setSettings(!settings)}/>
  <div className="chartrow">
   <LeftToolbar tool={tool} magnet={magnet} locked={locked} hidden={hidden} favs={favs} onTool={setTool}
    onMagnet={()=>setMagnet(!magnet)} onLock={()=>setLocked(!locked)} onHide={()=>setHidden(!hidden)}
    onFav={t=>{const next=favs.includes(t)?favs.filter(x=>x!==t):[...favs,t];setFavs(next);
     try{localStorage.setItem('tradingo:favs',JSON.stringify(next))}catch{/* ignore */}}}
    onDeleteAll={()=>{if(!locked)commitDrawings([])}}/>
   <div className="chartmain">
    <div className="legend"><b>{symbol}</b>
     <span className="muted">{meta?.exchange||''} · {resLabel(res)}</span>
     {shown&&<span className={change>=0?'up':'down'}>
      O {fmtPrice(shown.open)} H {fmtPrice(shown.high)} L {fmtPrice(shown.low)} C {fmtPrice(shown.close)}
      {' '}{change>=0?'+':''}{change.toFixed(2)}%</span>}</div>
    <FavouritesBar favs={favs} tool={tool} onTool={setTool}/>
    <ChartCanvas bars={bars} theme={theme} kind={kind} res={res} tool={tool} magnet={magnet}
     locked={locked} hidden={hidden}
     drawings={drawings} onDraw={d=>commitDrawings([...drawings,d])}
     onErase={id=>commitDrawings(drawings.filter(d=>d.id!==id))} onToolDone={()=>setTool('cursor')} ind={ind} log={log}
     span={span} autoKey={autoKey} onHover={setHover} status={status} kz={kz} ict={ict}
     style={style} onSettings={()=>setSettings(true)}/>
    {settings&&<div className="settingspop"><h3>Chart settings</h3>
     <label>Up candle <input type="color" value={style.up}
      onChange={e=>saveStyle({...style,up:e.target.value})}/></label>
     <label>Down candle <input type="color" value={style.down}
      onChange={e=>saveStyle({...style,down:e.target.value})}/></label>
     <label>Background <input type="color" value={style.bg}
      onChange={e=>saveStyle({...style,bg:e.target.value})}/></label>
     <label><input type="checkbox" checked={style.grid}
      onChange={e=>saveStyle({...style,grid:e.target.checked})}/> Grid lines</label>
     <label><input type="checkbox" checked={style.watermark}
      onChange={e=>saveStyle({...style,watermark:e.target.checked})}/> Watermark</label>
     <label><input type="checkbox" checked={style.lastLine}
      onChange={e=>saveStyle({...style,lastLine:e.target.checked})}/> Last price line</label>
     <label><input type="checkbox" checked={magnet} onChange={e=>setMagnet(e.target.checked)}/> Magnet</label>
     <label><input type="checkbox" checked={log} onChange={e=>setLog(e.target.checked)}/> Log scale</label>
     <label><input type="checkbox" checked={ind.killzones}
      onChange={e=>setInd({...ind,killzones:e.target.checked})}/> Killzones</label>
     <label><input type="checkbox" checked={ind.ict}
      onChange={e=>setInd({...ind,ict:e.target.checked})}/> ICT zones</label>
     <label><input type="checkbox" checked={!!ind.bosob}
      onChange={e=>setInd({...ind,bosob:e.target.checked})}/> BOS-OB</label>
     <button onClick={()=>{setSettings(false);setIndPop('kz')}}>Killzone settings</button>
     <button onClick={()=>{setSettings(false);setIndPop('ict')}}>ICT zone settings</button>
     <button onClick={()=>setSettings(false)}>Close</button></div>}
   </div>
   <RightRail drawings={drawings} onSymbol={setSymbol}
    onDelete={id=>commitDrawings(drawings.filter(d=>d.id!==id))}/>
  </div>
  {indPop==='kz'&&<KillzonePopup value={kz} onClose={()=>setIndPop('')}
   onSave={next=>{setKz(next);saveKillzones(next);setInd({...ind,killzones:true})}}/>}
  {indPop==='ict'&&<IctPopup value={ict} onClose={()=>setIndPop('')}
   onSave={next=>{setIct(next);saveIct(next);setInd({...ind,ict:true})}}/>}
  <BottomBar log={log} onLog={()=>setLog(!log)} onAuto={()=>setAutoKey(k=>k+1)}
   onSpan={n=>setSpan(n)} source={meta?.exchange||symbol} sample={SAMPLE}/>
 </div>}
