import{TOOLS}from '../drawing/tools';import type{Tool}from '../drawing/types';
export default function FavouritesBar({favs,tool,setTool}:{favs:Tool[];tool:Tool;setTool:(t:Tool)=>void}){
 if(!favs.length)return null;
 return <div className="favbar">{favs.map(id=>{const t=TOOLS.find(x=>x.id===id);if(!t)return null;
  return <button key={id} className={tool===id?'on':''} title={t.label} onClick={()=>setTool(id)}>{t.icon} {t.label}</button>})}</div>}
