// Crypto exchange adapters: one per exchange, public klines only.
// Accuracy rule: a failed exchange throws - never another exchange's bars.
export interface Bar{time:number;open:number;high:number;low:number;close:number;volume:number}
export const COINS=['BTC','ETH','SOL','XRP','DOGE','ADA','LTC','BNB','AVAX','LINK','DOT','MATIC','NEAR','UNI','ATOM','XLM','ETC','FIL','ARB','OP','INJ','SUI','PEPE','SHIB','TRX','BCH'];
export interface ExchangeDef{prefix:string;name:string;quote:string}
export const EXCHANGES:ExchangeDef[]=[
 {prefix:'BINANCE',name:'Binance',quote:'USDT'},{prefix:'BYBIT',name:'Bybit',quote:'USDT'},
 {prefix:'OKX',name:'OKX',quote:'USDT'},{prefix:'KUCOIN',name:'KuCoin',quote:'USDT'},
 {prefix:'COINBASE',name:'Coinbase',quote:'USD'},{prefix:'KRAKEN',name:'Kraken',quote:'USD'},
 {prefix:'BITSTAMP',name:'Bitstamp',quote:'USD'},{prefix:'GATEIO',name:'Gate.io',quote:'USDT'},
 {prefix:'MEXC',name:'MEXC',quote:'USDT'},{prefix:'BITGET',name:'Bitget',quote:'USDT'},
 {prefix:'HTX',name:'HTX',quote:'USDT'},{prefix:'BINGX',name:'BingX',quote:'USDT'},
 {prefix:'CRYPTOCOM',name:'Crypto.com',quote:'USDT'},{prefix:'BITFINEX',name:'Bitfinex',quote:'USD'},
 {prefix:'GEMINI',name:'Gemini',quote:'USD'},{prefix:'UPBIT',name:'Upbit',quote:'KRW'}];
const M:Record<string,Record<string,string>>={
 bin:{'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1d'},
 bybit:{'1':'1','5':'5','15':'15','60':'60','240':'240','1D':'D'},
 okx:{'1':'1m','5':'5m','15':'15m','60':'1H','240':'4H','1D':'1Dutc'},
 kucoin:{'1':'1min','5':'5min','15':'15min','60':'1hour','240':'4hour','1D':'1day'},
 kraken:{'1':'1','5':'5','15':'15','60':'60','240':'240','1D':'1440'},
 gate:{'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1d'},
 bitget:{'1':'1min','5':'5min','15':'15min','60':'1h','240':'4h','1D':'1day'},
 htx:{'1':'1min','5':'5min','15':'15min','60':'60min','240':'4hour','1D':'1day'},
 bitfinex:{'1':'1m','5':'5m','15':'15m','60':'1h','240':'4h','1D':'1D'},
 gemini:{'1':'1m','5':'5m','15':'15m','60':'1hr','240':'6hr','1D':'1day'},
 upbit:{'1':'1','5':'5','15':'15','60':'60','240':'240'}};
const SEC:Record<string,number>={'1':60,'5':300,'15':900,'60':3600,'240':14400,'1D':86400};
async function get(url:string){const r=await fetch(url);if(!r.ok)throw new Error(r.status+' '+url.split('?')[0]);return r.json()}
type Row=(string|number)[];
const bar=(t:number,o:number,h:number,l:number,c:number,v=0):Bar=>({time:t,open:o,high:h,low:l,close:c,volume:v});
export function cleanBars(bars:Bar[]):Bar[]{const seen=new Map<number,Bar>();
 for(const b of bars)if(isFinite(b.open)&&isFinite(b.close)&&b.time>0)seen.set(b.time,b);
 return[...seen.values()].sort((a,b)=>a.time-b.time)}
function fold(bars:Bar[],n:number,resSec:number):Bar[]{const out:Bar[]=[];
 for(const b of bars){const t=Math.floor(b.time/1000/(resSec))*resSec*1000;const last=out[out.length-1];
  if(last&&last.time===t){last.high=Math.max(last.high,b.high);last.low=Math.min(last.low,b.low);last.close=b.close;last.volume+=b.volume}
  else out.push({...b,time:t})}void n;return out}
// coin = base like BTC, quote from symbol suffix
export async function exchangeBars(prefix:string,coin:string,quote:string,res:string,count:number):Promise<Bar[]>{
 const lim=Math.min(1000,Math.max(count,300));const q=quote||'USDT';let bars:Bar[]=[];
 switch(prefix){
 case 'BINANCE':case 'MEXC':{const host=prefix==='BINANCE'?'api.binance.com':'api.mexc.com';
  const j=await get(`https://${host}/api/v3/klines?symbol=${coin}${q}&interval=${M.bin[res]}&limit=${lim}`) as Row[];
  bars=j.map(k=>bar(+k[0],+k[1],+k[2],+k[3],+k[4],+k[5]));break}
 case 'BYBIT':{const j=await get(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${coin}${q}&interval=${M.bybit[res]}&limit=${Math.min(lim,1000)}`);
  if(j.retCode!==0)throw new Error('Bybit '+j.retMsg);
  bars=(j.result.list as Row[]).map(k=>bar(+k[0],+k[1],+k[2],+k[3],+k[4],+k[5]));break}
 case 'OKX':{const j=await get(`https://www.okx.com/api/v5/market/candles?instId=${coin}-${q}&bar=${M.okx[res]}&limit=${Math.min(lim,300)}`);
  if(j.code!=='0')throw new Error('OKX '+j.msg);
  bars=(j.data as Row[]).map(k=>bar(+k[0],+k[1],+k[2],+k[3],+k[4],+k[5]));break}
 case 'KUCOIN':{const j=await get(`https://api.kucoin.com/api/v1/market/candles?type=${M.kucoin[res]}&symbol=${coin}-${q}`);
  if(j.code!=='200000')throw new Error('KuCoin '+j.msg);
  // [time(s), open, close, high, low, volume, turnover]
  bars=(j.data as Row[]).map(k=>bar(+k[0]*1000,+k[1],+k[3],+k[4],+k[2],+k[5]));break}
 case 'COINBASE':{const gran=res==='240'?3600:SEC[res];
  const j=await get(`https://api.exchange.coinbase.com/products/${coin}-${q}/candles?granularity=${gran}`) as Row[];
  // [time(s), low, high, open, close, volume]
  bars=j.map(k=>bar(+k[0]*1000,+k[3],+k[2],+k[1],+k[4],+k[5]));
  if(res==='240')bars=fold(cleanBars(bars),4,14400);break}
 case 'KRAKEN':{const base=coin==='BTC'?'XBT':coin;
  const j=await get(`https://api.kraken.com/0/public/OHLC?pair=${base}${q}&interval=${M.kraken[res]}`);
  if(j.error?.length)throw new Error('Kraken '+j.error.join(','));
  const key=Object.keys(j.result).find(k=>k!=='last')!;
  bars=(j.result[key] as Row[]).map(k=>bar(+k[0]*1000,+k[1],+k[2],+k[3],+k[4],+k[6]));break}
 case 'BITSTAMP':{const j=await get(`https://www.bitstamp.net/api/v2/ohlc/${coin.toLowerCase()}${q.toLowerCase()}/?step=${SEC[res]}&limit=${Math.min(lim,1000)}`);
  bars=j.data.ohlc.map((k:Record<string,string>)=>bar(+k.timestamp*1000,+k.open,+k.high,+k.low,+k.close,+k.volume));break}
 case 'GATEIO':{const j=await get(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${coin}_${q}&interval=${M.gate[res]}&limit=${Math.min(lim,1000)}`) as Row[];
  // [time(s), quoteVol, close, high, low, open, baseVol]
  bars=j.map(k=>bar(+k[0]*1000,+k[5],+k[3],+k[4],+k[2],+k[6]));break}
 case 'BITGET':{const j=await get(`https://api.bitget.com/api/v2/spot/market/candles?symbol=${coin}${q}&granularity=${M.bitget[res]}&limit=${Math.min(lim,1000)}`);
  if(j.code!=='00000')throw new Error('Bitget '+j.msg);
  bars=(j.data as Row[]).map(k=>bar(+k[0],+k[1],+k[2],+k[3],+k[4],+k[5]));break}
 case 'HTX':{const j=await get(`https://api.huobi.pro/market/history/kline?symbol=${coin.toLowerCase()}${q.toLowerCase()}&period=${M.htx[res]}&size=${Math.min(lim,2000)}`);
  if(j.status!=='ok')throw new Error('HTX '+j['err-msg']);
  bars=j.data.map((k:Record<string,number>)=>bar(k.id*1000,k.open,k.high,k.low,k.close,k.amount));break}
 case 'BINGX':{const j=await get(`https://open-api.bingx.com/openApi/spot/v1/market/kline?symbol=${coin}-${q}&interval=${M.bin[res]}&limit=${Math.min(lim,1000)}`);
  if(j.code!==0)throw new Error('BingX '+j.msg);
  bars=(j.data as Row[]).map(k=>bar(+k[0],+k[1],+k[2],+k[3],+k[4],+k[5]));break}
 case 'CRYPTOCOM':{const j=await get(`https://api.crypto.com/exchange/v1/public/get-candlestick?instrument_name=${coin}_${q}&timeframe=${M.bin[res]}&count=${Math.min(lim,300)}`);
  if(j.code!==0)throw new Error('Crypto.com '+j.code);
  bars=j.result.data.map((k:Record<string,string|number>)=>bar(+k.t,+k.o,+k.h,+k.l,+k.c,+k.v));break}
 case 'BITFINEX':{const j=await get(`https://api-pub.bitfinex.com/v2/candles/trade:${M.bitfinex[res]}:t${coin}${q}/hist?limit=${Math.min(lim,10000)}`) as Row[];
  // [mts, open, close, high, low, volume]
  bars=j.map(k=>bar(+k[0],+k[1],+k[3],+k[4],+k[2],+k[5]));break}
 case 'GEMINI':{const j=await get(`https://api.gemini.com/v2/candles/${coin.toLowerCase()}${q.toLowerCase()}/${M.gemini[res]}`) as Row[];
  bars=j.map(k=>bar(+k[0],+k[1],+k[2],+k[3],+k[4],+k[5]));
  if(res==='240')bars=fold(cleanBars(bars),0,14400);break}
 case 'UPBIT':{const url=res==='1D'
   ?`https://api.upbit.com/v1/candles/days?market=${q}-${coin}&count=${Math.min(lim,200)}`
   :`https://api.upbit.com/v1/candles/minutes/${M.upbit[res]}?market=${q}-${coin}&count=${Math.min(lim,200)}`;
  const j=await get(url) as Record<string,number|string>[];
  bars=j.map(k=>bar(Date.parse(k.candle_date_time_utc+'Z'),+k.opening_price,+k.high_price,+k.low_price,+k.trade_price,+k.candle_acc_trade_volume));break}
 default:throw new Error('unknown exchange '+prefix)}
 bars=cleanBars(bars);
 if(!bars.length)throw new Error(prefix+' no data for '+coin+q);
 return bars}
export function parseCrypto(sym:string):{coin:string;quote:string}|null{
 for(const q of['USDT','USDC','USD','KRW','BTC','ETH'])if(sym.endsWith(q)&&sym.length>q.length)
  return{coin:sym.slice(0,-q.length),quote:q};
 return null}
