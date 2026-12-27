import{useState}from 'react';import{TOOLS}from './tools';import type{Tool}from './types';import ToolIcon from './ToolIcon';
interface P{tool:Tool;setTool:(t:Tool)=>void;favs:Tool[];toggleFav:(t:Tool)=>void;clear:()=>void}
export default function LeftToolbar(p:P){const[open,setOpen]=useState<string|null>(null);
 const groups=[...new Set(TOOLS.map(t=>t.group))];
 return <nav className="leftbar">{groups.map(gr=>{const tools=TOOLS.filter(t=>t.group===gr);
  const active=tools.find(t=>t.id===p.tool)||tools[0];
  return <div key={gr} className="toolgroup">
   <button className={tools.some(t=>t.id===p.tool)?'tool on':'tool'} title={active.label}
    onClick={()=>{p.setTool(active.id);setOpen(open===gr?null:gr)}}><ToolIcon id={active.id}/><i>›</i></button>
   {open===gr&&<div className="flyout">{tools.map(t=><div key={t.id} className="flyrow">
     <button onClick={()=>{p.setTool(t.id);setOpen(null)}}><ToolIcon id={t.id}/> {t.label}</button>
     <button className={p.favs.includes(t.id)?'star on':'star'} title="Favourite"
      onClick={()=>p.toggleFav(t.id)}>★</button></div>)}</div>}
  </div>})}
  <button className="tool" title="Delete all drawings" onClick={p.clear}>🗑</button>
 </nav>}
