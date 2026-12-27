// TradingView datafeed. Accuracy rule: every prefix serves its own source
// only. A failed source returns honest no-data, never another source's bars
// under its name. Yahoo is used only for stocks/indices and, for forex,
// Forex/gold OANDA real-time only.
import{COINS,EXCHANGES,exchangeBars,parseCrypto,cleanBars,type Bar}from './exchanges';
import{streamBars}from './stream';
export type{Bar};
export const RESOLUTIONS=['1','5','15','60','240','1D'];
const TF:Record<string,string>={'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1d'};
interface Sym{name:string;desc:string;type:string;pricescale:number;exchange:string;yahoo?:string;tz?:string}
const FOREX=['EURUSD','GBPUSD','USDJPY','USDCHF','AUDUSD','NZDUSD','USDCAD','EURGBP','EURJPY','GBPJPY','AUDJPY','EURCHF','GBPCHF','AUDNZD','EURAUD','GBPAUD','USDINR','EURINR','GBPINR'];
const METALS:[string,string][]=[['XAUUSD','Gold / US Dollar'],['XAGUSD','Silver / US Dollar'],['USOIL','Crude Oil WTI'],['UKOIL','Brent Crude Oil']];
const YAHOO_FX:Record<string,string>={};
function fxScale(s:string){return s.endsWith('JPY')?1000:s.startsWith('XA')||s.includes('OIL')?100:100000}
export const TV_SYMBOLS:Sym[]=[
 ...FOREX.map(n=>({name:n,desc:n.slice(0,3)+' / '+n.slice(3),type:'forex',pricescale:fxScale(n),exchange:'OANDA'})),
 ...METALS.map(([n,d])=>({name:n,desc:d,type:'commodity',pricescale:100,exchange:'OANDA'})),
];
const CRYPTO_NAMES:Record<string,string>={BTC:'Bitcoin',ETH:'Ethereum',SOL:'Solana',XRP:'XRP',DOGE:'Dogecoin',ADA:'Cardano',LTC:'Litecoin',BNB:'BNB',AVAX:'Avalanche',LINK:'Chainlink',DOGE2:'Dogecoin'};
function parseFull(full:string):{prefix:string;sym:string}{
 const parts=full.toUpperCase().split(':');
 return parts.length>1?{prefix:parts[0],sym:parts.slice(1).join(':')}:{prefix:'',sym:parts[0]}}
function resolveMeta(full:string):Sym&{prefix:string}|null{
 const{prefix,sym}=parseFull(full);
 const ex=EXCHANGES.find(e=>e.prefix===prefix);
 if(ex){const p=parseCrypto(sym);if(!p||!COINS.includes(p.coin))return null;
  return{name:sym,desc:(CRYPTO_NAMES[p.coin]||p.coin)+' / '+p.quote,type:'crypto',
   pricescale:p.quote==='KRW'?1:100,exchange:ex.name,prefix}}
 if(prefix==='OANDA'||prefix===''){
  const m=TV_SYMBOLS.find(s=>s.name===sym&&(prefix===''||s.exchange==='OANDA'));
  if(m)return{...m,prefix:m.exchange==='OANDA'?'OANDA':prefix};
  if(prefix===''&&(sym==='BTCUSD'||sym==='ETHUSD'))
   return{name:sym,desc:(CRYPTO_NAMES[sym.slice(0,3)]||sym)+' / US Dollar',type:'crypto',pricescale:100,exchange:'Binance',prefix:'BINANCE'}}
 const m=TV_SYMBOLS.find(s=>s.name===sym&&s.exchange===prefix);
 return m?{...m,prefix}:null}
async function oandaBars(sym:string,res:string):Promise<Bar[]>{
 const r=await fetch(`/api/candles?symbol=${sym}&tf=${TF[res]||'15m'}`);
 if(r.status===503)throw new Error('OANDA_NOT_CONFIGURED');
 if(!r.ok)throw new Error('OANDA proxy '+r.status);
 const j=await r.json();
 return cleanBars((j.candles||[]).map((c:{t:number;o:number;h:number;l:number;c:number;v:number})=>
  ({time:c.t*1000,open:c.o,high:c.h,low:c.l,close:c.c,volume:c.v||0})))}
async function fetchBars(full:string,res:string,count:number):Promise<Bar[]>{
 const meta=resolveMeta(full);if(!meta)throw new Error('unknown symbol '+full);
 if(meta.type==='crypto'){const p=parseCrypto(meta.name)!;
  return exchangeBars(meta.prefix,p.coin,p.quote,res,count)}
 if(meta.exchange==='OANDA')return oandaBars(meta.name,res); // real-time only, no delayed fallback
 throw new Error('no source for '+full)}
export function createDatafeed(){
 const subs=new Map<string,ReturnType<typeof setInterval>>();
 return{
  onReady(cb:(c:unknown)=>void){setTimeout(()=>cb({supported_resolutions:RESOLUTIONS,
   exchanges:[{value:'OANDA',name:'OANDA',desc:'Forex, metals, oil'},
    ...EXCHANGES.map(e=>({value:e.prefix,name:e.name,desc:'Crypto spot'})),
],
   symbols_types:[{name:'forex',value:'forex'},{name:'crypto',value:'crypto'},
    {name:'commodity',value:'commodity'}]}),0)},
  searchSymbols(input:string,exchange:string,type:string,cb:(r:unknown[])=>void){
   const q=input.toUpperCase().replace(/[^A-Z0-9]/g,'');const out:Record<string,string>[]=[];
   for(const s of TV_SYMBOLS){if(exchange&&s.exchange!==exchange)continue;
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
    minmov:1,pricescale:meta.pricescale,has_intraday:true,has_daily:true,
    supported_resolutions:RESOLUTIONS,volume_precision:2,data_status:'streaming',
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
   const tick=async()=>{try{const bars=await fetchBars(info.ticker||info.name,res,2);
     const last=bars[bars.length-1];if(last)cb(last)}catch{/* honest: no fake tick */}};
   subs.set(uid,setInterval(tick,5000));},
  unsubscribeBars(uid:string){const id=subs.get(uid);if(id)clearInterval(id);subs.delete(uid)}};}
