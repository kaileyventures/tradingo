import{useEffect,useRef,useState}from 'react';
import type{Bar}from '../feed/exchanges';
import{THEMES,type ChartTheme}from './theme';
import{FIB,FIBEXT,TOOL_POINTS,type Drawing,type Pt,type Tool}from '../drawing/types';
import{ema,rsi,macd,swings,ictZones,nyHour,type Indicators}from '../indicators/calc';
import{bosOb}from '../indicators/bosOb';
import{hexA,inSession,type IctSettings,type KillzoneSettings}from '../indicators/settings';
import{resSeconds}from '../feed/fold';
interface Props{bars:Bar[];theme:ChartTheme;kind:'candles'|'line';res:string;tool:Tool;magnet:boolean;
 locked:boolean;hidden:boolean;
 drawings:Drawing[];onDraw:(d:Drawing)=>void;onErase:(id:string)=>void;onToolDone:()=>void;
 ind:Indicators;kz:KillzoneSettings;ict:IctSettings;log:boolean;span:number|null;autoKey:number;
 onHover:(b:Bar|null)=>void;status:string;onSettings:()=>void;
 style:{up:string;down:string;bg:string;grid:boolean;watermark:boolean;lastLine:boolean}}
// Tradingo mark drawn inside canvas (user SVG, viewBox -8 0 264 256)
const MARK=new Path2D('M238 52H192A116 116 0 0 0 76 168v68h58v-68a58 58 0 0 1 58-58h46V52z');
function drawMark(ctx:CanvasRenderingContext2D,x:number,y:number,size:number,dark:boolean){
 ctx.save();ctx.translate(x,y);ctx.scale(size/264,size/264);ctx.translate(8,0);
 ctx.globalAlpha=0.5;ctx.fillStyle=dark?'#ffffff':'#000000';
 ctx.fillRect(-2,54,90,54);ctx.fill(MARK);ctx.restore()}
const AXIS=64,TIMEH=26;
export function fmtPrice(p:number){return p>=1000?p.toLocaleString('en-US',{maximumFractionDigits:2}):
 p>=10?p.toFixed(2):p>=1?p.toFixed(4):p.toFixed(5)}
function fmtTime(t:number,res:string){const d=new Date(t);
 if(res.endsWith('S')||res==='1'||res==='2'||res==='3'||res==='5')
  return d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
 if(/D|W|M/.test(res))return d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'});
 return d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'})+' '+
  d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
export default function ChartCanvas(p:Props){
 const ref=useRef<HTMLCanvasElement>(null);const wrap=useRef<HTMLDivElement>(null);
 const[view,setView]=useState({count:90,offset:0,scale:1,shift:0});
 const[hover,setHover]=useState<{x:number;y:number;bar:Bar}|null>(null);
 const[sel,setSel]=useState('');const[draft,setDraft]=useState<Pt[]>([]);const[brush,setBrush]=useState<Pt[]>([]);const[now,setNow]=useState(Date.now());
 const drag=useRef<{x:number;y:number;mode:string;view:typeof view;dist:number;priceDist:number}|null>(null);
 const pointers=useRef(new Map<number,{x:number;y:number}>());
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(id)},[]);
 useEffect(()=>{if(p.span)setView(v=>({...v,count:p.span!,offset:0}))},[p.span]);
 useEffect(()=>{setView(v=>({...v,scale:1,shift:0}))},[p.autoKey]);
 useEffect(()=>{setView(v=>({...v,offset:0}))},[p.res]);
 useEffect(()=>{setDraft([]);setBrush([])},[p.tool]);
 useEffect(()=>{const h=(e:KeyboardEvent)=>{
   if((e.key==='Delete'||e.key==='Backspace')&&sel){p.onErase(sel);setSel('')}
   if(e.key==='Escape'){setSel('');setDraft([]);p.onToolDone()}
   if(e.key==='+'||e.key==='=')setView(v=>({...v,count:Math.max(10,v.count*0.8)}));
   if(e.key==='-')setView(v=>({...v,count:Math.min(500,v.count*1.25)}));
   if(e.key==='ArrowLeft')setView(v=>({...v,offset:v.offset+5}));
   if(e.key==='ArrowRight')setView(v=>({...v,offset:Math.max(-v.count*0.3,v.offset-5)}))};
  window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[sel,p]);
 useEffect(()=>{const cv=ref.current,box=wrap.current;if(!cv||!box)return;
  const draw=()=>{const W=box.clientWidth,H=box.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
   cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
   const ctx=cv.getContext('2d')!;ctx.setTransform(dpr,0,0,dpr,0,0);
   const c={...THEMES[p.theme],up:p.style.up,down:p.style.down,upBorder:p.style.up,downBorder:p.style.down,bg:p.style.bg,grid:p.style.grid?THEMES[p.theme].grid:'transparent'};ctx.fillStyle=c.bg;ctx.fillRect(0,0,W,H);
   const plotW=W-AXIS,plotH=H-TIMEH-(p.ind.rsi?70:0)-(p.ind.macd?70:0);
   if(!p.bars.length){drawMark(ctx,14,plotH-44,30,p.theme==='dark');
    ctx.fillStyle=c.muted;ctx.font='14px system-ui';ctx.textAlign='center';
    ctx.fillText(p.status||'No data from this source',W/2,H/2);return}
   const pad=Math.max(4,view.count*0.08);
   const endF=p.bars.length-view.offset+pad,startF=endF-view.count;
   const start=Math.max(0,Math.floor(startF)),end=Math.min(p.bars.length,Math.ceil(endF));
   const vis=p.bars.slice(start,end);if(!vis.length)return;
   let hi=Math.max(...vis.map(b=>b.high)),lo=Math.min(...vis.map(b=>b.low));
   const mid=(hi+lo)/2,half=(hi-lo)/2/view.scale||1;hi=mid+half+view.shift;lo=mid-half+view.shift;
   const y=(price:number)=>{if(p.log&&price>0&&lo>0)return plotH-(Math.log(price)-Math.log(lo))/(Math.log(hi)-Math.log(lo))*plotH;
    return plotH-(price-lo)/(hi-lo)*plotH};
   const step=plotW/Math.max(view.count,1),x=(i:number)=>(i-startF+0.5)*step;
   // killzones behind candles: full height = low tint + name heading at top of the column,
   // session high-low = colour only between H/L with the name inside the box
   const kzHeadings:{name:string;color:string;x0:number;w:number}[]=[];
   if(p.ind.killzones){let cur='';let from=0;
    const flush=(to:number)=>{if(!cur)return;const seg=vis.slice(from,to);if(!seg.length)return;
     const kz=p.kz.sessions.find(k=>k.id===cur);if(!kz||!kz.show)return;
     const top=Math.max(...seg.map(b=>b.high)),bot=Math.min(...seg.map(b=>b.low));
     const x0=x(start+from)-step/2,w=step*(to-from);
     const yTop=y(top),yBot=y(bot);
     if(p.kz.colourMode==='full'){
      // ghat opacity: sirf tint, session opacity full column te zyada ho jandi
      ctx.fillStyle=hexA(kz.color,p.kz.tint);ctx.fillRect(x0,0,w,plotH);
      if(p.kz.names)kzHeadings.push({name:kz.name,color:kz.color,x0,w});
     }else{
      ctx.fillStyle=hexA(kz.color,kz.opacity*0.45+p.kz.tint);
      ctx.fillRect(x0,yTop,w,yBot-yTop);
      if(p.kz.names){ctx.fillStyle=hexA(kz.color,95);ctx.font='bold 10px system-ui';ctx.textAlign='left';
       ctx.fillText(kz.name,x0+4,yTop+13)}}
     ctx.strokeStyle=hexA(kz.color,kz.opacity);ctx.setLineDash([4,4]);
     ctx.beginPath();ctx.moveTo(x0,yTop);ctx.lineTo(x0+w,yTop);
     ctx.moveTo(x0,yBot);ctx.lineTo(x0+w,yBot);ctx.stroke();ctx.setLineDash([])};
    vis.forEach((b,i)=>{const h=nyHour(b.time);
     const z=p.kz.sessions.find(k=>k.show&&inSession(h,k))?.id||'';
     const gap=i>0&&b.time-vis[i-1].time>(resSeconds(p.res)||60)*2000;
     if(z!==cur||gap){flush(i);cur=z;from=i}});flush(vis.length)}
   // grid + axes
   ctx.font='11px system-ui';
   const rawStep=(hi-lo)/6,mag=Math.pow(10,Math.floor(Math.log10(rawStep||1)));
   const tickStep=[1,2,2.5,5,10].map(m=>m*mag).find(v=>v>=rawStep)||10*mag;
   for(let price=Math.ceil(lo/tickStep)*tickStep;price<=hi;price+=tickStep){const yy=y(price);
    ctx.strokeStyle=c.grid;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(plotW,yy);ctx.stroke();
    ctx.fillStyle=c.muted;ctx.textAlign='left';ctx.fillText(fmtPrice(price),plotW+6,yy+4)}
   const tickEvery=Math.max(1,Math.floor(vis.length/6));
   vis.forEach((b,i)=>{if(i%tickEvery)return;const xx=x(start+i);
    ctx.strokeStyle=c.grid;ctx.beginPath();ctx.moveTo(xx,0);ctx.lineTo(xx,plotH);ctx.stroke();
    ctx.fillStyle=c.muted;ctx.textAlign='center';ctx.fillText(fmtTime(b.time,p.res),xx,H-8)});
   ctx.strokeStyle=c.border;ctx.beginPath();ctx.moveTo(plotW,0);ctx.lineTo(plotW,H);ctx.stroke();
   ctx.beginPath();ctx.moveTo(0,plotH);ctx.lineTo(W,plotH);ctx.stroke();
   // ICT zones with saved per-zone styles
   if(p.ind.ict)for(const z of ictZones(p.bars,p.ict.extend,p.ict.max)){
    if(z.to<start||z.from>end)continue;
    const st=p.ict.zones.find(v=>v.label===z.label);if(!st||!st.show)continue;
    const x0=x(Math.max(z.from,start))-step/2;
    const w=step*(Math.min(z.to,end)-Math.max(z.from,start)+1);
    ctx.fillStyle=hexA(st.bg,st.bgOpacity);ctx.fillRect(x0,y(z.top),w,y(z.bottom)-y(z.top));
    if(st.outlineOpacity>0){ctx.strokeStyle=hexA(st.outline,st.outlineOpacity);
     ctx.strokeRect(x0,y(z.top),w,y(z.bottom)-y(z.top))}
    if(p.ict.labels){ctx.fillStyle=hexA(st.textColor,st.textOpacity);ctx.textAlign='left';
     ctx.font='bold '+st.textSize+'px system-ui';ctx.fillText(z.label,x0+3,y(z.top)+st.textSize+2)}}
   if(p.ind.volume){const vmax=Math.max(...vis.map(b=>b.volume||0),1);
    vis.forEach((b,i)=>{const xx=x(start+i),h=(b.volume||0)/vmax*plotH*0.18;
     ctx.fillStyle=b.close>=b.open?'rgba(38,198,218,0.35)':'rgba(233,30,99,0.35)';
     ctx.fillRect(xx-step*0.34,plotH-h,Math.max(1,step*0.68),h)})}
   // candles bot colours
   if(p.kind==='line'){ctx.strokeStyle=c.up;ctx.lineWidth=1.6;ctx.beginPath();
    vis.forEach((b,i)=>{const xx=x(start+i),yy=y(b.close);i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)});ctx.stroke()}
   else vis.forEach((b,i)=>{const xx=x(start+i),up=b.close>=b.open;
     ctx.strokeStyle=up?c.upBorder:c.downBorder;ctx.lineWidth=1;
     ctx.beginPath();ctx.moveTo(xx,y(b.high));ctx.lineTo(xx,y(b.low));ctx.stroke();
     const bw=Math.max(1,step*0.68),top=y(Math.max(b.open,b.close)),bot=y(Math.min(b.open,b.close));
     ctx.fillStyle=up?c.up:c.down;ctx.fillRect(xx-bw/2,top,bw,Math.max(1,bot-top));
     ctx.strokeRect(xx-bw/2,top,bw,Math.max(1,bot-top))});
   if(p.ind.ema){const e=ema(p.bars);ctx.strokeStyle='#f0b428';ctx.lineWidth=1.4;ctx.beginPath();let started=false;
    vis.forEach((b,i)=>{const v=e[start+i];if(v===null)return;const xx=x(start+i),yy=y(v);
     started?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);started=true});ctx.stroke()}
   if(p.ind.ict){const sw=swings(p.bars).filter(s=>s.idx>=start&&s.idx<end);
    ctx.strokeStyle='#3b82f6';ctx.lineWidth=1.2;ctx.beginPath();
    sw.forEach((s,i)=>{const xx=x(s.idx),yy=y(s.price);i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)});ctx.stroke();
    ctx.font='10px system-ui';ctx.textAlign='center';
    for(const s of sw){ctx.fillStyle=s.high?c.down:c.up;
     ctx.fillText(s.label,x(s.idx),y(s.price)+(s.high?-6:14))}}
   if(p.ind.bosob){const{breaks,boxes}=bosOb(p.bars);
    for(const z of boxes.slice(-8)){
     if(z.end<start||z.idx>end)continue;
     const col=z.dir>0?'76,175,80':'244,67,54';
     const x0=x(Math.max(z.idx,start))-step/2;
     const x1=x(Math.min(z.end>=p.bars.length-1?z.end+15:z.end,end))+step/2;
     ctx.fillStyle=`rgba(${col},0.2)`;ctx.fillRect(x0,y(z.top),x1-x0,y(z.bottom)-y(z.top));
     ctx.strokeStyle=`rgba(${col},0.8)`;ctx.lineWidth=1;
     ctx.strokeRect(x0,y(z.top),x1-x0,y(z.bottom)-y(z.top));
     ctx.fillStyle=`rgb(${col})`;ctx.font='bold 11px system-ui';ctx.textAlign='right';
     ctx.fillText(z.name,x1-4,(y(z.top)+y(z.bottom))/2+4)}
    ctx.font='bold 11px system-ui';ctx.textAlign='center';
    for(const br of breaks.slice(-6)){
     if(br.barIdx<start||br.pivotIdx>end)continue;
     const col=br.kind==='BOS'?(br.dir>0?'#4caf50':'#f44336'):(br.dir>0?'#26c6da':'#ff9100');
     ctx.strokeStyle=col;ctx.lineWidth=1.6;ctx.beginPath();
     ctx.moveTo(x(br.pivotIdx),y(br.price));ctx.lineTo(x(br.barIdx),y(br.price));ctx.stroke();
     ctx.fillStyle=col;ctx.fillText(br.kind,(x(br.pivotIdx)+x(br.barIdx))/2,y(br.price)-6)}}
   // full-height killzone headings: session name at the top of its column, in the
   // session colour on a soft pill so it stays readable over grid and candles
   for(const h of kzHeadings){ctx.font='bold 11px system-ui';
    const tw=ctx.measureText(h.name).width,pw=tw+14,ph=18;
    const cx=Math.min(Math.max(h.x0+h.w/2,pw/2+2),plotW-pw/2-2),px0=cx-pw/2,py0=30;
    ctx.fillStyle=hexA(c.bg,78);
    ctx.beginPath();ctx.roundRect(px0,py0,pw,ph,9);ctx.fill();
    ctx.strokeStyle=hexA(h.color,55);ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle=hexA(h.color,95);ctx.textAlign='center';
    ctx.fillText(h.name,cx,py0+13)}
   // drawings (all tools)
   const resMs=(resSeconds(p.res)||0)*1000;
   const px=(pt:Pt)=>{if(resMs&&vis.length){
      const fi=start+(pt.time-vis[0].time)/resMs;return{x:x(fi),y:y(pt.price)}}
     const idx=p.bars.findIndex(b=>b.time>=pt.time);
     const i=idx<0?p.bars.length-1:idx;return{x:x(i),y:y(pt.price)}};
   const GOLD='#f0b428';
   const seg=(a:{x:number;y:number},b:{x:number;y:number})=>{
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
   const extend=(a:{x:number;y:number},b:{x:number;y:number},both:boolean)=>{
    const dx=b.x-a.x,dy=b.y-a.y;if(!dx&&!dy)return;
    const t1=both?-2000:0;
    seg({x:a.x+dx*t1/100,y:a.y+dy*t1/100},{x:a.x+dx*20,y:a.y+dy*20})};
   const handle=(q:{x:number;y:number})=>{ctx.fillStyle=c.bg;ctx.strokeStyle=GOLD;
    ctx.beginPath();ctx.arc(q.x,q.y,3.5,0,7);ctx.fill();ctx.stroke()};
   const drawOne=(d:Drawing)=>{const a=px(d.a),b=px(d.b),cc=d.c?px(d.c):null;
    ctx.lineWidth=d.id===sel?2.6:1.4;ctx.strokeStyle=GOLD;ctx.setLineDash([]);
    switch(d.tool){
     case 'trend':seg(a,b);break;
     case 'ray':extend(a,b,false);break;
     case 'extended':extend(a,b,true);break;
     case 'hline':ctx.setLineDash([6,4]);seg({x:0,y:a.y},{x:plotW,y:a.y});ctx.setLineDash([]);
      ctx.fillStyle=GOLD;ctx.textAlign='left';ctx.font='11px system-ui';
      ctx.fillText(fmtPrice(d.a.price),4,a.y-4);break;
     case 'vline':ctx.setLineDash([6,4]);seg({x:a.x,y:0},{x:a.x,y:plotH});ctx.setLineDash([]);
      ctx.fillStyle=GOLD;ctx.textAlign='left';ctx.font='10px system-ui';
      ctx.fillText(fmtTime(d.a.time,p.res),a.x+4,14);break;
     case 'channel':{if(!cc)break;const off={x:cc.x-a.x,y:cc.y-a.y};
      const a2={x:a.x+off.x,y:a.y+off.y},b2={x:b.x+off.x,y:b.y+off.y};
      ctx.fillStyle='rgba(240,180,40,0.08)';ctx.beginPath();
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(b2.x,b2.y);ctx.lineTo(a2.x,a2.y);
      ctx.closePath();ctx.fill();seg(a,b);seg(a2,b2);break}
     case 'rect':ctx.fillStyle='rgba(38,198,218,0.12)';ctx.strokeStyle=c.up;
      ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);break;
     case 'ellipse':ctx.fillStyle='rgba(38,198,218,0.12)';ctx.strokeStyle=c.up;
      ctx.beginPath();ctx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,7);
      ctx.fill();ctx.stroke();break;
     case 'triangle':if(!cc)break;ctx.fillStyle='rgba(38,198,218,0.12)';ctx.strokeStyle=c.up;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(cc.x,cc.y);
      ctx.closePath();ctx.fill();ctx.stroke();break;
     case 'arrow':{seg(a,b);const ang=Math.atan2(b.y-a.y,b.x-a.x);
      seg(b,{x:b.x-11*Math.cos(ang-0.42),y:b.y-11*Math.sin(ang-0.42)});
      seg(b,{x:b.x-11*Math.cos(ang+0.42),y:b.y-11*Math.sin(ang+0.42)});break}
     case 'text':ctx.fillStyle=c.text;ctx.font='13px system-ui';ctx.textAlign='left';
      ctx.fillText(d.text||'Text',a.x,a.y);break;
     case 'pricellabel':ctx.setLineDash([3,4]);seg(a,{x:plotW,y:a.y});ctx.setLineDash([]);
      ctx.fillStyle=GOLD;ctx.fillRect(plotW+1,a.y-10,AXIS-2,20);
      ctx.fillStyle='#111521';ctx.font='bold 11px system-ui';ctx.textAlign='center';
      ctx.fillText(fmtPrice(d.a.price),plotW+AXIS/2,a.y+4);handle(a);break;
     case 'measure':{const up=d.b.price>=d.a.price;
      ctx.fillStyle=up?'rgba(38,198,218,0.13)':'rgba(233,30,99,0.13)';
      ctx.strokeStyle=up?c.up:c.down;ctx.setLineDash([5,4]);
      ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
      ctx.setLineDash([]);const pct=d.a.price?(d.b.price-d.a.price)/d.a.price*100:0;
      const barsN=resMs?Math.abs(Math.round((d.b.time-d.a.time)/resMs)):0;
      ctx.fillStyle=up?c.up:c.down;ctx.font='bold 11px system-ui';ctx.textAlign='center';
      ctx.fillText((pct>=0?'+':'')+pct.toFixed(2)+'%  '+fmtPrice(d.b.price-d.a.price)+
       (barsN?'  '+barsN+' bars':''),(a.x+b.x)/2,Math.min(a.y,b.y)-6);break}
     case 'hray':seg(a,{x:plotW,y:a.y});ctx.fillStyle=GOLD;ctx.textAlign='left';
      ctx.font='11px system-ui';ctx.fillText(fmtPrice(d.a.price),a.x+4,a.y-4);break;
     case 'crossline':ctx.setLineDash([6,4]);seg({x:0,y:a.y},{x:plotW,y:a.y});
      seg({x:a.x,y:0},{x:a.x,y:plotH});ctx.setLineDash([]);break;
     case 'infoline':case 'trendangle':{seg(a,b);
      const pct=d.a.price?(d.b.price-d.a.price)/d.a.price*100:0;
      const ang=Math.atan2(a.y-b.y,b.x-a.x)*180/Math.PI;
      ctx.fillStyle=GOLD;ctx.font='11px system-ui';ctx.textAlign='left';
      ctx.fillText(fmtPrice(d.b.price-d.a.price)+' ('+pct.toFixed(2)+'%) '+ang.toFixed(1)+'°',
       (a.x+b.x)/2+6,(a.y+b.y)/2-6);break}
     case 'regression':case 'flattop':case 'disjoint':case 'fibchannel':{
      const off=cc?{x:cc.x-a.x,y:cc.y-a.y}:{x:0,y:40};
      const a2={x:a.x+off.x,y:a.y+off.y},b2={x:b.x+off.x,y:b.y+off.y};
      ctx.fillStyle='rgba(41,98,255,0.08)';ctx.beginPath();
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(b2.x,b2.y);ctx.lineTo(a2.x,a2.y);
      ctx.closePath();ctx.fill();seg(a,b);seg(a2,b2);
      if(d.tool==='regression')seg({x:(a.x+a2.x)/2,y:(a.y+a2.y)/2},{x:(b.x+b2.x)/2,y:(b.y+b2.y)/2});
      if(d.tool==='fibchannel')for(const f of[0.382,0.5,0.618])
       seg({x:a.x+off.x*f,y:a.y+off.y*f},{x:b.x+off.x*f,y:b.y+off.y*f});
      break}
     case 'fibtime':case 'cyclic':{const w=Math.abs(b.x-a.x)||40;
      ctx.strokeStyle='rgba(152,163,179,0.6)';
      for(let i=0;i<12;i++){const xx=a.x+w*[0,1,2,3,5,8,13,21,34][Math.min(i,8)]*(d.tool==='fibtime'?1:i/8+ (i?1:0));
       if(xx>plotW)break;seg({x:xx,y:0},{x:xx,y:plotH})}break}
     case 'fibfan':case 'gannfan':{const lv=d.tool==='fibfan'?[0.382,0.5,0.618,0.786]:[0.125,0.25,0.5,1,2,4,8];
      for(const f of lv)seg(a,{x:b.x,y:a.y+(b.y-a.y)*f});seg(a,b);break}
     case 'fibarc':case 'fibcircle':case 'timecycles':{
      const r=Math.hypot(b.x-a.x,b.y-a.y);
      for(const f of[0.382,0.5,0.618,1]){ctx.beginPath();
       ctx.arc(a.x,a.y,r*f,0,7);ctx.stroke()}break}
     case 'fibspiral':{ctx.beginPath();let r=2;
      for(let t=0;t<Math.PI*6;t+=0.15){const rr=r*Math.pow(1.618,t/(Math.PI/2));
       const xx=a.x+rr*Math.cos(t),yy=a.y+rr*Math.sin(t);
       t===0?ctx.moveTo(xx,yy):ctx.lineTo(xx,yy)}ctx.stroke();break}
     case 'fibwedge':{if(!cc)break;for(const f of[0,0.382,0.5,0.618,1]){
       const px2=b.x+(cc.x-b.x)*f,py2=b.y+(cc.y-b.y)*f;seg(a,{x:px2,y:py2})}break}
     case 'gannbox':case 'gannsquare':{ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
      for(let i=1;i<8;i++){seg({x:a.x+(b.x-a.x)*i/8,y:a.y},{x:a.x+(b.x-a.x)*i/8,y:b.y});
       seg({x:a.x,y:a.y+(b.y-a.y)*i/8},{x:b.x,y:a.y+(b.y-a.y)*i/8})}
      seg(a,b);seg({x:a.x,y:b.y},{x:b.x,y:a.y});break}
     case 'xabcd':case 'cypher':case 'headshoulders':case 'threedrives':case 'elliott':{
      const pts=[a,b,cc,d.d?px(d.d):null,d.e?px(d.e):null].filter(Boolean)as{x:number;y:number}[];
      ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();
      ctx.fillStyle=GOLD;ctx.font='bold 11px system-ui';ctx.textAlign='center';
      const names=d.tool==='elliott'?['0','1','2','3','4']:['X','A','B','C','D'];
      pts.forEach((q,i)=>ctx.fillText(names[i]||'',q.x,q.y-8));break}
     case 'abcd':case 'trianglepattern':{const pts=[a,b,cc].filter(Boolean)as{x:number;y:number}[];
      ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));
      if(d.tool==='trianglepattern')ctx.closePath();ctx.stroke();break}
     case 'sine':{ctx.beginPath();const amp=Math.abs(b.y-a.y)||30,w=Math.abs(b.x-a.x)||120;
      for(let xx=0;xx<=w*3;xx+=4){const yy=a.y+Math.sin(xx/w*Math.PI*2)*amp;
       xx===0?ctx.moveTo(a.x+xx,yy):ctx.lineTo(a.x+xx,yy)}ctx.stroke();break}
     case 'rotrect':case 'path':case 'polyline':{seg(a,b);if(cc)seg(b,cc);
      if(d.tool==='rotrect'&&cc){const off={x:cc.x-b.x,y:cc.y-b.y};
       seg(cc,{x:a.x+off.x,y:a.y+off.y});seg({x:a.x+off.x,y:a.y+off.y},a)}break}
     case 'circle':{const r=Math.hypot(b.x-a.x,b.y-a.y);ctx.beginPath();
      ctx.arc(a.x,a.y,r,0,7);ctx.fillStyle='rgba(38,198,218,0.10)';ctx.fill();ctx.stroke();break}
     case 'arc':case 'curve':case 'doublecurve':{ctx.beginPath();ctx.moveTo(a.x,a.y);
      if(cc)ctx.quadraticCurveTo(cc.x,cc.y,b.x,b.y);else ctx.lineTo(b.x,b.y);ctx.stroke();
      if(d.tool==='doublecurve'&&cc){ctx.beginPath();ctx.moveTo(b.x,b.y);
       ctx.quadraticCurveTo(cc.x,cc.y+40,b.x+Math.abs(b.x-a.x),b.y);ctx.stroke()}break}
     case 'arrowmarker':case 'arrowup':case 'arrowdown':{
      const up=d.tool!=='arrowdown';ctx.fillStyle=up?'#089981':'#f23645';
      ctx.beginPath();ctx.moveTo(a.x,a.y+(up?-12:12));
      ctx.lineTo(a.x-8,a.y+(up?6:-6));ctx.lineTo(a.x+8,a.y+(up?6:-6));
      ctx.closePath();ctx.fill();break}
     case 'note':case 'pricenote':case 'pin':case 'comment':case 'signpost':case 'flag':{
      ctx.fillStyle=GOLD;ctx.beginPath();ctx.arc(a.x,a.y,4,0,7);ctx.fill();
      seg(a,{x:a.x,y:a.y-26});ctx.fillRect(a.x,a.y-42,Math.max(34,(d.text||'Note').length*7),16);
      ctx.fillStyle='#111521';ctx.font='bold 11px system-ui';ctx.textAlign='left';
      ctx.fillText(d.text||'Note',a.x+5,a.y-30);break}
     case 'callout':{if(cc){seg(a,cc);ctx.fillStyle=GOLD;
       ctx.fillRect(cc.x,cc.y-18,Math.max(40,(d.text||'Text').length*7),18);
       ctx.fillStyle='#111521';ctx.font='bold 11px system-ui';ctx.textAlign='left';
       ctx.fillText(d.text||'Text',cc.x+5,cc.y-5)}break}
     case 'highlighter':{const pts=(d.pts||[d.a,d.b]).map(px);
      ctx.strokeStyle='rgba(255,235,59,0.45)';ctx.lineWidth=14;ctx.lineJoin='round';
      ctx.beginPath();pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();break}
     case 'longpos':case 'shortpos':{const tp=cc?cc.y:b.y;
      const entry=a.y,stop=b.y;
      ctx.fillStyle='rgba(8,153,129,0.18)';
      ctx.fillRect(a.x,Math.min(entry,tp),Math.abs(b.x-a.x)||160,Math.abs(tp-entry));
      ctx.fillStyle='rgba(242,54,69,0.18)';
      ctx.fillRect(a.x,Math.min(entry,stop),Math.abs(b.x-a.x)||160,Math.abs(stop-entry));
      seg(a,{x:a.x+(Math.abs(b.x-a.x)||160),y:entry});
      ctx.fillStyle=GOLD;ctx.font='bold 11px system-ui';ctx.textAlign='left';
      const risk=Math.abs(d.a.price-d.b.price);
      const reward=Math.abs((d.c?d.c.price:d.b.price)-d.a.price);
      ctx.fillText((d.tool==='longpos'?'Long ':'Short ')+fmtPrice(d.a.price)+
       '  R:R '+(risk?(reward/risk).toFixed(2):'-'),a.x+6,entry-6);break}
     case 'pricerange':case 'daterange':case 'datepricerange':{
      ctx.fillStyle='rgba(41,98,255,0.12)';
      ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
      ctx.fillStyle=GOLD;ctx.font='bold 11px system-ui';ctx.textAlign='left';
      const diff=d.b.price-d.a.price;
      const pct=d.a.price?diff/d.a.price*100:0;
      const bars=Math.round(Math.abs(d.b.time-d.a.time)/Math.max((resSeconds(p.res)||60)*1000,1));
      const label=d.tool==='pricerange'?fmtPrice(diff)+' ('+pct.toFixed(2)+'%)':
       d.tool==='daterange'?bars+' bars':fmtPrice(diff)+' ('+pct.toFixed(2)+'%)  '+bars+' bars';
      ctx.fillText(label,Math.min(a.x,b.x)+6,Math.min(a.y,b.y)-6);break}
     case 'brush':{const pts=(d.pts||[d.a,d.b]).map(px);ctx.strokeStyle=c.up;ctx.lineWidth=2;
      ctx.lineJoin='round';ctx.beginPath();
      pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();break}
     case 'fib':case 'fibext':{ctx.font='10px system-ui';
      const levels=d.tool==='fib'?FIB:FIBEXT;
      const base=d.tool==='fib'?d.a.price:(d.c?.price??d.a.price);
      const x1=d.tool==='fib'?Math.min(a.x,b.x):(cc?cc.x:a.x);
      const x2=d.tool==='fib'?Math.max(a.x,b.x):plotW;
      for(const f of levels){const price=base+(d.b.price-d.a.price)*f,yy=y(price);
       ctx.strokeStyle=f===0.62||f===0.705||f===1?'rgba(240,180,40,0.9)':'rgba(152,163,179,0.55)';
       seg({x:x1,y:yy},{x:x2,y:yy});
       ctx.fillStyle=c.muted;ctx.textAlign='left';
       ctx.fillText(f+'  '+fmtPrice(price),x1+4,yy-3)}
      ctx.strokeStyle='rgba(240,180,40,0.5)';seg(a,b);if(cc)seg(b,cc);break}
     case 'pitchfork':{if(!cc)break;
      const mid={x:(b.x+cc.x)/2,y:(b.y+cc.y)/2};
      const dir={x:mid.x-a.x,y:mid.y-a.y};
      const line=(from:{x:number;y:number})=>seg(from,
       {x:from.x+dir.x*3,y:from.y+dir.y*3});
      ctx.strokeStyle='rgba(152,163,179,0.7)';seg(b,cc);
      ctx.strokeStyle=GOLD;line(a);line(b);line(cc);break}
    }
    if(d.tool!=='brush'&&d.tool!=='pricellabel'){handle(a);
     if(d.tool!=='hline'&&d.tool!=='vline'&&d.tool!=='text')handle(b);
     if(cc)handle(cc)}};
   if(!p.hidden)p.drawings.forEach(drawOne);
   // draft preview: collected points + live hover point
   if(!p.locked&&draft.length&&hover&&p.tool!=='cursor'&&p.tool!=='crosshair'&&p.tool!=='eraser'){
    const pts=[...draft,{time:hover.bar.time,price:priceAt(hover.y)}];
    drawOne({id:'draft',tool:p.tool as Drawing['tool'],a:pts[0],
     b:pts[1]||pts[0],c:pts[2],d:pts[3],e:pts[4]})}
   if(brush.length>1)drawOne({id:'brushdraft',tool:'brush',a:brush[0],
    b:brush[brush.length-1],pts:brush});
   // Tradingo logo watermark inside canvas, bottom-left
   drawMark(ctx,14,plotH-44,30,p.theme==='dark');
   function priceAt(yy:number){return lo+(plotH-yy)/plotH*(hi-lo)}
   // last price pill + countdown
   const last=p.bars[p.bars.length-1],ly=y(last.close),up=last.close>=last.open;
   if(p.style.lastLine){ctx.strokeStyle=up?c.up:c.down;ctx.setLineDash([4,4]);ctx.beginPath();
   ctx.moveTo(0,ly);ctx.lineTo(plotW,ly);ctx.stroke();ctx.setLineDash([])}
   ctx.fillStyle=up?c.up:c.down;ctx.fillRect(plotW+1,ly-10,AXIS-2,20);
   ctx.fillStyle='#fff';ctx.font='bold 11px system-ui';ctx.textAlign='center';
   ctx.fillText(fmtPrice(last.close),plotW+AXIS/2,ly+4);
   const secs=resSeconds(p.res);
   if(secs){const remain=Math.max(0,Math.ceil((last.time+secs*1000-now)/1000));
    const label=remain>=3600?Math.floor(remain/3600)+'h '+Math.floor(remain%3600/60)+'m':
     remain>=60?Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0'):remain+'s';
    ctx.fillStyle=c.panel2;ctx.fillRect(plotW+1,ly+11,AXIS-2,16);
    ctx.fillStyle=c.muted;ctx.font='10px system-ui';ctx.fillText(label,plotW+AXIS/2,ly+22)}
   if(p.ind.rsi){const r=rsi(p.bars),ry=H-TIMEH-70;
    ctx.strokeStyle=c.border;ctx.strokeRect(0,ry,plotW,70);
    ctx.fillStyle=c.muted;ctx.textAlign='left';ctx.fillText('RSI 14',6,ry+14);
    for(const lv of[30,70]){const yy=ry+70-lv/100*70;ctx.strokeStyle=c.grid;
     ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(plotW,yy);ctx.stroke()}
    ctx.strokeStyle='#b388ff';ctx.beginPath();let started=false;
    vis.forEach((b,i)=>{const v=r[start+i];if(v===null)return;const xx=x(start+i),yy=ry+70-v/100*70;
     started?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);started=true});ctx.stroke()}
   if(p.ind.macd){const m=macd(p.bars),my=H-TIMEH-70-(p.ind.rsi?70:0);
    ctx.strokeStyle=c.border;ctx.strokeRect(0,my,plotW,70);
    ctx.fillStyle=c.muted;ctx.textAlign='left';ctx.fillText('MACD 12 26 9',6,my+14);
    const vals=vis.flatMap((_,i)=>[m.line[start+i],m.signal[start+i],m.hist[start+i]])
     .filter((v):v is number=>v!==null);
    const mx2=Math.max(...vals.map(Math.abs),1e-9);
    const yy=(v:number)=>my+35-v/mx2*30;
    ctx.strokeStyle=c.grid;ctx.beginPath();ctx.moveTo(0,yy(0));ctx.lineTo(plotW,yy(0));ctx.stroke();
    vis.forEach((b,i)=>{const v=m.hist[start+i];if(v===null)return;
     ctx.fillStyle=v>=0?'rgba(38,198,218,0.6)':'rgba(233,30,99,0.6)';
     ctx.fillRect(x(start+i)-step*0.3,Math.min(yy(v),yy(0)),Math.max(1,step*0.6),Math.abs(yy(v)-yy(0)))});
    for(const[series,col]of[[m.line,'#42a5f5'],[m.signal,'#ff9100']]as const){
     ctx.strokeStyle=col;ctx.lineWidth=1.2;ctx.beginPath();let started=false;
     vis.forEach((b,i)=>{const v=series[start+i];if(v===null)return;
      started?ctx.lineTo(x(start+i),yy(v)):ctx.moveTo(x(start+i),yy(v));started=true});ctx.stroke()}}
   if(hover){const hx=x(p.bars.indexOf(hover.bar));
    ctx.strokeStyle=c.muted;ctx.setLineDash([4,4]);
    ctx.beginPath();ctx.moveTo(hx,0);ctx.lineTo(hx,plotH);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,hover.y);ctx.lineTo(plotW,hover.y);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=c.panel2;ctx.fillRect(plotW+1,hover.y-10,AXIS-2,20);
    ctx.fillStyle=c.text;ctx.textAlign='center';ctx.fillText(fmtPrice(priceAt(hover.y)),plotW+AXIS/2,hover.y+4);
    const tl=fmtTime(hover.bar.time,p.res);ctx.font='11px system-ui';
    const tw=ctx.measureText(tl).width+16;
    ctx.fillStyle=c.panel2;ctx.fillRect(Math.min(Math.max(hx-tw/2,0),plotW-tw),plotH+2,tw,20);
    ctx.fillStyle=c.text;ctx.fillText(tl,Math.min(Math.max(hx,tw/2),plotW-tw/2),plotH+16)}
   // store geometry for pointer handlers
   (cv as unknown as{__geo:unknown}).__geo={start,end,startF,step,plotW,plotH,lo,hi,vis};
  };
  draw();const ro=new ResizeObserver(draw);ro.observe(box);return()=>ro.disconnect()});
 const geo=()=>((ref.current as unknown as{__geo:{start:number;end:number;startF:number;step:number;plotW:number;plotH:number;lo:number;hi:number;vis:Bar[]}})?.__geo);
 const pointAt=(e:React.PointerEvent):{pt:Pt;bar:Bar;x:number;y:number}|null=>{
  const g=geo(),box=wrap.current;if(!g||!box||!p.bars.length)return null;
  const r=box.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
  const idx=Math.max(0,Math.min(p.bars.length-1,Math.floor(g.startF+mx/g.step)));
  const bar=p.bars[idx];let price=g.lo+(g.plotH-my)/g.plotH*(g.hi-g.lo);
  const resMs=(resSeconds(p.res)||0)*1000;
  const frac=g.startF+mx/g.step-idx-0.5;
  const time=resMs?bar.time+frac*resMs:bar.time;
  if(p.magnet){const cand=[bar.open,bar.high,bar.low,bar.close];
   price=cand.reduce((best,v)=>Math.abs(v-price)<Math.abs(best-price)?v:best,cand[0])}
  return{pt:{time,price},bar,x:mx,y:my}};
 return <div className="chartwrap" ref={wrap}
  onPointerDown={e=>{pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   (e.target as Element).setPointerCapture?.(e.pointerId);
   const g=geo();const rect=wrap.current!.getBoundingClientRect();
   const mode=g&&e.clientX-rect.left>g.plotW?'axis':g&&e.clientY-rect.top>g.plotH?'time':'pan';
   drag.current={x:e.clientX,y:e.clientY,mode,view,dist:0,priceDist:0};
   if((p.tool==='brush'||p.tool==='highlighter')&&!p.locked){const at=pointAt(e);if(at)setBrush([at.pt])}
   if(pointers.current.size===2){const pts=[...pointers.current.values()];
    drag.current.dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
    drag.current.priceDist=Math.abs(pts[0].y-pts[1].y);drag.current.mode='pinch'}}}
  onPointerMove={e=>{const at=pointAt(e);
   if(at){setHover({x:at.x,y:at.y,bar:at.bar});p.onHover(at.bar)}
   if(pointers.current.has(e.pointerId))pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if((p.tool==='brush'||p.tool==='highlighter')&&brush.length&&at){
    setBrush(prev=>{const last=prev[prev.length-1];
     return Math.abs(at.pt.time-last.time)>0||Math.abs(at.pt.price-last.price)>0?[...prev.slice(-400),at.pt]:prev})}
   const d=drag.current;if(!d)return;
   if(d.mode==='pinch'&&pointers.current.size===2){const pts=[...pointers.current.values()];
     const dist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
     const pd=Math.abs(pts[0].y-pts[1].y);
     setView({...d.view,count:Math.max(10,Math.min(500,Math.round(d.view.count*d.dist/Math.max(dist,1)))),
      scale:Math.max(0.2,Math.min(8,d.view.scale*Math.max(pd,1)/Math.max(d.priceDist,1)))})}
   else if(d.mode==='axis'){setView({...d.view,scale:Math.max(0.2,Math.min(8,d.view.scale*Math.exp((d.y-e.clientY)/160)))})}
   else if(d.mode==='time'){setView({...d.view,count:Math.max(10,Math.min(500,d.view.count*Math.exp((d.x-e.clientX)/220)))})}
   else if(p.tool==='cursor'||p.tool==='crosshair'){const g=geo();if(!g)return;
     const barsMoved=(e.clientX-d.x)/g.step;
     const priceMoved=(e.clientY-d.y)/g.plotH*(g.hi-g.lo);
     setView({...d.view,offset:Math.max(-d.view.count*0.3,Math.min(p.bars.length-10,d.view.offset+barsMoved)),
      shift:d.view.shift+priceMoved})}}}
  onPointerUp={e=>{pointers.current.delete(e.pointerId);
   const moved=drag.current?Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y):99;
   drag.current=null;
   if(p.tool==='cursor'||p.tool==='crosshair'){
    if(moved<6){const at=pointAt(e);const g=geo();
     if(at&&g){let best='';let bestD=1e18;
      for(const d of p.drawings){for(const q of[d.a,d.b,d.c,...(d.pts||[])]){if(!q)continue;
       const dx=(q.time-at.pt.time)/Math.max((resSeconds(p.res)||60)*1000,1);
       const dy=(q.price-at.pt.price)/Math.max(g.hi-g.lo,1e-9)*20;
       const dist=dx*dx+dy*dy;if(dist<bestD){bestD=dist;best=d.id}}}
      setSel(bestD<900?best:'')}}
    return}
   if(p.locked)return;
   if(p.tool==='brush'||p.tool==='highlighter'){
    if(brush.length>1)p.onDraw({id:Date.now()+'',tool:p.tool,a:brush[0],
     b:brush[brush.length-1],pts:brush});
    setBrush([]);p.onToolDone();return}
   if(moved>=6)return;
   const at=pointAt(e);if(!at)return;
   if(p.tool==='eraser'){
    // nearest drawing by anchor distance in price/time space, generous tap target
    const g=geo();if(!g)return;
    let best='';let bestD=1e18;
    for(const d of p.drawings){for(const q of[d.a,d.b,d.c,...(d.pts||[])]){
     if(!q)continue;
     const dx=(q.time-at.pt.time)/Math.max((resSeconds(p.res)||60)*1000,1);
     const dy=(q.price-at.pt.price)/Math.max(g.hi-g.lo,1e-9)*20;
     const dist=dx*dx+dy*dy;if(dist<bestD){bestD=dist;best=d.id}}}
    if(best&&bestD<400)p.onErase(best);return}
   const need=TOOL_POINTS[p.tool]||2;
   const pts=[...draft,at.pt];
   if(pts.length<need){setDraft(pts);return}
   const text=['text','note','pricenote','callout','comment','signpost'].includes(p.tool)?(prompt('Enter text')||'Text'):undefined;
   p.onDraw({id:Date.now()+'',tool:p.tool as Drawing['tool'],a:pts[0],
    b:pts[1]||pts[0],c:pts[2],d:pts[3],e:pts[4],text});
   setDraft([]);p.onToolDone()}}
  onPointerLeave={()=>{setHover(null);p.onHover(null)}}
  onDoubleClick={e=>{const g=geo();if(g&&e.clientX-wrap.current!.getBoundingClientRect().left<=g.plotW)p.onSettings();
   if(g&&e.clientX-wrap.current!.getBoundingClientRect().left>g.plotW)
   setView(v=>({...v,scale:1,shift:0}))}}
  onWheel={e=>{const g=geo(),box=wrap.current;if(!g||!box)return;
   const mx=e.clientX-box.getBoundingClientRect().left;
   setView(v=>{const count=Math.max(10,Math.min(500,v.count*(e.deltaY>0?1.12:0.89)));
    const anchorBar=g.startF+mx/g.step;
    const pad=Math.max(4,count*0.08);
    const endF=anchorBar+(count-mx/(g.plotW/count));
    return{...v,count,offset:p.bars.length+pad-endF}})}}>
  <canvas ref={ref}/>
  <div className="zoomctl">
   <button title="Zoom in" onClick={()=>setView(v=>({...v,count:Math.max(10,v.count*0.7)}))}>+</button>
   <button title="Zoom out" onClick={()=>setView(v=>({...v,count:Math.min(500,v.count*1.4)}))}>−</button>
   <button title="Go to realtime" onClick={()=>setView(v=>({...v,offset:0,scale:1,shift:0}))}>⤓</button>
  </div></div>}
