import{useEffect,useRef,useState}from 'react';
import ChartCanvas,{type IndState}from './modules/chart/ChartCanvas';
import TopBar from './modules/chart/TopBar';import BottomBar from './modules/chart/BottomBar';
import LeftToolbar from './modules/drawing/LeftToolbar';
import FavouritesBar from './modules/favourites/FavouritesBar';
import Watchlist from './modules/watchlist/Watchlist';
import SettingsPanel from './modules/settings/SettingsPanel';
import{fetchCandles}from './modules/data/adapters';import type{Candle}from './modules/data/types';
import{fmt}from './modules/data/symbols';import type{Drawing,Tool}from './modules/drawing/types';
import{useStored,DEFAULT_SETTINGS,type ChartSettings}from './modules/settings/store';
export default function App(){
 const[symbol,setSymbol]=useStored('symbol','XAUUSD');const[tf,setTf]=useStored('tf','15m');
 const[candles,setCandles]=useState<Candle[]>([]);const[source,setSource]=useState('Loading…');
 const[tool,setTool]=useState<Tool>('cursor');const[hover,setHover]=useState<Candle|null>(null);
 const[allDraw,setAllDraw]=useStored<Record<string,Drawing[]>>('drawings',{});
 const[favs,setFavs]=useStored<Tool[]>('favs',['trendline','fib']);
 const[settings,setSettings]=useStored<ChartSettings>('settings',DEFAULT_SETTINGS);
 const[ind,setInd]=useStored<IndState>('ind',{ema:false,rsi:false,ict:false,kz:false});
 const[showSettings,setShowSettings]=useState(false);const[installable,setInstallable]=useState(false);useEffect(()=>{const f=()=>setInstallable(true);window.addEventListener('tradingo-installable',f);return()=>window.removeEventListener('tradingo-installable',f)},[]);
 const undoStack=useRef<Drawing[][]>([]);const redoStack=useRef<Drawing[][]>([]);
 const drawings=allDraw[symbol]||[];
 const setDrawings=(d:Drawing[])=>{undoStack.current.push(drawings);redoStack.current=[];
  setAllDraw({...allDraw,[symbol]:d})};
 useEffect(()=>{let live=true;setSource('Loading…');
  fetchCandles(symbol,tf).then(r=>{if(live){setCandles(r.candles);setSource(r.source)}});
  const id=setInterval(()=>fetchCandles(symbol,tf).then(r=>{if(live){setCandles(r.candles);setSource(r.source)}}),30000);
  return()=>{live=false;clearInterval(id)}},[symbol,tf]);
 const last=hover||candles[candles.length-1];
 return <div className="app">
  <TopBar symbol={symbol} setSymbol={setSymbol} tf={tf} setTf={setTf} ind={ind} setInd={setInd}
   openSettings={()=>setShowSettings(true)}
   undo={()=>{const prev=undoStack.current.pop();if(prev){redoStack.current.push(drawings);setAllDraw({...allDraw,[symbol]:prev})}}}
   redo={()=>{const next=redoStack.current.pop();if(next){undoStack.current.push(drawings);setAllDraw({...allDraw,[symbol]:next})}}}/>
  <FavouritesBar favs={favs} setFavs={setFavs} tool={tool} setTool={setTool}/>
  <div className="main">
   <LeftToolbar tool={tool} setTool={setTool} favs={favs} clear={()=>setDrawings([])}
    toggleFav={t=>setFavs(favs.includes(t)?favs.filter(x=>x!==t):[...favs,t])}/>
   <section className="chartcol">
    <div className="ohlc"><b>{symbol} · {tf}</b>{last&&<span>O {fmt(last.o)} H {fmt(last.h)} L {fmt(last.l)} C {fmt(last.c)}</span>}</div>
    <ChartCanvas candles={candles} symbol={symbol} tf={tf} tool={tool} drawings={drawings}
     setDrawings={setDrawings} settings={settings} ind={ind} onHover={setHover}/>
   </section>
   <Watchlist symbol={symbol} setSymbol={setSymbol}/>
  </div>
  {installable&&<button className="installbtn" onClick={async()=>{const ev=(window as unknown as{__installPrompt:{prompt:()=>void;userChoice:Promise<unknown>}}).__installPrompt;ev?.prompt();await ev?.userChoice;setInstallable(false)}}>Install Tradingo app</button>}
  <BottomBar source={source} timezone={settings.timezone}/>
  {showSettings&&<SettingsPanel s={settings} setS={setSettings} close={()=>setShowSettings(false)}/>}
 </div>}
