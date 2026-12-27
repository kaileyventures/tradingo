import{SYMBOLS}from '../data/symbols';
export default function Watchlist({symbol,setSymbol}:{symbol:string;setSymbol:(s:string)=>void}){
 return <aside className="watch"><h3>Watchlist</h3>{SYMBOLS.map(s=>
  <button key={s} className={s===symbol?'on':''} onClick={()=>setSymbol(s)}>{s}</button>)}</aside>}
