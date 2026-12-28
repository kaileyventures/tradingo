import{useState}from 'react';
import{defaultIct,defaultKillzones,type IctSettings,type IctZoneStyle,
 type KillzoneSession,type KillzoneSettings}from './settings';
const TINTS=[0,2,4,7,12,20];
function Colour({value,onChange,label}:{value:string;onChange:(v:string)=>void;label:string}){
 return <span className="colourcell">
  <input type="color" aria-label={label} value={/^#[0-9a-f]{6}$/i.test(value)?value:'#ffffff'}
   onChange={e=>onChange(e.target.value)}/>
  <input className="hexin" aria-label={label+' hex'} value={value} spellCheck={false}
   onChange={e=>onChange(e.target.value)}/></span>}
const num=(v:string,min:number,max:number)=>Math.max(min,Math.min(max,Number(v)||0));
export function KillzonePopup({value,onSave,onClose}:
 {value:KillzoneSettings;onSave:(s:KillzoneSettings)=>void;onClose:()=>void}){
 const[draft,setDraft]=useState<KillzoneSettings>(()=>structuredClone(value));
 const set=(id:string,patch:Partial<KillzoneSession>)=>setDraft(d=>({...d,
  sessions:d.sessions.map(s=>s.id===id?{...s,...patch}:s)}));
 return <div className="modalback" onPointerDown={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div className="indmodal" role="dialog" aria-label="ICT killzones settings">
  <div className="indhead"><h3>ICT killzones</h3>
   <button className="pillbtn" onClick={onClose}>Close</button></div>
  <p className="muted indhint">New York time. Click a colour dot, or type a hex value.</p>
  <div className="indactions">
   <button className="pillbtn" onClick={()=>setDraft(defaultKillzones())}>Reset</button>
   <button className="pillbtn" onClick={()=>setDraft(d=>({...d,sessions:d.sessions.map(s=>(
    {...s,show:s.id==='london'||s.id==='nyam'}))}))}>Trade sessions only</button>
   <button className="pillbtn" aria-pressed={draft.names}
    onClick={()=>setDraft(d=>({...d,names:!d.names}))}>Names {draft.names?'on':'off'}</button>
  </div>
  {draft.sessions.map(s=><section className="indsection" key={s.id}>
   <h4>{s.title}</h4>
   <div className="kzrow">
    <Colour label={s.title+' colour'} value={s.color} onChange={v=>set(s.id,{color:v})}/>
    <input className="namein" aria-label={s.title+' name'} value={s.name}
     onChange={e=>set(s.id,{name:e.target.value})}/>
    <input type="time" aria-label={s.title+' start'} value={s.start}
     onChange={e=>set(s.id,{start:e.target.value})}/>
    <span className="muted">-</span>
    <input type="time" aria-label={s.title+' end'} value={s.end}
     onChange={e=>set(s.id,{end:e.target.value})}/>
   </div>
   <div className="kzrow sub">
    <label>Opacity <input className="numin" type="number" min={0} max={100} value={s.opacity}
     onChange={e=>set(s.id,{opacity:num(e.target.value,0,100)})}/></label>
    <label className="checklab"><input type="checkbox" checked={s.show}
     onChange={e=>set(s.id,{show:e.target.checked})}/> Show</label>
   </div>
  </section>)}
  <div className="tintrow"><span>Colour mode</span>
   <button className={draft.colourMode==='full'?'tintbtn wide on':'tintbtn wide'}
    aria-pressed={draft.colourMode==='full'}
    onClick={()=>setDraft(d=>({...d,colourMode:'full'}))}>Full height</button>
   <button className={draft.colourMode==='hl'?'tintbtn wide on':'tintbtn wide'}
    aria-pressed={draft.colourMode==='hl'}
    onClick={()=>setDraft(d=>({...d,colourMode:'hl'}))}>Session high-low</button>
  </div>
  <div className="tintrow"><span>Tint opacity</span>
   {TINTS.map(t=><button key={t} className={draft.tint===t?'tintbtn on':'tintbtn'}
    aria-pressed={draft.tint===t} onClick={()=>setDraft(d=>({...d,tint:t}))}>{t}</button>)}
  </div>
  <button className="saveall" onClick={()=>{onSave(draft);onClose()}}>Save all</button>
 </div></div>}
export function IctPopup({value,onSave,onClose}:
 {value:IctSettings;onSave:(s:IctSettings)=>void;onClose:()=>void}){
 const[draft,setDraft]=useState<IctSettings>(()=>structuredClone(value));
 const[open,setOpen]=useState('buob');
 const set=(id:string,patch:Partial<IctZoneStyle>)=>setDraft(d=>({...d,
  zones:d.zones.map(z=>z.id===id?{...z,...patch}:z)}));
 return <div className="modalback" onPointerDown={e=>{if(e.target===e.currentTarget)onClose()}}>
 <div className="indmodal" role="dialog" aria-label="ICT zones settings">
  <div className="indhead"><h3>ICT zones</h3>
   <button className="pillbtn" onClick={onClose}>Close</button></div>
  <p className="muted indhint">Order blocks, breaker blocks and fair value gaps.</p>
  <div className="indactions">
   <button className="pillbtn" onClick={()=>setDraft(defaultIct())}>Reset</button>
   <button className="pillbtn" aria-pressed={draft.labels}
    onClick={()=>setDraft(d=>({...d,labels:!d.labels}))}>Labels {draft.labels?'on':'off'}</button>
  </div>
  {draft.zones.map(z=><section className="indsection" key={z.id}>
   <button className="accrow" aria-expanded={open===z.id}
    onClick={()=>setOpen(open===z.id?'':z.id)}>
    <span className="swatch" style={{background:z.bg}}/><b>{z.label}</b>
    <span className="muted">{z.show?'Shown':'Hidden'}</span>
    <i className={open===z.id?'caret down':'caret right'}/></button>
   {open===z.id&&<div className="zonegrid">
    <span>Background</span>
    <Colour label={z.label+' background'} value={z.bg} onChange={v=>set(z.id,{bg:v})}/>
    <label>Opacity <input className="numin" type="number" min={0} max={100} value={z.bgOpacity}
     onChange={e=>set(z.id,{bgOpacity:num(e.target.value,0,100)})}/></label>
    <span>Outline</span>
    <Colour label={z.label+' outline'} value={z.outline} onChange={v=>set(z.id,{outline:v})}/>
    <label>Opacity <input className="numin" type="number" min={0} max={100} value={z.outlineOpacity}
     onChange={e=>set(z.id,{outlineOpacity:num(e.target.value,0,100)})}/></label>
    <span>Text</span>
    <Colour label={z.label+' text'} value={z.textColor} onChange={v=>set(z.id,{textColor:v})}/>
    <label>Opacity <input className="numin" type="number" min={0} max={100} value={z.textOpacity}
     onChange={e=>set(z.id,{textOpacity:num(e.target.value,0,100)})}/></label>
    <span>Text size</span>
    <input className="numin wide" type="number" min={8} max={32} value={z.textSize}
     onChange={e=>set(z.id,{textSize:num(e.target.value,8,32)})}/>
    <label className="checklab"><input type="checkbox" checked={z.show}
     onChange={e=>set(z.id,{show:e.target.checked})}/> Show</label>
   </div>}
  </section>)}
  <div className="kzrow sub bottomopts">
   <label>Extend candles <input className="numin" type="number" min={0} max={200} value={draft.extend}
    onChange={e=>setDraft(d=>({...d,extend:num(e.target.value,0,200)}))}/></label>
   <label>Max zones <input className="numin" type="number" min={1} max={50} value={draft.max}
    onChange={e=>setDraft(d=>({...d,max:num(e.target.value,1,50)}))}/></label>
  </div>
  <button className="saveall" onClick={()=>{onSave(draft);onClose()}}>Save all</button>
 </div></div>}
