// TradingView datafeed: Binance crypto direct, OANDA proxy for forex/gold,
// Yahoo fallback (4h folded from 1h). Same sources as the Pepe Lord bot.
export interface Bar{time:number;open:number;high:number;low:number;close:number;volume:number}
interface Sym{name:string;desc:string;type:string;pricescale:number;crypto?:boolean}
export const TV_SYMBOLS:Sym[]=[
 {name:'XAUUSD',desc:'Gold / US Dollar',type:'commodity',pricescale:100},
 {name:'EURUSD',desc:'Euro / US Dollar',type:'forex',pricescale:100000},
 {name:'GBPUSD',desc:'Pound / US Dollar',type:'forex',pricescale:100000},
 {name:'USDJPY',desc:'US Dollar / Yen',type:'forex',pricescale:1000},
 {name:'NAS100',desc:'Nasdaq 100',type:'index',pricescale:100},
 {name:'US30',desc:'Dow Jones 30',type:'index',pricescale:100},
 {name:'SPX500',desc:'S&P 500',type:'index',pricescale:100},
 {name:'USOIL',desc:'Crude Oil WTI',type:'commodity',pricescale:100},
 {name:'BTCUSD',desc:'Bitcoin / US Dollar',type:'crypto',pricescale:100,crypto:true},
 {name:'ETHUSD',desc:'Ethereum / US Dollar',type:'crypto',pricescale:100,crypto:true}];
export const RESOLUTIONS=['1','5','15','60','240','1D'];
const TF:Record<string,string>={'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1d'};
const BIN:Record<string,string>={'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1d'};
const YAHOO:Record<string,string>={XAUUSD:'GC=F',EURUSD:'EURUSD=X',GBPUSD:'GBPUSD=X',USDJPY:'USDJPY=X',
 NAS100:'^NDX',US30:'^DJI',SPX500:'^GSPC',USOIL:'CL=F'};
const clean=(s:string)=>s.split(':').pop()!.toUpperCase();
async function binanceBars(sym:string,res:string,to:number,count:number):Promise<Bar[]>{
 const pair=sym.replace('USD','USDT');
 const r=await fetch(`https://api.binance.com/api/v3/klines?symbol=${pair}&interval=${BIN[res]||'15m'}&limit=${Math.min(1000,Math.max(count,300))}&endTime=${to*1000}`);
 if(!r.ok)throw new Error('Binance '+r.status);
 const j=await r.json() as (string|number)[][];
 return j.map(k=>({time:+k[0],open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5]}));}
async function oandaBars(sym:string,res:string):Promise<Bar[]>{
 const r=await fetch(`/api/candles?symbol=${sym}&tf=${TF[res]||'15m'}`);
 if(!r.ok)throw new Error('OANDA proxy '+r.status);
 const j=await r.json();
 return (j.candles||[]).map((c:{t:number;o:number;h:number;l:number;c:number;v:number})=>
  ({time:c.t*1000,open:c.o,high:c.h,low:c.l,close:c.c,volume:c.v||0}));}
function fold(bars:Bar[],n:number):Bar[]{const out:Bar[]=[];
 for(let i=0;i<bars.length;i+=n){const g=bars.slice(i,i+n);if(!g.length)continue;
  out.push({time:g[0].time,open:g[0].open,high:Math.max(...g.map(b=>b.high)),
   low:Math.min(...g.map(b=>b.low)),close:g[g.length-1].close,
   volume:g.reduce((a,b)=>a+b.volume,0)})}return out}
async function yahooBars(sym:string,res:string):Promise<Bar[]>{
 const interval=res==='1D'?'1d':res==='240'?'60m':(TF[res]||'15m');
 const range=res==='1D'?'2y':res==='1'?'1d':res==='5'?'5d':'1mo';
 const r=await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(YAHOO[sym]||sym)}?interval=${interval}&range=${range}`);
 if(!r.ok)throw new Error('Yahoo '+r.status);
 const j=await r.json();const q=j.chart.result[0];const ts=q.timestamp as number[];
 const o=q.indicators.quote[0];
 let bars:Bar[]=ts.map((t,i)=>({time:t*1000,open:o.open[i],high:o.high[i],low:o.low[i],
  close:o.close[i],volume:o.volume?.[i]||0})).filter(b=>b.open!=null&&b.close!=null);
 if(res==='240')bars=fold(bars,4);
 return bars;}
async function fetchBars(sym:string,res:string,to:number,count:number):Promise<Bar[]>{
 const meta=TV_SYMBOLS.find(s=>s.name===sym);
 if(meta?.crypto)return binanceBars(sym,res,to,count);
 try{return await oandaBars(sym,res)}catch{return yahooBars(sym,res)}}
export function createDatafeed(){
 const subs=new Map<string,ReturnType<typeof setInterval>>();
 return{
  onReady(cb:(c:unknown)=>void){setTimeout(()=>cb({supported_resolutions:RESOLUTIONS,
   exchanges:[{value:'Tradingo',name:'Tradingo',desc:'OANDA + Binance'}],
   symbols_types:[{name:'forex',value:'forex'},{name:'crypto',value:'crypto'},
    {name:'index',value:'index'},{name:'commodity',value:'commodity'}]}),0)},
  searchSymbols(input:string,_ex:string,_type:string,cb:(r:unknown[])=>void){
   const q=input.toUpperCase();
   cb(TV_SYMBOLS.filter(s=>s.name.includes(q)||s.desc.toUpperCase().includes(q))
    .map(s=>({symbol:s.name,full_name:'Tradingo:'+s.name,description:s.desc,
     exchange:'Tradingo',ticker:s.name,type:s.type})));},
  resolveSymbol(name:string,cb:(s:unknown)=>void,err:(e:string)=>void){
   const sym=clean(name);const meta=TV_SYMBOLS.find(s=>s.name===sym);
   if(!meta)return err('unknown symbol '+name);
   setTimeout(()=>cb({name:sym,ticker:sym,description:meta.desc,type:meta.type,
    session:'24x7',timezone:'America/New_York',exchange:'Tradingo',listed_exchange:'Tradingo',
    minmov:1,pricescale:meta.pricescale,has_intraday:true,has_daily:true,
    supported_resolutions:RESOLUTIONS,volume_precision:2,data_status:'streaming',
    format:'price'}),0);},
  async getBars(info:{name:string},res:string,params:{from:number;to:number;countBack:number},
   cb:(b:Bar[],m:{noData:boolean})=>void,err:(e:string)=>void){
   try{const bars=await fetchBars(clean(info.name),res,params.to,params.countBack||300);
    const inRange=bars.filter(b=>b.time>=params.from*1000&&b.time<=params.to*1000);
    const out=inRange.length?inRange:bars.slice(-(params.countBack||300));
    cb(out,{noData:!out.length});}
   catch(e){err(String(e))}},
  subscribeBars(info:{name:string},res:string,cb:(b:Bar)=>void,uid:string){
   const tick=async()=>{try{const bars=await fetchBars(clean(info.name),res,
     Math.floor(Date.now()/1000),2);const last=bars[bars.length-1];if(last)cb(last)}catch{/* retry next tick */}};
   subs.set(uid,setInterval(tick,5000));},
  unsubscribeBars(uid:string){const id=subs.get(uid);if(id)clearInterval(id);subs.delete(uid)}};}
