// Chart datafeed. Accuracy rule: every prefix serves its own source
// only. A failed source returns honest no-data, never another source's bars
// under its name. Yahoo is used only for stocks/indices and, for forex,
// Forex/gold OANDA real-time only.
import{COINS,EXCHANGES,exchangeBars,parseCrypto,cleanBars,type Bar}from './exchanges';
import{streamBars,WS_EXCHANGES}from './stream';
import{RESOLUTIONS,SECONDS_RESOLUTIONS,foldBars,baseFor,baseCount,bucketStart,isSecondsRes,resSeconds}from './fold';
import{cryptoTicks,oandaTicks,primeSeconds,subscribeSeconds,cachedSeconds,seedSeconds,seedBucket}from './seconds';
export type{Bar};
export{RESOLUTIONS,SECONDS_RESOLUTIONS};
// OANDA native granularities; other resolutions fold client-side.
const TF:Record<string,string>={'1':'1m','2':'2m','5':'5m','10':'10m','15':'15m','30':'30m','60':'1h','120':'2h','180':'3h','240':'4h','360':'6h','480':'8h','720':'12h','1D':'1d','1W':'1w','1M':'1M'};
interface Sym{name:string;desc:string;type:string;pricescale:number;exchange:string;yahoo?:string;tz?:string}
const FOREX=['EURUSD','GBPUSD','USDJPY','USDCHF','AUDUSD','NZDUSD','USDCAD','EURGBP','EURJPY','GBPJPY','AUDJPY','EURCHF','GBPCHF','AUDNZD','EURAUD','GBPAUD','USDINR','EURINR','GBPINR'];
const METALS:[string,string][]=[['XAUUSD','Gold / US Dollar'],['XAGUSD','Silver / US Dollar'],['USOIL','Crude Oil WTI'],['UKOIL','Brent Crude Oil']];
const YAHOO_FX:Record<string,string>={};
function fxScale(s:string){return s.endsWith('JPY')?1000:s.startsWith('XA')||s.includes('OIL')?100:100000}
export const FX_SYMBOLS:Sym[]=[
 ...FOREX.map(n=>({name:n,desc:n.slice(0,3)+' / '+n.slice(3),type:'forex',pricescale:fxScale(n),exchange:'OANDA'})),
 ...METALS.map(([n,d])=>({name:n,desc:d,type:'commodity',pricescale:100,exchange:'OANDA'})),
];
const CRYPTO_NAMES:Record<string,string>={BTC:'Bitcoin',ETH:'Ethereum',SOL:'Solana',XRP:'XRP',DOGE:'Dogecoin',ADA:'Cardano',LTC:'Litecoin',BNB:'BNB',AVAX:'Avalanche',LINK:'Chainlink',DOGE2:'Dogecoin'};
function parseFull(full:string):{prefix:string;sym:string}{
 const parts=full.toUpperCase().split(':');
 return parts.length>1?{prefix:parts[0],sym:parts.slice(1).join(':')}:{prefix:'',sym:parts[0]}}
export function resolveMeta(full:string):Sym&{prefix:string}|null{
 const{prefix,sym}=parseFull(full);
 const ex=EXCHANGES.find(e=>e.prefix===prefix);
 if(ex){const p=parseCrypto(sym);if(!p||!COINS.includes(p.coin))return null;
  return{name:sym,desc:(CRYPTO_NAMES[p.coin]||p.coin)+' / '+p.quote,type:'crypto',
   pricescale:p.quote==='KRW'?1:100,exchange:ex.name,prefix}}
 if(prefix==='OANDA'||prefix===''){
  const m=FX_SYMBOLS.find(s=>s.name===sym&&(prefix===''||s.exchange==='OANDA'));
  if(m)return{...m,prefix:m.exchange==='OANDA'?'OANDA':prefix};
  if(prefix===''&&(sym==='BTCUSD'||sym==='ETHUSD'))
   return{name:sym,desc:(CRYPTO_NAMES[sym.slice(0,3)]||sym)+' / US Dollar',type:'crypto',pricescale:100,exchange:'Binance',prefix:'BINANCE'}}
 const m=FX_SYMBOLS.find(s=>s.name===sym&&s.exchange===prefix);
 return m?{...m,prefix}:null}
async function oandaBars(sym:string,res:string,count=300):Promise<Bar[]>{
 if(!TF[res]){const base=baseFor(res,Object.keys(TF));
  return foldBars(await oandaBars(sym,base,baseCount(res,base,count)),res)}
 const r=await fetch(`/api/candles?symbol=${sym}&tf=${TF[res]}&count=${Math.min(1000,Math.max(count,300))}`);
 if(r.status===503)throw new Error('OANDA_NOT_CONFIGURED');
 if(!r.ok)throw new Error('OANDA proxy '+r.status);
 const j=await r.json();
 return cleanBars((j.candles||[]).map((c:{t:number;o:number;h:number;l:number;c:number;v:number})=>
  ({time:c.t*1000,open:c.o,high:c.h,low:c.l,close:c.c,volume:c.v||0})))}
// Seconds history: native 1s (Binance/OKX/Upbit) or 10s (Gate.io, only
// resolutions divisible by 10) folded up; every other source returns
// only bars built live in this session. Never folded down from 1m.
function secondsBase(prefix:string,res:string):string|null{
 if(['BINANCE','OKX','UPBIT'].includes(prefix))return '1S';
 if(prefix==='GATEIO'&&(resSeconds(res)||0)%10===0)return '10S';
 return null}
async function secondsBars(full:string,meta:Sym&{prefix:string},res:string,count:number):Promise<Bar[]>{
 const start=meta.type==='crypto'
  ?cryptoTicks(meta.prefix,parseCrypto(meta.name)!.coin,parseCrypto(meta.name)!.quote)
  :oandaTicks(meta.name);
 const base=meta.type==='crypto'?secondsBase(meta.prefix,res):null;
 let history:Bar[]=[];
 if(base){const p=parseCrypto(meta.name)!;
  const raw=await exchangeBars(meta.prefix,p.coin,p.quote,base,
   Math.min(1000,baseCount(res,base,count)));
  if(base==='1S')seedSeconds(full,raw);
  history=foldBars(raw,res);
  if(base!=='1S'&&history.length)seedBucket(full,res,history[history.length-1])}
 await primeSeconds(full,start);
 const live=cachedSeconds(full,res);
 const seen=new Map(history.map(b=>[b.time,b]));
 for(const b of live){const h=seen.get(b.time);
  // live bucket fresher close, native bucket keeps real open/high/low
  seen.set(b.time,h?{time:b.time,open:h.open,high:Math.max(h.high,b.high),
   low:Math.min(h.low,b.low),close:b.close,volume:h.volume+b.volume}:b)}
 return [...seen.values()].sort((a,b)=>a.time-b.time)}
export async function fetchBars(full:string,res:string,count:number):Promise<Bar[]>{
 const meta=resolveMeta(full);if(!meta)throw new Error('unknown symbol '+full);
 if(isSecondsRes(res))return secondsBars(full,meta,res,count);
 if(meta.type==='crypto'){const p=parseCrypto(meta.name)!;
  return exchangeBars(meta.prefix,p.coin,p.quote,res,count)}
 if(meta.exchange==='OANDA')return oandaBars(meta.name,res,count); // real-time only, no delayed fallback
 throw new Error('no source for '+full)}
export function createDatafeed(customs:string[]=[]){const supported=[...RESOLUTIONS,...customs.filter(c=>!RESOLUTIONS.includes(c))];
 const subs=new Map<string,(()=>void)[]>();
 return{
  onReady(cb:(c:unknown)=>void){setTimeout(()=>cb({supported_resolutions:supported,
   exchanges:[{value:'OANDA',name:'OANDA',desc:'Forex, metals, oil'},
    ...EXCHANGES.map(e=>({value:e.prefix,name:e.name,desc:'Crypto spot'})),
],
   symbols_types:[{name:'forex',value:'forex'},{name:'crypto',value:'crypto'},
    {name:'commodity',value:'commodity'}]}),0)},
  searchSymbols(input:string,exchange:string,type:string,cb:(r:unknown[])=>void){
   const q=input.toUpperCase().replace(/[^A-Z0-9]/g,'');const out:Record<string,string>[]=[];
   for(const s of FX_SYMBOLS){if(exchange&&s.exchange!==exchange)continue;
    if(type&&s.type!==type)continue;
    if(s.name.includes(q)||s.desc.toUpperCase().includes(q))
     out.push({symbol:s.name,full_name:s.exchange+':'+s.name,description:s.desc,
      exchange:s.exchange,ticker:s.exchange+':'+s.name,type:s.type})}
   if(!type||type==='crypto')for(const e of EXCHANGES){
    if(exchange&&e.prefix!==exchange)continue;
    for(const coin of COINS){const sym=coin+e.quote;
     if(sym.includes(q)||coin===q||(CRYPTO_NAMES[coin]||'').toUpperCase().includes(q))
      out.push({symbol:sym,full_name:e.prefix+':'+sym,
       description:(CRYPTO_NAMES[coin]||coin)+' / '+e.quote+' - '+e.name,
       exchange:e.name,ticker:e.prefix+':'+sym,type:'crypto'})}}
   cb(out.slice(0,60));},
  resolveSymbol(name:string,cb:(s:unknown)=>void,err:(e:string)=>void){
   const meta=resolveMeta(name);if(!meta)return err('unknown symbol '+name);
   const ticker=(meta.prefix||meta.exchange)+':'+meta.name;
   setTimeout(()=>cb({name:meta.name,ticker,description:meta.desc,type:meta.type,
    session:meta.type==='stock'||meta.type==='index'?'0900-1600':'24x7',
    timezone:meta.tz||'America/New_York',exchange:meta.exchange,listed_exchange:meta.exchange,
    minmov:1,pricescale:meta.pricescale,has_intraday:true,has_seconds:true,
    seconds_multipliers:supported.filter(isSecondsRes).map(r=>r.slice(0,-1)),
    has_daily:true,has_weekly_and_monthly:true,
    supported_resolutions:supported,volume_precision:2,data_status:'streaming',
    format:'price'}),0);},
  async getBars(info:{ticker?:string;name:string},res:string,
   params:{from:number;to:number;countBack:number},
   cb:(b:Bar[],m:{noData:boolean})=>void,err:(e:string)=>void){
   try{const bars=await fetchBars(info.ticker||info.name,res,params.countBack||300);
    const inRange=bars.filter(b=>b.time>=params.from*1000&&b.time<=params.to*1000);
    const out=inRange.length?inRange:bars.slice(-(params.countBack||300));
    cb(out,{noData:!out.length});}
   catch(e){console.warn('[Tradingo] no data',info.ticker||info.name,res,String(e));
    cb([],{noData:true});void err}},
  subscribeBars(info:{ticker?:string;name:string},res:string,cb:(b:Bar)=>void,uid:string){
   const full=info.ticker||info.name;const meta=resolveMeta(full);
   const cleanups:(()=>void)[]=[];
   if(isSecondsRes(res)&&meta){
    const start=meta.type==='crypto'
     ?cryptoTicks(meta.prefix,parseCrypto(meta.name)!.coin,parseCrypto(meta.name)!.quote)
     :oandaTicks(meta.name);
    cleanups.push(subscribeSeconds(full,res,start,cb));
    subs.set(uid,cleanups);return}
   const poll=(ms:number)=>{const tick=async()=>{try{const bars=await fetchBars(full,res,2);
      const last=bars[bars.length-1];if(last)cb(last)}catch{/* honest: no fake tick */}};
    const id=setInterval(tick,ms);cleanups.push(()=>clearInterval(id))};
   if(meta?.type==='crypto'&&WS_EXCHANGES.includes(meta.prefix)){
    const p=parseCrypto(meta.name)!;
    const nativeWs=['1','5','15','60','240','1D'].includes(res);
    if(nativeWs){const un=streamBars(meta.prefix,p.coin,p.quote,res,cb);
     if(un)cleanups.push(un);poll(15000)}
    else if(res!=='1W'&&res!=='1M'){
     // Folded resolution: seed current bucket, then update it from 1m stream.
     let bucket:Bar|null=null,lastBaseTime=0,lastBaseVol=0;
     const seed=async()=>{try{const bars=await fetchBars(full,res,2);
       const last=bars[bars.length-1];if(last){bucket={...last};cb(bucket)}}catch{/* retry on poll */}};
     void seed();
     const un=streamBars(meta.prefix,p.coin,p.quote,'1',(t:Bar)=>{
      const bt=bucketStart(t.time,res);
      if(!bucket||bt>bucket.time){bucket={time:bt,open:t.open,high:t.high,low:t.low,close:t.close,volume:t.volume};
       lastBaseTime=t.time;lastBaseVol=t.volume}
      else if(bt===bucket.time){bucket.high=Math.max(bucket.high,t.high);
       bucket.low=Math.min(bucket.low,t.low);bucket.close=t.close;
       bucket.volume+=t.time===lastBaseTime?t.volume-lastBaseVol:t.volume;
       lastBaseTime=t.time;lastBaseVol=t.volume}
      if(bucket)cb({...bucket})});
     if(un)cleanups.push(un);
     const id=setInterval(seed,15000);cleanups.push(()=>clearInterval(id));poll(5000)}
    else poll(5000)}
   else poll(meta?.exchange==='OANDA'?1000:1000);
   subs.set(uid,cleanups);},
  unsubscribeBars(uid:string){subs.get(uid)?.forEach(f=>f());subs.delete(uid)}};}

export interface SearchHit{symbol:string;full:string;desc:string;exchange:string;type:string}
export function searchSymbols(q:string):SearchHit[]{
 const df=createDatafeed();let out:SearchHit[]=[];
 df.searchSymbols(q,'','',(r:unknown[])=>{out=(r as Record<string,string>[]).map(x=>({symbol:x.symbol,full:x.full_name,desc:x.description,exchange:x.exchange,type:x.type}))});
 return out}
let subSeq=0;
export function subscribeBars(full:string,res:string,cb:(b:Bar)=>void):()=>void{
 const df=createDatafeed();const uid='sub'+(++subSeq);
 df.subscribeBars({name:full,ticker:full},res,cb,uid);
 return()=>df.unsubscribeBars(uid)}
export function sampleBars(n=300):Bar[]{const out:Bar[]=[];let p=97000;const now=Date.now();
 for(let i=n-1;i>=0;i--){const o=p;const drift=Math.sin(i/14)*90+(Math.random()-0.48)*260;
  const c=o+drift;out.push({time:now-i*15*60000,open:o,high:Math.max(o,c)+Math.random()*120,
  low:Math.min(o,c)-Math.random()*120,close:c,volume:Math.random()*100});p=c}return out}
