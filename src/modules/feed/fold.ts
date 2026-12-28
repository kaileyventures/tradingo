// Generic timeframe folding: aggregate base candles into any resolution
// by timestamp bucket. Accurate OHLCV: open=first, high=max, low=min,
// close=last, volume=sum. Input deduped + ascending before folding.
import type{Bar}from './exchanges';
export const SECONDS_RESOLUTIONS=['1S','5S','10S','15S','30S','45S'];
export const RESOLUTIONS=[...SECONDS_RESOLUTIONS,'1','2','3','5','10','15','30','45','60','90','120','180','240','360','480','720','1D','1W','1M'];
export function isSecondsRes(res:string):boolean{return /^\d+S$/.test(res)}
export function resSeconds(res:string):number|null{
 const sm=/^(\d+)S$/.exec(res);if(sm)return parseInt(sm[1],10);
 const mins=resMinutes(res);return mins?mins*60:null}
export function resMinutes(res:string):number|null{
 const m=/^(\d+)(D|W)?$/.exec(res);if(!m)return null; // '1M'/'2M' calendar, no fixed minutes
 const n=parseInt(m[1],10);if(!isFinite(n)||n<=0)return null;
 return m[2]==='D'?n*1440:m[2]==='W'?n*10080:n}
// Parse user custom timeframe: 7s, 20s, 7m, 25m, 2h, 5h, 3d, 2w, 2mo -> resolution string
export function parseCustomTf(input:string):string|null{
 const m=/^\s*(\d+)\s*(s|sec|m|min|h|hr|d|w|mo)?\s*$/i.exec(input);if(!m)return null;
 const n=parseInt(m[1],10),u=(m[2]||'m').toLowerCase();if(n<=0)return null;
 if(u==='s'||u==='sec')return n<=3600?n+'S':null;
 if(u==='m'||u==='min')return n<=10080?String(n):null;
 if(u==='h'||u==='hr')return n<=168?String(n*60):null;
 if(u==='d')return n<=30?(n===1?'1D':n+'D'):null;
 if(u==='w')return n<=52?(n===1?'1W':n+'W'):null;
 return n<=12?(n===1?'1M':n+'M'):null}
export function bucketStart(timeMs:number,res:string):number{
 const d=new Date(timeMs);
 const mm=/^(\d+)M$/.exec(res);
 if(mm){const n=+mm[1],tot=d.getUTCFullYear()*12+d.getUTCMonth();
  const start=Math.floor(tot/n)*n;
  return Date.UTC(Math.floor(start/12),start%12,1)}
 const wm=/^(\d+)W$/.exec(res);
 if(wm){const n=+wm[1];const day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
  const dow=(new Date(day).getUTCDay()+6)%7; // Monday = 0
  const monday=day-dow*86400000,anchor=4*86400000; // first Monday after epoch
  return anchor+Math.floor((monday-anchor)/(n*7*86400000))*n*7*86400000}
 const sm=/^(\d+)S$/.exec(res);
 if(sm){const span=+sm[1]*1000;return Math.floor(timeMs/span)*span}
 const mins=resMinutes(res);if(!mins)return timeMs;
 const span=mins*60000;return Math.floor(timeMs/span)*span}
export function foldBars(bars:Bar[],res:string):Bar[]{
 const seen=new Map<number,Bar>();
 for(const b of bars)if(isFinite(b.open)&&isFinite(b.close)&&b.time>0)seen.set(b.time,b);
 const sorted=[...seen.values()].sort((a,b)=>a.time-b.time);
 const out:Bar[]=[];
 for(const b of sorted){const t=bucketStart(b.time,res);const last=out[out.length-1];
  if(last&&last.time===t){last.high=Math.max(last.high,b.high);
   last.low=Math.min(last.low,b.low);last.close=b.close;last.volume+=b.volume||0}
  else out.push({time:t,open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume||0})}
 return out}
// Largest native base (from candidates) that evenly divides the target,
// so history depth stays usable; falls back to 1m intraday / 1D for W-M.
export function baseFor(res:string,native:string[]):string{
 if(native.includes(res))return res;
 if(isSecondsRes(res)){const target=resSeconds(res)||1;
  const cands=native.filter(r=>isSecondsRes(r)&&(resSeconds(r)||0)<target&&target%(resSeconds(r)||1)===0)
   .sort((a,b)=>(resSeconds(b)||0)-(resSeconds(a)||0));
  return cands[0]||'1S'} // no native seconds base: caller live-builds, never folds 1m
 if(/M$/.test(res)||/W$/.test(res))return '1D';
 const target=resMinutes(res)||1;
 const cands=native.map(r=>({r,m:resMinutes(r)||0}))
  .filter(c=>c.m>0&&c.m<target&&target%c.m===0).sort((a,b)=>b.m-a.m);
 return cands[0]?.r||'1'}
export function baseCount(res:string,base:string,count:number):number{
 if(isSecondsRes(res)||isSecondsRes(base)){
  const t=resSeconds(res)||1,b=resSeconds(base)||1;return Math.ceil(count*t/b)}
 const wm=/^(\d+)W$/.exec(res);if(wm)return count*7*+wm[1];
 const mm=/^(\d+)M$/.exec(res);if(mm)return count*31*+mm[1];
 const t=resMinutes(res)||1,b=resMinutes(base)||1;
 return Math.ceil(count*t/b)}
