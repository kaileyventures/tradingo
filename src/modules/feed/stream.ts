// Real-time crypto WebSocket streams (public, no key). Returns unsubscribe,
// or null when the exchange has no usable public WS - caller polls 1s.
// Accuracy: only that exchange's own stream, errors close silently to polling.
import type{Bar}from './exchanges';
type Cb=(b:Bar)=>void;
const IV:Record<string,string>={'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1d'};
function ws(url:string,onMsg:(j:any)=>void,onOpen?:(s:WebSocket)=>void){
 let sock:WebSocket|null=null,dead=false;
 try{sock=new WebSocket(url)}catch{return null}
 sock.onopen=()=>onOpen?.(sock!);
 sock.onmessage=e=>{try{onMsg(JSON.parse(e.data))}catch{/* ping/binary */}};
 sock.onerror=()=>{try{sock?.close()}catch{/* noop */}};
 return()=>{dead=true;try{sock?.close()}catch{/* noop */}void dead}}
export function streamBars(prefix:string,coin:string,quote:string,res:string,cb:Cb):(()=>void)|null{
 const iv=IV[res];
 switch(prefix){
 case 'BINANCE':return ws(`wss://stream.binance.com:9443/ws/${coin.toLowerCase()}${quote.toLowerCase()}@kline_${iv}`,
  j=>{const k=j.k;if(k)cb({time:k.t,open:+k.o,high:+k.h,low:+k.l,close:+k.c,volume:+k.v})});
 case 'BYBIT':{const m:Record<string,string>={'1':'1','5':'5','15':'15','60':'60','240':'240','1D':'D'};
  return ws('wss://stream.bybit.com/v5/public/spot',
   j=>{const d=j.data?.[0];if(d)cb({time:+d.start,open:+d.open,high:+d.high,low:+d.low,close:+d.close,volume:+d.volume})},
   s=>s.send(JSON.stringify({op:'subscribe',args:[`kline.${m[res]}.${coin}${quote}`]})))}
 case 'OKX':{const m:Record<string,string>={'1':'candle1m','5':'candle5m','15':'candle15m','60':'candle1H','240':'candle4H','1D':'candle1Dutc'};
  return ws('wss://ws.okx.com:8443/ws/v5/public',
   j=>{const d=j.data?.[0];if(d)cb({time:+d[0],open:+d[1],high:+d[2],low:+d[3],close:+d[4],volume:+d[5]})},
   s=>s.send(JSON.stringify({op:'subscribe',args:[{channel:m[res],instId:`${coin}-${quote}`}]})))}
 case 'KRAKEN':{const m:Record<string,number>={'1':1,'5':5,'15':15,'60':60,'240':240,'1D':1440};
  const pair=(coin==='BTC'?'XBT':coin)+'/'+quote;
  return ws('wss://ws.kraken.com',
   j=>{if(Array.isArray(j)&&j[2]==='ohlc-'+m[res]){const d=j[1];
     cb({time:+d[1]*1000,open:+d[2],high:+d[3],low:+d[4],close:+d[5],volume:+d[7]})}},
   s=>s.send(JSON.stringify({event:'subscribe',pair:[pair],subscription:{name:'ohlc',interval:m[res]}})))}
 case 'GATEIO':return ws('wss://api.gateio.ws/ws/v4/',
  j=>{const d=j.result;if(d&&j.channel==='spot.candlesticks')
    cb({time:+d.t*1000,open:+d.o,high:+d.h,low:+d.l,close:+d.c,volume:+d.v})},
  s=>s.send(JSON.stringify({time:Math.floor(Date.now()/1000),channel:'spot.candlesticks',
    event:'subscribe',payload:[iv,`${coin}_${quote}`]})));
 case 'BITGET':{const m:Record<string,string>={'1':'candle1m','5':'candle5m','15':'candle15m','60':'candle1H','240':'candle4H','1D':'candle1D'};
  return ws('wss://ws.bitget.com/v2/ws/public',
   j=>{const d=j.data?.[0];if(d)cb({time:+d[0],open:+d[1],high:+d[2],low:+d[3],close:+d[4],volume:+d[5]})},
   s=>s.send(JSON.stringify({op:'subscribe',args:[{instType:'SPOT',channel:m[res],instId:`${coin}${quote}`}]})))}
 case 'KUCOIN':{let unsub:(()=>void)|null=null,dead=false;
  fetch('https://api.kucoin.com/api/v1/bullet-public',{method:'POST'})
   .then(r=>r.json()).then(j=>{if(dead)return;const srv=j.data.instanceServers[0];
    unsub=ws(`${srv.endpoint}?token=${j.data.token}`,
     m=>{const d=m.data;if(d&&m.subject==='trade.candles.update'){const c=d.candles;
       // [time(s), open, close, high, low, volume, turnover]
       cb({time:+c[0]*1000,open:+c[1],high:+c[3],low:+c[4],close:+c[2],volume:+c[5]})}},
     s=>s.send(JSON.stringify({id:Date.now(),type:'subscribe',
       topic:`/market/candles:${coin}-${quote}_${iv==='1h'?'1hour':iv==='4h'?'4hour':iv==='1d'?'1day':iv.replace('m','min')}`,
       privateChannel:false,response:true})))})
   .catch(()=>{/* caller also polls */});
  return()=>{dead=true;unsub?.()}}
 default:return null}}
export const WS_EXCHANGES=['BINANCE','BYBIT','OKX','KUCOIN','KRAKEN','GATEIO','BITGET'];
