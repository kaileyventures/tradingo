import{useRef}from 'react';import{TOOLS}from '../drawing/tools';import type{Tool}from '../drawing/types';import{useStored}from '../settings/store';import ToolIcon from '../drawing/ToolIcon';
export default function FavouritesBar({favs,setFavs,tool,setTool}:{favs:Tool[];setFavs:(f:Tool[])=>void;tool:Tool;setTool:(t:Tool)=>void}){
 const[pos,setPos]=useStored('favpos',{x:64,y:110});const drag=useRef<null|{dx:number;dy:number}>(null);
 const itemDrag=useRef<null|{id:Tool;startX:number;moved:boolean}>(null);
 if(!favs.length)return null;
 const move=(e:React.PointerEvent)=>{if(drag.current)setPos({x:Math.max(4,Math.min(innerWidth-80,e.clientX-drag.current.dx)),y:Math.max(50,Math.min(innerHeight-60,e.clientY-drag.current.dy))});
  if(itemDrag.current&&Math.abs(e.clientX-itemDrag.current.startX)>46){const i=favs.indexOf(itemDrag.current.id);const dir=e.clientX>itemDrag.current.startX?1:-1;const j=i+dir;
   if(j>=0&&j<favs.length){const n=[...favs];[n[i],n[j]]=[n[j],n[i]];setFavs(n);itemDrag.current.startX=e.clientX;itemDrag.current.moved=true}}};
 return <div className="favbar float" style={{left:pos.x,top:pos.y}}
  onPointerMove={move} onPointerUp={()=>{drag.current=null;setTimeout(()=>itemDrag.current=null,50)}}>
  <span className="grip" title="Drag karo"
   onPointerDown={e=>{drag.current={dx:e.clientX-pos.x,dy:e.clientY-pos.y};(e.target as Element).setPointerCapture(e.pointerId)}}>⠿</span>
  {favs.map(id=>{const t=TOOLS.find(x=>x.id===id);if(!t)return null;
   return <button key={id} className={tool===id?'on':''} title={t.label+' (drag = order)'}
    onPointerDown={e=>{itemDrag.current={id,startX:e.clientX,moved:false}}}
    onClick={()=>{if(!itemDrag.current?.moved)setTool(id)}} aria-label={t.label}><ToolIcon id={id}/></button>})}
 </div>}
