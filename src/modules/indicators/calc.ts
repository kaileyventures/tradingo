import type{Candle}from '../data/types';
export const ema=(cs:Candle[],n:number)=>{const k=2/(n+1);let e=cs[0]?.c||0;return cs.map(c=>e=c.c*k+e*(1-k))};
export const rsi=(cs:Candle[],n=14)=>cs.map((c,i)=>{if(i<n)return 50;let g=0,l=0;for(let j=i-n+1;j<=i;j++){const d=cs[j].c-cs[j-1].c;if(d>0)g+=d;else l-=d}return l===0?100:100-100/(1+g/l)});
export interface Zone{kind:string;from:number;lo:number;hi:number;color:string}
export function ictZones(cs:Candle[]):Zone[]{const zones:Zone[]=[];
 for(let i=3;i<cs.length-1;i++){const a=cs[i-1],b=cs[i];
  if(b.c>Math.max(...cs.slice(i-3,i).map(c=>c.h))&&a.c<a.o)zones.push({kind:'Bu-OB',from:i-1,lo:a.l,hi:a.h,color:'#2ee66b'});
  if(b.c<Math.min(...cs.slice(i-3,i).map(c=>c.l))&&a.c>a.o)zones.push({kind:'Be-OB',from:i-1,lo:a.l,hi:a.h,color:'#ff5252'});
  const p=cs[i-2],n=cs[i];if(n.l>p.h)zones.push({kind:'FVG',from:i-2,lo:p.h,hi:n.l,color:'#ffffff'});
  if(n.h<p.l)zones.push({kind:'FVG',from:i-2,lo:n.h,hi:p.l,color:'#ffffff'});}
 const unmit=zones.filter(z=>!cs.slice(z.from+2).some(c=>c.l<=z.hi&&c.h>=z.lo&&c.t>cs[z.from].t&&(z.kind==='FVG'?true:c.c>z.lo&&c.c<z.hi)));
 return unmit.slice(-8);}
export const KILLZONES=[{name:'Asian',start:20,end:24,color:'#26c6da'},{name:'London',start:2,end:5,color:'#ab47bc'},{name:'NY AM',start:7,end:10,color:'#2ee66b'},{name:'LDN Close',start:10,end:12,color:'#ffa726'},{name:'NY PM',start:13.5,end:16,color:'#ec407a'}];
export function nyHour(t:number){const d=new Date(new Date(t*1000).toLocaleString('en-US',{timeZone:'America/New_York'}));return d.getHours()+d.getMinutes()/60}
