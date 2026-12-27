import{useEffect,useRef,useState}from 'react';
import{createDatafeed,RESOLUTIONS}from './datafeed';
// TradingView Charting Library, loaded from CDN (22MB, not in repo).
const LIB=(import.meta.env.VITE_TV_LIB as string)||'https://fastly.jsdelivr.net/gh/TargetHit/tradingview-binance@master/charting_library/';
declare global{interface Window{TradingView?:{widget:new(o:Record<string,unknown>)=>{remove?:()=>void}}}}
let loading:Promise<void>|null=null;
function loadLib():Promise<void>{
 if(window.TradingView)return Promise.resolve();
 if(!loading)loading=new Promise((res,rej)=>{const s=document.createElement('script');
  s.src=LIB+'charting_library.standalone.js';s.async=true;
  s.onload=()=>res();s.onerror=()=>rej(new Error('library load failed'));
  document.head.appendChild(s)});
 return loading;}
export default function TvChart(){
 const box=useRef<HTMLDivElement>(null);const[err,setErr]=useState('');
 useEffect(()=>{let widget:{remove?:()=>void}|undefined;let dead=false;
  loadLib().then(()=>{if(dead||!box.current||!window.TradingView)return;
   widget=new window.TradingView.widget({
    container:box.current,library_path:LIB,datafeed:createDatafeed(),
    symbol:'XAUUSD',interval:'15',theme:'dark',locale:'en',autosize:true,
    timezone:'America/New_York',toolbar_bg:'#171d2e',
    loading_screen:{backgroundColor:'#111521',foregroundColor:'#26c6da'},
    enabled_features:['study_templates','save_chart_properties_to_local_storage'],
    disabled_features:['order_panel','trading_account_manager','header_compare','create_volume_indicator_by_default'],
    load_last_chart:true,auto_save_delay:5,
    favorites:{intervals:RESOLUTIONS,chartTypes:['Candles']},
    overrides:{
     'paneProperties.background':'#111521','paneProperties.backgroundType':'solid',
     'paneProperties.vertGridProperties.color':'#1e263d',
     'paneProperties.horzGridProperties.color':'#1e263d',
     'scalesProperties.textColor':'#98a3b3','scalesProperties.lineColor':'#252e47',
     'mainSeriesProperties.candleStyle.upColor':'#26c6da',
     'mainSeriesProperties.candleStyle.downColor':'#e91e63',
     'mainSeriesProperties.candleStyle.borderUpColor':'#26c6da',
     'mainSeriesProperties.candleStyle.borderDownColor':'#e91e63',
     'mainSeriesProperties.candleStyle.wickUpColor':'#26c6da',
     'mainSeriesProperties.candleStyle.wickDownColor':'#e91e63',
     'mainSeriesProperties.showCountdown':true},
    studies_overrides:{}});})
   .catch(e=>setErr(String(e)));
  return()=>{dead=true;try{widget?.remove?.()}catch{/* already gone */}}},[]);
 return <div className="tvwrap"><div ref={box} className="tvchart"/>
  {err&&<div className="tverr">Chart library load ni hoyi, net check krke refresh kro. ({err})</div>}
 </div>}
