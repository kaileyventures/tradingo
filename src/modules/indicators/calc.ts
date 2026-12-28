import type{Bar}from '../feed/exchanges';
export interface Indicators{ema:boolean;rsi:boolean;ict:boolean;killzones:boolean;bosob?:boolean;volume?:boolean;macd?:boolean}
export function ema(bars:Bar[],n=20):(number|null)[]{const k=2/(n+1);let prev:number|null=null;
 return bars.map((b,i)=>{if(i<n-1)return null;prev=prev===null?bars.slice(0,n).reduce((s,x)=>s+x.close,0)/n:b.close*k+prev*(1-k);return prev})}
export function rsi(bars:Bar[],n=14):(number|null)[]{const out:(number|null)[]=bars.map(()=>null);
 if(bars.length<=n)return out;let g=0,l=0;
 for(let i=1;i<=n;i++){const d=bars[i].close-bars[i-1].close;if(d>0)g+=d;else l-=d}
 g/=n;l/=n;out[n]=l===0?100:100-100/(1+g/l);
 for(let i=n+1;i<bars.length;i++){const d=bars[i].close-bars[i-1].close;
  g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;out[i]=l===0?100:100-100/(1+g/l)}return out}
export interface Swing{idx:number;price:number;high:boolean;label:string}
export function swings(bars:Bar[]):Swing[]{const out:Swing[]=[];let lastH:number|null=null,lastL:number|null=null;
 for(let i=2;i<bars.length-2;i++){const b=bars[i];
  if(b.high>bars[i-1].high&&b.high>bars[i-2].high&&b.high>=bars[i+1].high&&b.high>=bars[i+2].high){
   out.push({idx:i,price:b.high,high:true,label:lastH===null?'H':b.high>lastH?'HH':'LH'});lastH=b.high}
  if(b.low<bars[i-1].low&&b.low<bars[i-2].low&&b.low<=bars[i+1].low&&b.low<=bars[i+2].low){
   out.push({idx:i,price:b.low,high:false,label:lastL===null?'L':b.low<lastL?'LL':'HL'});lastL=b.low}}
 return out.sort((a,b)=>a.idx-b.idx)}
export interface Zone{from:number;to:number;top:number;bottom:number;label:string;bull:boolean}
export function ictZones(bars:Bar[],extend=20,max=6):Zone[]{const zones:Zone[]=[];
 if(bars.length<3)return zones;
 const range=Math.max(...bars.map(b=>b.high))-Math.min(...bars.map(b=>b.low));
 const to=(i:number)=>Math.min(bars.length-1,i+extend);
 for(let i=2;i<bars.length;i++){const a=bars[i-2],b=bars[i-1],c=bars[i];
  if(c.low>a.high&&b.close>b.open&&b.high-b.low>range*0.03)
   zones.push({from:i-1,to:to(i),top:c.low,bottom:a.high,label:'FVG',bull:true});
  else if(c.high<a.low&&b.close<b.open&&b.high-b.low>range*0.03)
   zones.push({from:i-1,to:to(i),top:a.low,bottom:c.high,label:'FVG',bull:false});
  const disp=Math.abs(b.close-b.open)>range*0.06;
  if(disp&&b.close>b.open&&a.close<a.open)
   zones.push({from:i-2,to:to(i),top:Math.max(a.open,a.close),bottom:Math.min(a.open,a.close),label:'Bu-OB',bull:true});
  else if(disp&&b.close<b.open&&a.close>a.open)
   zones.push({from:i-2,to:to(i),top:Math.max(a.open,a.close),bottom:Math.min(a.open,a.close),label:'Be-OB',bull:false});
  // breaker: strong close through the prior 5-bar range, zone on last opposite candle
  if(i>=7){const prior=bars.slice(i-6,i-1);
   const pHi=Math.max(...prior.map(x=>x.high)),pLo=Math.min(...prior.map(x=>x.low));
   if(disp&&b.close>b.open&&b.close>pHi&&a.close<a.open)
    zones.push({from:i-2,to:to(i),top:Math.max(a.open,a.close),bottom:Math.min(a.open,a.close),label:'Bu-BB',bull:true});
   else if(disp&&b.close<b.open&&b.close<pLo&&a.close>a.open)
    zones.push({from:i-2,to:to(i),top:Math.max(a.open,a.close),bottom:Math.min(a.open,a.close),label:'Be-BB',bull:false})}}
 return zones.slice(-Math.max(1,max))}
export const KILLZONES:[string,number,number,string][]=[
 ['Asian',20,24,'rgba(120,90,200,'],['London',2,5,'rgba(38,198,218,'],
 ['NY AM',7,10,'rgba(15,163,92,'],['London Close',10,12,'rgba(240,180,40,'],
 ['NY PM',13.5,16,'rgba(233,30,99,']];
export function nyHour(t:number):number{const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date(t));
 const h=+p.find(x=>x.type==='hour')!.value%24,m=+p.find(x=>x.type==='minute')!.value;return h+m/60}
export function macd(bars:Bar[]){const fast=ema(bars,12),slow=ema(bars,26);
 const line=bars.map((_,i)=>fast[i]!==null&&slow[i]!==null?fast[i]!-slow[i]!:null);
 const vals=line.filter((v):v is number=>v!==null);
 const sigRaw=ema(vals.map(v=>({close:v}as Bar)),9);
 let j=-1;const signal=line.map(v=>v===null?null:sigRaw[++j]);
 const hist=line.map((v,i)=>v!==null&&signal[i]!==null?v-signal[i]!:null);
 return{line,signal,hist}}
