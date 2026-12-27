import{BOT_CANDLES,type ChartSettings}from './store';
export default function SettingsPanel({s,setS,close}:{s:ChartSettings;setS:(s:ChartSettings)=>void;close:()=>void}){
 const row=(label:string,node:React.ReactNode)=><label className="srow"><span>{label}</span>{node}</label>;
 return <div className="modal" onClick={close}><div className="sheet" onClick={e=>e.stopPropagation()}>
  <div className="sheethead"><b>Chart settings</b><button onClick={close}>✕</button></div>
  {row('Theme',<select value={s.theme} onChange={e=>{const t=e.target.value as 'dark'|'light';setS({...s,theme:t,...BOT_CANDLES[t]})}}><option value="dark">Dark (bot)</option><option value="light">Light (bot)</option></select>)}
  {row('Up colour',<input type="color" value={s.up} onChange={e=>setS({...s,up:e.target.value})}/>)}
  {row('Down colour',<input type="color" value={s.down} onChange={e=>setS({...s,down:e.target.value})}/>)}
  {row('Background',<input type="color" value={s.bg} onChange={e=>setS({...s,bg:e.target.value})}/>)}
  {row('Grid',<input type="checkbox" checked={s.grid} onChange={e=>setS({...s,grid:e.target.checked})}/>)}
  {row('Candle timer',<input type="checkbox" checked={s.timer} onChange={e=>setS({...s,timer:e.target.checked})}/>)}
  {row('Magnet',<input type="checkbox" checked={s.magnet} onChange={e=>setS({...s,magnet:e.target.checked})}/>)}
  {row('Timezone',<select value={s.timezone} onChange={e=>setS({...s,timezone:e.target.value})}>
   <option value="America/New_York">New York</option><option value="Asia/Kolkata">IST</option>
   <option value="UTC">UTC</option></select>)}
 </div></div>}
