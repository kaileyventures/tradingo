import type{Bar}from '../feed/exchanges';
// BOS-OB: zigzag structure, BOS/CHoCH breaks and OB/BB zones.
// Same logic as the Pepe Lord bot indicator.
export interface BosBreak{kind:'BOS'|'CHoCH';dir:number;pivotIdx:number;price:number;barIdx:number}
export interface BosBox{name:string;dir:number;idx:number;top:number;bottom:number;end:number}
export function bosOb(bars:Bar[],zzLen=9,fib=0.1):{breaks:BosBreak[];boxes:BosBox[]}{
 const n=bars.length;let trend=1,market=1;
 const highs:[number,number][]=[],lows:[number,number][]=[];
 let lastL0:number|null=null,lastH0:number|null=null;
 let bosHighUsed:number|null=null,bosLowUsed:number|null=null;
 let lastUp=-1,lastDown=-1;
 const breaks:BosBreak[]=[];const raw:(BosBox&{spawn:number})[]=[];
 const lastOpposite=(start:number,end:number,wantDown:boolean)=>{
  let found:number|null=null;
  for(let k=Math.max(0,start);k<=Math.min(n-1,end);k++){
   const b=bars[k];
   if((wantDown&&b.open>b.close)||(!wantDown&&b.open<b.close))found=k}
  return found};
 for(let i=0;i<n;i++){
  const b=bars[i],win=bars.slice(Math.max(0,i-zzLen+1),i+1);
  const toUp=b.high>=Math.max(...win.map(x=>x.high));
  const toDown=b.low<=Math.min(...win.map(x=>x.low));
  const prevTrend=trend;
  if(trend===1&&toDown)trend=-1;else if(trend===-1&&toUp)trend=1;
  const lowFrom=Math.max(0,i-Math.max(1,i-lastUp)+1);
  let lowVal=Infinity,lowIdx=i;
  for(let k=lowFrom;k<=i;k++)if(bars[k].low<=lowVal){lowVal=bars[k].low;lowIdx=k}
  const highFrom=Math.max(0,i-Math.max(1,i-lastDown)+1);
  let highVal=-Infinity,highIdx=i;
  for(let k=highFrom;k<=i;k++)if(bars[k].high>=highVal){highVal=bars[k].high;highIdx=k}
  if(i>0){const prev=bars.slice(Math.max(0,i-zzLen),i);
   if(prev.length&&bars[i-1].high>=Math.max(...prev.map(x=>x.high)))lastUp=i-1;
   if(prev.length&&bars[i-1].low<=Math.min(...prev.map(x=>x.low)))lastDown=i-1}
  if(trend!==prevTrend){
   if(trend===1)lows.unshift([lowVal,lowIdx]);else highs.unshift([highVal,highIdx]);
   highs.length=Math.min(highs.length,5);lows.length=Math.min(lows.length,5)}
  if(highs.length<2||lows.length<2)continue;
  const[h0,h0i]=highs[0],[h1,h1i]=highs[1];
  const[l0,l0i]=lows[0],[l1,l1i]=lows[1];
  const prevMarket=market;
  if(l0!==lastL0&&h0!==lastH0){
   if(market===1&&l0<l1-Math.abs(h0-l1)*fib)market=-1;
   else if(market===-1&&h0>h1+Math.abs(h1-l0)*fib)market=1}
  if(market!==prevMarket){
   lastL0=l0;lastH0=h0;
   if(market===1){
    breaks.push({kind:'CHoCH',dir:1,pivotIdx:h1i,price:h1,barIdx:i});
    const ob=lastOpposite(h1i,l0i,true),bb=lastOpposite(l1i-zzLen,h1i,false);
    if(ob!==null)raw.push({name:'Bu-OB',dir:1,idx:ob,top:bars[ob].high,bottom:bars[ob].low,end:n-1,spawn:i});
    if(bb!==null)raw.push({name:l0<l1?'Bu-BB':'Bu-MB',dir:1,idx:bb,top:bars[bb].high,bottom:bars[bb].low,end:n-1,spawn:i});
   }else{
    breaks.push({kind:'CHoCH',dir:-1,pivotIdx:l1i,price:l1,barIdx:i});
    const ob=lastOpposite(l1i,h0i,false),bb=lastOpposite(h1i-zzLen,l1i,true);
    if(ob!==null)raw.push({name:'Be-OB',dir:-1,idx:ob,top:bars[ob].high,bottom:bars[ob].low,end:n-1,spawn:i});
    if(bb!==null)raw.push({name:h0>h1?'Be-BB':'Be-MB',dir:-1,idx:bb,top:bars[bb].high,bottom:bars[bb].low,end:n-1,spawn:i});
   }
  }else if(market===1&&b.close>h0&&h0!==bosHighUsed){
   bosHighUsed=h0;breaks.push({kind:'BOS',dir:1,pivotIdx:h0i,price:h0,barIdx:i});
  }else if(market===-1&&b.close<l0&&l0!==bosLowUsed){
   bosLowUsed=l0;breaks.push({kind:'BOS',dir:-1,pivotIdx:l0i,price:l0,barIdx:i});
  }
 }
 const boxes=raw.map(z=>{let end=n-1;
  for(let k=z.spawn+1;k<n;k++){
   if((z.dir>0&&bars[k].close<z.bottom)||(z.dir<0&&bars[k].close>z.top)){end=k;break}}
  return{name:z.name,dir:z.dir,idx:z.idx,top:z.top,bottom:z.bottom,end}});
 return{breaks,boxes}}
