// Seconds bars, accurate only. Native 1s/10s history where the exchange
// serves it (Binance/OKX/Upbit 1s, Gate.io 10s - see exchanges.ts); every
// other source builds bars live from its own trade stream or 1s ticker
// polls, starting empty. Nothing is ever folded down from a 1m candle.
import type{Bar}from './exchanges';
import{foldBars,bucketStart}from './fold';
export interface Tick{time:number;price:number;qty:number}
type TickCb=(t:Tick)=>void;
type Starter=(cb:TickCb)=>()=>void;
function ws(url:string,onMsg:(j:any)=>void,onOpen?:(s:WebSocket)=>void){
 let sock:WebSocket|null=null;
 try{sock=new WebSocket(url)}catch{return null}
 sock.onopen=()=>onOpen?.(sock!);
 sock.onmessage=e=>{try{onMsg(JSON.parse(e.data))}catch{/* ping/binary */}};
 sock.onerror=()=>{try{sock?.close()}catch{/* noop */}};
 return()=>{try{sock?.close()}catch{/* noop */}}}
// 1s ticker poll for exchanges without a usable trade WS here.
// Price only, qty 0: volume stays honest instead of double-counting a
// last-trade size on every poll.
function pollTicker(url:string,pick:(j:any)=>number,cb:TickCb){
 let dead=false;
 const tick=async()=>{try{const r=await fetch(url);if(!r.ok)return;
   const price=pick(await r.json());
   if(!dead&&isFinite(price)&&price>0)cb({time:Date.now(),price,qty:0})}catch{/* no fake tick */}};
 void tick();const id=setInterval(tick,1000);
 return()=>{dead=true;clearInterval(id)}}
// Live ticks from the exchange itself: trade WS where available,
// else 1s ticker poll. Returns unsubscribe.
export function cryptoTicks(prefix:string,coin:string,quote:string):Starter{
 return cb=>{
  switch(prefix){
  case 'BINANCE':return ws(`wss://stream.binance.com:9443/ws/${coin.toLowerCase()}${quote.toLowerCase()}@aggTrade`,
   j=>{if(j.p)cb({time:j.T||Date.now(),price:+j.p,qty:+j.q||0})})||(()=>{});
  case 'BYBIT':return ws('wss://stream.bybit.com/v5/public/spot',
   j=>{for(const d of j.data||[])cb({time:+d.T||Date.now(),price:+d.p,qty:+d.v||0})},
   s=>s.send(JSON.stringify({op:'subscribe',args:[`publicTrade.${coin}${quote}`]})))||(()=>{});
  case 'OKX':return ws('wss://ws.okx.com:8443/ws/v5/public',
   j=>{for(const d of j.data||[])cb({time:+d.ts||Date.now(),price:+d.px,qty:+d.sz||0})},
   s=>s.send(JSON.stringify({op:'subscribe',args:[{channel:'trades',instId:`${coin}-${quote}`}]})))||(()=>{});
  case 'KRAKEN':{const pair=(coin==='BTC'?'XBT':coin)+'/'+quote;
   return ws('wss://ws.kraken.com',
    j=>{if(Array.isArray(j)&&j[2]==='trade')for(const d of j[1])
      cb({time:Math.round(+d[2]*1000),price:+d[0],qty:+d[1]||0})},
    s=>s.send(JSON.stringify({event:'subscribe',pair:[pair],subscription:{name:'trade'}})))||(()=>{})}
  case 'GATEIO':return ws('wss://api.gateio.ws/ws/v4/',
   j=>{const d=j.result;if(d&&j.channel==='spot.trades'&&d.price)
     cb({time:(+d.create_time_ms)||Date.now(),price:+d.price,qty:+d.amount||0})},
   s=>s.send(JSON.stringify({time:Math.floor(Date.now()/1000),channel:'spot.trades',
     event:'subscribe',payload:[`${coin}_${quote}`]})))||(()=>{});
  case 'BITGET':return ws('wss://ws.bitget.com/v2/ws/public',
   j=>{for(const d of j.data||[])cb({time:+d.ts||Date.now(),price:+d.price,qty:+d.size||0})},
   s=>s.send(JSON.stringify({op:'subscribe',args:[{instType:'SPOT',channel:'trade',instId:`${coin}${quote}`}]})))||(()=>{});
  case 'KUCOIN':{let unsub:(()=>void)|null=null,dead=false;
   fetch('https://api.kucoin.com/api/v1/bullet-public',{method:'POST'})
    .then(r=>r.json()).then(j=>{if(dead)return;const srv=j.data.instanceServers[0];
     unsub=ws(`${srv.endpoint}?token=${j.data.token}`,
      m=>{const d=m.data;if(d&&(m.subject==='trade.l3match'||m.subject==='trade.ticker'))
        cb({time:Math.round((+d.time||Date.now()*1e6)/1e6),price:+d.price,qty:+d.size||0})},
      s=>s.send(JSON.stringify({id:Date.now(),type:'subscribe',
        topic:`/market/match:${coin}-${quote}`,privateChannel:false,response:true})))})
    .catch(()=>{/* seconds stay empty until stream works, no fake */});
   return()=>{dead=true;unsub?.()}}
  case 'COINBASE':return pollTicker(`https://api.exchange.coinbase.com/products/${coin}-${quote}/ticker`,
   j=>+j.price,cb);
  case 'BITSTAMP':return pollTicker(`https://www.bitstamp.net/api/v2/ticker/${coin.toLowerCase()}${quote.toLowerCase()}/`,
   j=>+j.last,cb);
  case 'MEXC':return pollTicker(`https://api.mexc.com/api/v3/ticker/price?symbol=${coin}${quote}`,
   j=>+j.price,cb);
  case 'HTX':return pollTicker(`https://api.huobi.pro/market/detail/merged?symbol=${coin.toLowerCase()}${quote.toLowerCase()}`,
   j=>+j.tick?.close,cb);
  case 'BINGX':return pollTicker(`https://open-api.bingx.com/openApi/spot/v1/ticker/price?symbol=${coin}-${quote}`,
   j=>+j.data?.[0]?.trades?.[0]?.price,cb);
  case 'CRYPTOCOM':return pollTicker(`https://api.crypto.com/exchange/v1/public/get-tickers?instrument_name=${coin}_${quote}`,
   j=>+j.result?.data?.[0]?.a,cb);
  case 'BITFINEX':return pollTicker(`https://api-pub.bitfinex.com/v2/ticker/t${coin}${quote}`,
   j=>+j[6],cb);
  case 'GEMINI':return pollTicker(`https://api.gemini.com/v1/pubticker/${coin.toLowerCase()}${quote.toLowerCase()}`,
   j=>+j.last,cb);
  case 'UPBIT':return pollTicker(`https://api.upbit.com/v1/ticker?markets=${quote}-${coin}`,
   j=>+j[0]?.trade_price,cb);
  default:return()=>{}}}};
// OANDA: poll the proxy's current 1m mid close every 1s, build bars
// from those prices. History before subscribing does not exist.
export function oandaTicks(sym:string):Starter{
 return cb=>pollTicker(`/api/candles?symbol=${sym}&tf=1m&count=2`,
  j=>+j.candles?.[j.candles.length-1]?.c,cb)}
// Per-symbol live 1s bar cache. Bars exist only from when the stream
// started (or from seeded native 1s history); kept after unsubscribe
// so switching timeframe back keeps the built history for the session.
interface Entry{bars:Bar[];listeners:Set<{res:string;cb:(b:Bar)=>void}>;
 stop:(()=>void)|null;refs:number;waiters:(()=>void)[];
 seeds:Map<string,Bar>} // native coarser-seconds bucket (Gate.io 10s)
const cache=new Map<string,Entry>();
const MAX_BARS=7200; // 2 hours of 1s bars
function entry(key:string):Entry{
 let e=cache.get(key);
 if(!e){e={bars:[],listeners:new Set(),stop:null,refs:0,waiters:[],seeds:new Map()};cache.set(key,e)}
 return e}
function ingest(e:Entry,t:Tick){
 if(!isFinite(t.price)||t.price<=0)return;
 const time=Math.floor(t.time/1000)*1000;
 const last=e.bars[e.bars.length-1];
 if(last&&last.time===time){last.high=Math.max(last.high,t.price);
  last.low=Math.min(last.low,t.price);last.close=t.price;last.volume+=t.qty||0}
 else if(!last||time>last.time){
  e.bars.push({time,open:t.price,high:t.price,low:t.price,close:t.price,volume:t.qty||0});
  if(e.bars.length>MAX_BARS)e.bars.splice(0,e.bars.length-MAX_BARS)}
 else return; // out-of-order tick older than current bar: ignore
 for(const w of e.waiters.splice(0))w();
 for(const l of e.listeners){
  const bt=bucketStart(time,l.res);
  const bucket=foldBars(e.bars.filter(b=>b.time>=bt),l.res)[0];
  if(bucket)l.cb(mergeSeed(e,l.res,bucket))}}
function ensure(key:string,start:Starter):Entry{
 const e=entry(key);
 if(!e.stop)e.stop=start(t=>ingest(e,t));
 return e}
function mergeSeed(e:Entry,res:string,bucket:Bar):Bar{
 const seed=e.seeds.get(res);
 if(!seed||seed.time!==bucket.time)return bucket;
 return{time:bucket.time,open:seed.open,
  high:Math.max(seed.high,bucket.high),low:Math.min(seed.low,bucket.low),
  close:bucket.close,volume:seed.volume+bucket.volume}}
// Seed a native coarser-seconds current bucket (Gate.io 10s folded to
// 30S etc) so the live bucket keeps the real open/high/low.
export function seedBucket(key:string,res:string,bar:Bar){
 entry(key).seeds.set(res,{...bar})}
// Seed native 1s history into the cache (Binance/OKX/Upbit only).
export function seedSeconds(key:string,bars:Bar[]){
 const e=entry(key);const seen=new Map(e.bars.map(b=>[b.time,b]));
 for(const b of bars)if(!seen.has(b.time))seen.set(b.time,{...b});
 e.bars=[...seen.values()].sort((a,b)=>a.time-b.time).slice(-MAX_BARS)}
export function cachedSeconds(key:string,res:string):Bar[]{
 const e=cache.get(key);return e?foldBars(e.bars,res):[]}
// Start the stream (if not running) and wait briefly for the first
// tick so a fresh seconds chart opens with a real current bar.
export async function primeSeconds(key:string,start:Starter):Promise<void>{
 const e=ensure(key,start);
 if(e.bars.length)return;
 await Promise.race([
  new Promise<void>(r=>e.waiters.push(r)),
  new Promise<void>(r=>setTimeout(r,2500))])}
export function subscribeSeconds(key:string,res:string,start:Starter,
 cb:(b:Bar)=>void):()=>void{
 const e=ensure(key,start);e.refs++;
 const l={res,cb};e.listeners.add(l);
 const bars=cachedSeconds(key,res);
 if(bars.length)cb(mergeSeed(e,res,bars[bars.length-1]));
 return()=>{e.listeners.delete(l);e.refs--;
  if(e.refs<=0&&e.stop){e.stop();e.stop=null}}}
