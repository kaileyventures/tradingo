import{SYMBOLS,TIMEFRAMES}from '../data/symbols';import type{IndState}from './ChartCanvas';
interface P{symbol:string;setSymbol:(s:string)=>void;tf:string;setTf:(s:string)=>void;ind:IndState;setInd:(i:IndState)=>void;
 undo:()=>void;redo:()=>void;openSettings:()=>void}
export default function TopBar(p:P){return <header className="topbar">
 <b className="logo">Tradingo</b>
 <select value={p.symbol} onChange={e=>p.setSymbol(e.target.value)}>{SYMBOLS.map(s=><option key={s}>{s}</option>)}</select>
 <div className="seg">{TIMEFRAMES.map(t=><button key={t} className={t===p.tf?'on':''} onClick={()=>p.setTf(t)}>{t}</button>)}</div>
 <div className="seg ind">{(['ema','rsi','ict','kz']as const).map(k=>
  <button key={k} className={p.ind[k]?'on':''} onClick={()=>p.setInd({...p.ind,[k]:!p.ind[k]})}>{k.toUpperCase()}</button>)}</div>
 <span className="spacer"/>
 <button className="icon" title="Undo" onClick={p.undo}>↩</button>
 <button className="icon" title="Redo" onClick={p.redo}>↪</button>
 <button className="icon" title="Chart settings" onClick={p.openSettings}>⚙</button>
</header>}
