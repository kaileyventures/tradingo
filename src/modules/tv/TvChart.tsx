import{useEffect,useRef,useState}from 'react';
import{createDatafeed,RESOLUTIONS}from './datafeed';
import{isSecondsRes}from './fold';
import{parseCustomTf}from './fold';
// Chart library, loaded from CDN (22MB, not in repo). Brand: Tradingo only.
const LIB=(import.meta.env.VITE_TV_LIB as string)||'https://fastly.jsdelivr.net/gh/TargetHit/tradingview-binance@master/charting_library/';
interface WidgetApi{remove?:()=>void;onChartReady?:(cb:()=>void)=>void;
 headerReady?:()=>Promise<void>;createButton?:(o?:Record<string,unknown>)=>HTMLElement;
 chart?:()=>{setResolution:(res:string,cb?:()=>void)=>void;symbol?:()=>string;resolution?:()=>string};
 changeTheme?:(t:string,cb?:()=>void)=>void}
declare global{interface Window{TradingView?:{widget:new(o:Record<string,unknown>)=>WidgetApi}}}
let loading:Promise<void>|null=null;
function loadLib():Promise<void>{
 if(window.TradingView)return Promise.resolve();
 if(!loading)loading=new Promise((res,rej)=>{const s=document.createElement('script');
  s.src=LIB+'charting_library.standalone.js';s.async=true;
  s.onload=()=>res();s.onerror=()=>rej(new Error('library load failed'));
  document.head.appendChild(s)});
 return loading;}
const KEY='tradingo:custom-tf';
function loadCustoms():string[]{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');
 return Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,12):[]}catch{return[]}}
export type ChartTheme='dark'|'light';
// Bot candle colours exactly, dark + light
const THEMES={
 dark:{toolbar:'#171d2e',bg:'#111521',grid:'#1e263d',text:'#98a3b3',line:'#252e47',
  up:'#26c6da',down:'#e91e63',borderUp:'#26c6da',borderDown:'#e91e63',wickUp:'#26c6da',wickDown:'#e91e63'},
 light:{toolbar:'#f5f7f5',bg:'#ffffff',grid:'#dce6e0',text:'#5a6e64',line:'#dce6e0',
  up:'#4db6ac',down:'#ef5350',borderUp:'#00796b',borderDown:'#d32f2f',wickUp:'#00796b',wickDown:'#d32f2f'}} as const;
function overridesFor(t:ChartTheme){const c=THEMES[t];return{
 'paneProperties.background':c.bg,'paneProperties.backgroundType':'solid',
 'paneProperties.vertGridProperties.color':c.grid,
 'paneProperties.horzGridProperties.color':c.grid,
 'scalesProperties.textColor':c.text,'scalesProperties.lineColor':c.line,
 'mainSeriesProperties.candleStyle.upColor':c.up,
 'mainSeriesProperties.candleStyle.downColor':c.down,
 'mainSeriesProperties.candleStyle.borderUpColor':c.borderUp,
 'mainSeriesProperties.candleStyle.borderDownColor':c.borderDown,
 'mainSeriesProperties.candleStyle.wickUpColor':c.wickUp,
 'mainSeriesProperties.candleStyle.wickDownColor':c.wickDown,
 'mainSeriesProperties.showCountdown':true}}
export default function TvChart({theme}:{theme:ChartTheme}){
 const box=useRef<HTMLDivElement>(null);const[err,setErr]=useState('');
 const[customs,setCustoms]=useState<string[]>(loadCustoms);
 const[overlayBtn,setOverlayBtn]=useState(false);
 const pending=useRef<string|null>(null);const widgetRef=useRef<WidgetApi|undefined>(undefined);
 const lastSymbol=useRef('BINANCE:BTCUSDT');const lastRes=useRef('15');
 const askCustom=()=>{const input=prompt('Custom timeframe likho, jiven 7s, 20s, 7m, 25m, 2h, 5h, 3d, 2w');
  if(!input)return;const res=parseCustomTf(input);
  if(!res){alert('Samajh ni aaya. 7s, 20s, 7m, 25m, 2h, 5h, 3d, 2w wangu likho.');return}
  pending.current=res;
  try{const sym=widgetRef.current?.chart?.().symbol?.();if(sym)lastSymbol.current=sym}catch{/* keep last */}
  if(!customs.includes(res)&&!RESOLUTIONS.includes(res)){
   const next=[...customs,res].slice(-12);
   try{localStorage.setItem(KEY,JSON.stringify(next))}catch{/* private mode */}
   setCustoms(next); // widget rebuilds with res in supported + favourites, then applies it
  }else{ // already supported: apply without rebuild via pending + event
   window.dispatchEvent(new CustomEvent('tradingo-set-res',{detail:res}))}};
 const askRef=useRef(askCustom);askRef.current=askCustom;
 useEffect(()=>{let widget:WidgetApi|undefined;let dead=false;
  try{const ch=widgetRef.current?.chart?.();const sym=ch?.symbol?.();if(sym)lastSymbol.current=sym;
   const r=ch?.resolution?.();if(r)lastRes.current=r}catch{/* first build */}
  const c=THEMES[theme];
  const onSet=(e:Event)=>{const res=(e as CustomEvent<string>).detail;
   try{widget?.chart?.().setResolution(res)}catch{/* chart not ready */}};
  window.addEventListener('tradingo-set-res',onSet);
  loadLib().then(()=>{if(dead||!box.current||!window.TradingView)return;
   widget=new window.TradingView.widget({
    container:box.current,library_path:LIB,datafeed:createDatafeed(customs),
    symbol:lastSymbol.current,interval:pending.current||lastRes.current||'15',theme,locale:'en',autosize:true,
    timezone:'America/New_York',toolbar_bg:c.toolbar,
    loading_screen:{backgroundColor:c.bg,foregroundColor:c.up},
    enabled_features:['study_templates','save_chart_properties_to_local_storage','seconds_resolution'],
    disabled_features:['order_panel','trading_account_manager','header_compare','create_volume_indicator_by_default'],
    load_last_chart:false,auto_save_delay:5,
    custom_css_url:'data:text/css,'+encodeURIComponent(
     'a[href*="tradingview.com"],.tv-chart-logo,[class*="tv-logo"],[class*="chart-logo"],[class*="logo-"]{display:none!important;visibility:hidden!important;opacity:0!important}'),
    favorites:{intervals:['15S','30S',...RESOLUTIONS.filter(r=>!isSecondsRes(r)),...customs.filter(c=>!RESOLUTIONS.includes(c))],chartTypes:['Candles']},
    overrides:overridesFor(theme),
    studies_overrides:{}});
   const w=widget;widgetRef.current=w;
   w.onChartReady?.(()=>{if(pending.current){try{w.chart?.().setResolution(pending.current)}catch{/* interval already set */}
     pending.current=null}});
   // Small custom-timeframe button in chart header; overlay fallback if API absent.
   if(w.headerReady&&w.createButton){
    w.headerReady().then(()=>{if(dead)return;
     try{const btn=w.createButton!({align:'right'});
      btn.textContent='Custom TF';btn.title='Custom timeframe, jiven 7s, 7m, 5h, 3d';
      btn.style.cursor='pointer';
      btn.addEventListener('click',()=>askRef.current());
     }catch{setOverlayBtn(true)}}).catch(()=>setOverlayBtn(true));
   }else setOverlayBtn(true);
  }).catch(e=>setErr(String(e)));
  return()=>{dead=true;window.removeEventListener('tradingo-set-res',onSet);
   try{const ch=widget?.chart?.();const sym=ch?.symbol?.();if(sym)lastSymbol.current=sym;
    const r=ch?.resolution?.();if(r)lastRes.current=r}catch{/* gone */}
   try{widget?.remove?.()}catch{/* already gone */}}},[customs,theme]);
 return <div className="tvwrap"><div ref={box} className="tvchart"/>
  {overlayBtn&&<button className="customtfbtn" title="Custom timeframe, jiven 7s, 7m, 5h, 3d"
   onClick={()=>askRef.current()}>Custom TF</button>}
  {err&&<div className="tverr">Chart library load ni hoyi, net check krke refresh kro. ({err})</div>}
 </div>}
