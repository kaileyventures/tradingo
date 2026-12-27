import{useEffect,useRef,useState}from 'react';
import type{Candle}from '../data/types';import{fmt,TF_SEC}from '../data/symbols';
import type{Drawing,Tool}from '../drawing/types';import{FIB_LEVELS}from '../drawing/tools';
import{ema,rsi,ictZones,KILLZONES,nyHour}from '../indicators/calc';
import type{ChartSettings}from '../settings/store';
export interface IndState{ema:boolean;rsi:boolean;ict:boolean;kz:boolean}
interface Props{candles:Candle[];symbol:string;tf:string;tool:Tool;drawings:Drawing[];setDrawings:(d:Drawing[])=>void;
 settings:ChartSettings;ind:IndState;onHover:(c:Candle|null)=>void}
export default function ChartCanvas(p:Props){
 const ref=useRef<HTMLCanvasElement>(null);const wrap=useRef<HTMLDivElement>(null);
 const view=useRef({end:0,span:120,pscale:1,poff:0});const drag=useRef<null|{x:number;y:number;mode:string;start?:[number,number]}>(null);
 const[hover,setHover]=useState<[number,number]|null>(null);const[draft,setDraft]=useState<Drawing|null>(null);
 const[,tick]=useState(0);const pointers=useRef(new Map<number,[number,number]>());const pinch=useRef({dx:0,dy:0});
 useEffect(()=>{view.current.end=p.candles.length;tick(x=>x+1)},[p.symbol,p.tf,p.candles.length]);
 useEffect(()=>{const id=setInterval(()=>tick(x=>x+1),1000);return()=>clearInterval(id)},[]);
 useEffect(()=>{draw()});
 function geom(){const el=ref.current!,w=el.clientWidth,h=el.clientHeight;const axis=74,bottom=26;
  const end=Math.min(view.current.end||p.candles.length,p.candles.length+20);
  const start=Math.max(0,end-view.current.span);const vis=p.candles.slice(start,Math.min(end,p.candles.length));
  let hi=Math.max(...vis.map(c=>c.h)),lo=Math.min(...vis.map(c=>c.l));const pad=(hi-lo)*0.08||1;hi+=pad;lo-=pad;const mid=(hi+lo)/2+view.current.poff,rng=(hi-lo)/view.current.pscale;hi=mid+rng/2;lo=mid-rng/2;
  const plotW=w-axis,plotH=h-bottom-(p.ind.rsi?70:0);
  const X=(i:number)=>(i-start+0.5)/view.current.span*plotW;
  const Y=(v:number)=>plotH-(v-lo)/(hi-lo)*plotH;
  const invX=(x:number)=>start+x/plotW*view.current.span;
  const invY=(y:number)=>lo+(plotH-y)/plotH*(hi-lo);
  return{w,h,axis,bottom,start,end,vis,hi,lo,plotW,plotH,X,Y,invX,invY}}
 function draw(){const el=ref.current;if(!el||!p.candles.length)return;
  const dpr=devicePixelRatio||1;const W=el.clientWidth,H=el.clientHeight;
  if(el.width!==W*dpr){el.width=W*dpr;el.height=H*dpr}
  const g=el.getContext('2d')!;g.setTransform(dpr,0,0,dpr,0,0);
  const{w,h,start,vis,hi,lo,plotW,plotH,X,Y}=geom();
  g.fillStyle=p.settings.bg;g.fillRect(0,0,w,h);
  if(p.ind.kz)for(const kz of KILLZONES){g.fillStyle=kz.color+'0a';
   vis.forEach((c,i)=>{const hr=nyHour(c.t);if(hr>=kz.start&&hr<kz.end)g.fillRect(X(start+i)-plotW/view.current.span/2,0,plotW/view.current.span,plotH)})}
  g.font='11px Inter,system-ui';g.textBaseline='middle';
  for(let i=0;i<=6;i++){const v=lo+(hi-lo)*i/6,y=Y(v);
   if(p.settings.grid){g.strokeStyle='#1e263d';g.beginPath();g.moveTo(0,y);g.lineTo(plotW,y);g.stroke()}
   g.fillStyle='#98a3b3';g.fillText(fmt(v),plotW+8,Math.max(9,Math.min(plotH-9,y)))}
  const step=Math.max(1,Math.floor(view.current.span/Math.max(3,plotW/150)));
  vis.forEach((c,i)=>{if(i%step)return;const d=new Date(c.t*1000);
   g.fillStyle='#98a3b3';g.fillText(d.toLocaleString('en-GB',{timeZone:p.settings.timezone,day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}),X(start+i)-24,h-12)});
  if(p.ind.ict)for(const z of ictZones(p.candles)){g.fillStyle=z.color+'22';g.strokeStyle=z.color+'88';
   const x1=X(z.from),x2=X(p.candles.length+8);g.fillRect(x1,Y(z.hi),x2-x1,Y(z.lo)-Y(z.hi));
   g.strokeRect(x1,Y(z.hi),x2-x1,Y(z.lo)-Y(z.hi));g.fillStyle=z.color;g.fillText(z.kind,x2-38,(Y(z.hi)+Y(z.lo))/2)}
  const bw=Math.max(1,plotW/view.current.span*0.65);
  vis.forEach((c,i)=>{const x=X(start+i),col=c.c>=c.o?p.settings.up:p.settings.down;
   g.strokeStyle=col;g.beginPath();g.moveTo(x,Y(c.h));g.lineTo(x,Y(c.l));g.stroke();
   g.fillStyle=col;const y1=Y(Math.max(c.o,c.c)),y2=Y(Math.min(c.o,c.c));g.fillRect(x-bw/2,y1,bw,Math.max(1,y2-y1))});
  if(p.ind.ema)[9,21,50].forEach((n,idx)=>{const e=ema(p.candles,n);g.strokeStyle=['#26c6da','#ffa726','#ab47bc'][idx];
   g.beginPath();vis.forEach((c,i)=>{const x=X(start+i),y=Y(e[start+i]);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()});
  const all=draft?[...p.drawings,draft]:p.drawings;
  for(const d of all)drawShape(g,d,X,Y,plotW);
  const last=p.candles[p.candles.length-1];const ly=Y(last.c);
  g.strokeStyle=last.c>=last.o?p.settings.up:p.settings.down;g.setLineDash([4,4]);
  g.beginPath();g.moveTo(0,ly);g.lineTo(plotW,ly);g.stroke();g.setLineDash([]);
  g.fillStyle=last.c>=last.o?p.settings.up:p.settings.down;g.fillRect(plotW+2,ly-11,70,22);
  g.fillStyle='#08130c';g.font='bold 11px Inter,system-ui';g.fillText(fmt(last.c),plotW+7,ly);
  if(p.settings.timer){const remain=TF_SEC[p.tf]-(Math.floor(Date.now()/1000)%TF_SEC[p.tf]);
   const mm=String(Math.floor(remain/60)).padStart(2,'0'),ss=String(remain%60).padStart(2,'0');
   g.fillStyle='#1e263d';g.fillRect(plotW+2,ly+12,70,18);g.fillStyle='#edf1f5';g.fillText(mm+':'+ss,plotW+20,ly+21)}
  if(p.ind.rsi){const r=rsi(p.candles),top=plotH+8,rh=54;g.strokeStyle='#252e47';g.strokeRect(0,top,plotW,rh);
   g.fillStyle='#98a3b3';g.fillText('RSI 14',6,top+9);g.strokeStyle='#26c6da';g.beginPath();
   vis.forEach((c,i)=>{const x=X(start+i),y=top+rh-r[start+i]/100*rh;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()}
  if(hover){g.strokeStyle='#3a4c78';g.setLineDash([4,4]);g.beginPath();
   g.moveTo(hover[0],0);g.lineTo(hover[0],plotH);g.moveTo(0,hover[1]);g.lineTo(plotW,hover[1]);g.stroke();g.setLineDash([])}}
 function drawShape(g:CanvasRenderingContext2D,d:Drawing,X:(i:number)=>number,Y:(v:number)=>number,plotW:number){
  g.strokeStyle=d.color;g.fillStyle=d.color;g.lineWidth=1.5;g.font='12px Inter,system-ui';
  const x1=X(d.x1),y1=Y(d.y1),x2=X(d.x2),y2=Y(d.y2);
  if(d.tool==='trendline'){g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
  else if(d.tool==='horizontal'){g.beginPath();g.moveTo(0,y1);g.lineTo(plotW,y1);g.stroke();g.fillText(fmt(d.y1),plotW-64,y1-9)}
  else if(d.tool==='rectangle'){g.globalAlpha=.15;g.fillRect(x1,y1,x2-x1,y2-y1);g.globalAlpha=1;g.strokeRect(x1,y1,x2-x1,y2-y1)}
  else if(d.tool==='text'){g.fillText(d.text||'Text',x1,y1)}
  else if(d.tool==='fib'){for(const lv of FIB_LEVELS){const v=d.y1+(d.y2-d.y1)*lv,y=Y(v);
   g.strokeStyle=lv===0?'#26c6da':lv>1?'#ff5252':lv>=0.6&&lv<=0.8?'#42a5f5':'#98a3b3';
   g.beginPath();g.moveTo(Math.min(x1,x2),y);g.lineTo(Math.max(x1,x2),y);g.stroke();
   g.fillStyle=g.strokeStyle;g.fillText(lv+'  '+fmt(v),Math.max(x1,x2)+5,y)}}}
 function pos(e:React.PointerEvent):[number,number]{const r=ref.current!.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
 function snap(x:number,y:number):[number,number]{const{invX,invY,X,Y}=geom();let i=invX(x),v=invY(y);
  if(p.settings.magnet){const idx=Math.round(i);const c=p.candles[Math.max(0,Math.min(p.candles.length-1,idx))];
   if(c){const near=[c.o,c.h,c.l,c.c].sort((a,b)=>Math.abs(Y(a)-y)-Math.abs(Y(b)-y))[0];
    if(Math.abs(Y(near)-y)<14){v=near;i=idx}}}
  return[i,v]}
 return <div className="chartwrap" ref={wrap}>
  <canvas ref={ref} style={{cursor:p.tool==='cursor'?'crosshair':'copy'}}
   onWheel={e=>{const[x]=pos(e as unknown as React.PointerEvent);const{plotW}=geom();if(x>plotW)view.current.pscale=Math.max(0.15,Math.min(8,view.current.pscale*(e.deltaY>0?0.9:1.11)));else view.current.span=Math.max(20,Math.min(400,view.current.span*(e.deltaY>0?1.12:0.89)));tick(x=>x+1)}}
   onDoubleClick={e=>{const[x]=pos(e as unknown as React.PointerEvent);const{plotW}=geom();if(x>plotW){view.current.pscale=1;view.current.poff=0;tick(v=>v+1)}}}
   onPointerDown={e=>{const[x,y]=pos(e);pointers.current.set(e.pointerId,[x,y]);if(pointers.current.size===2){const[a,b]=[...pointers.current.values()];pinch.current={dx:Math.abs(a[0]-b[0]),dy:Math.abs(a[1]-b[1])};drag.current=null;return}(e.target as Element).setPointerCapture(e.pointerId);
    if(p.tool==='cursor'){const{plotW}=geom();drag.current={x,y,mode:x>plotW?'pscale':'pan'}}
    else{const[i,v]=snap(x,y);
     if(p.tool==='text'){const t=prompt('Text likho');if(t)p.setDrawings([...p.drawings,{id:Date.now()+'',tool:'text',x1:i,y1:v,x2:i,y2:v,text:t,color:'#edf1f5'}])}
     else if(p.tool==='horizontal'){p.setDrawings([...p.drawings,{id:Date.now()+'',tool:'horizontal',x1:i,y1:v,x2:i,y2:v,color:'#26c6da'}])}
     else drag.current={x,y,mode:'draw',start:[i,v]}}}}
   onPointerMove={e=>{const[x,y]=pos(e);if(pointers.current.has(e.pointerId))pointers.current.set(e.pointerId,[x,y]);if(pointers.current.size===2){const[a,b]=[...pointers.current.values()];const dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);if(pinch.current.dx>8&&dx>8)view.current.span=Math.max(20,Math.min(400,view.current.span*pinch.current.dx/dx));if(pinch.current.dy>8&&dy>8)view.current.pscale=Math.max(0.15,Math.min(8,view.current.pscale*dy/pinch.current.dy));pinch.current={dx,dy};tick(v=>v+1);return}setHover([x,y]);const{invX}=geom();
    const idx=Math.floor(invX(x));p.onHover(p.candles[idx]||null);
    if(!drag.current)return;
    if(drag.current.mode==='pscale'){const dy=y-drag.current.y;view.current.pscale=Math.max(0.15,Math.min(8,view.current.pscale*Math.exp(-dy/160)));drag.current.y=y;tick(v=>v+1)}
    else if(drag.current.mode==='pan'){const dx=x-drag.current.x,dy=y-drag.current.y;const{plotW,plotH,hi,lo}=geom();
     view.current.end=Math.max(view.current.span,Math.min(p.candles.length+20,view.current.end-dx/plotW*view.current.span));
     view.current.poff+=dy/plotH*(hi-lo);drag.current.x=x;drag.current.y=y;tick(v=>v+1)}
    else if(drag.current.start){const[i,v]=snap(x,y);const[sx,sy]=drag.current.start;
     setDraft({id:'draft',tool:p.tool as Drawing['tool'],x1:sx,y1:sy,x2:i,y2:v,color:'#2ee66b'})}}}
   onPointerUp={e=>{pointers.current.delete(e.pointerId);pinch.current={dx:0,dy:0};if(draft&&draft.tool!=='text')p.setDrawings([...p.drawings,{...draft,id:Date.now()+''}]);
    setDraft(null);drag.current=null}}
   onPointerCancel={e=>{pointers.current.delete(e.pointerId);pinch.current={dx:0,dy:0};drag.current=null}} onPointerLeave={()=>{setHover(null);p.onHover(null)}}/>
 </div>}
