import type{Candle,FeedResult}from './types';import{isCrypto,TF_SEC}from './symbols';
const binanceTf:Record<string,string>={'1m':'1m','5m':'5m','15m':'15m','1h':'1h','4h':'4h','1d':'1d'};
async function binance(sym:string,tf:string):Promise<FeedResult>{
 const pair=sym.replace('USD','USDT');
 const r=await fetch(`https://api.binance.com/api/v3/klines?symbol=${pair}&interval=${binanceTf[tf]}&limit=300`);
 if(!r.ok)throw new Error('Binance '+r.status);
 const j=await r.json() as (string|number)[][];
 return{source:'Binance',candles:j.map(k=>({t:+k[0]/1000,o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5]}))};}
async function oandaProxy(sym:string,tf:string):Promise<FeedResult>{
 const r=await fetch(`/api/candles?symbol=${sym}&tf=${tf}`);
 if(!r.ok)throw new Error('OANDA proxy '+r.status);
 const j=await r.json();return{source:j.source||'OANDA',candles:j.candles};}
const yahooMap:Record<string,string>={XAUUSD:'GC=F',EURUSD:'EURUSD=X',GBPUSD:'GBPUSD=X',USDJPY:'USDJPY=X',NAS100:'^NDX',US30:'^DJI',SPX500:'^GSPC',USOIL:'CL=F'};
async function yahoo(sym:string,tf:string):Promise<FeedResult>{
 const interval=tf==='1d'?'1d':tf==='4h'?'60m':tf;const range=tf==='1d'?'1y':'5d';
 const r=await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooMap[sym]||sym)}?interval=${interval}&range=${range}`);
 if(!r.ok)throw new Error('Yahoo '+r.status);
 const j=await r.json();const q=j.chart.result[0];const ts=q.timestamp as number[];const o=q.indicators.quote[0];
 let candles:Candle[]=ts.map((t,i)=>({t,o:o.open[i],h:o.high[i],l:o.low[i],c:o.close[i],v:o.volume?.[i]||0})).filter(c=>c.o!=null);
 if(tf==='4h')candles=fold(candles,4);
 return{source:'Yahoo '+(yahooMap[sym]||sym)+' (OANDA not configured)',candles};}
function fold(cs:Candle[],n:number){const out:Candle[]=[];for(let i=0;i<cs.length;i+=n){const g=cs.slice(i,i+n);out.push({t:g[0].t,o:g[0].o,h:Math.max(...g.map(c=>c.h)),l:Math.min(...g.map(c=>c.l)),c:g[g.length-1].c,v:g.reduce((a,c)=>a+c.v,0)})}return out}
function sample(sym:string,tf:string):FeedResult{ // honest offline fallback, never labelled live
 let seed=[...sym].reduce((a,c)=>a+c.charCodeAt(0),7);const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
 let p=sym==='XAUUSD'?2620:sym==='BTCUSD'?97000:1.08;const now=Math.floor(Date.now()/1000/TF_SEC[tf])*TF_SEC[tf];
 const candles:Candle[]=[];for(let i=299;i>=0;i--){const o=p;p*=1+(rnd()-0.485)*0.004;const c=p;candles.push({t:now-i*TF_SEC[tf],o,h:Math.max(o,c)*1.0012,l:Math.min(o,c)*0.9988,c,v:rnd()*100})}
 return{source:'SAMPLE data - feed unreachable',candles};}
export async function fetchCandles(sym:string,tf:string):Promise<FeedResult>{
 try{return isCrypto(sym)?await binance(sym,tf):await oandaProxy(sym,tf)}
 catch{try{return await yahoo(sym,tf)}catch{return sample(sym,tf)}}}
