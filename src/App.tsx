import{useEffect,useState}from 'react';
import TradingoChart from './modules/chart/TradingoChart';
import type{ChartTheme}from './modules/chart/theme';
export default function App(){
 const[installable,setInstallable]=useState(false);
 const[theme,setTheme]=useState<ChartTheme>(()=>{try{return localStorage.getItem('tradingo:theme')==='light'?'light':'dark'}catch{return 'dark'}});
 const toggleTheme=()=>setTheme(t=>{const n=t==='dark'?'light':'dark';
  try{localStorage.setItem('tradingo:theme',n)}catch{/* private mode */}return n});
 useEffect(()=>{const f=()=>setInstallable(true);
  window.addEventListener('tradingo-installable',f);
  return()=>window.removeEventListener('tradingo-installable',f)},[]);
 return <div className={"app "+theme}>
  <TradingoChart theme={theme}/>
  <button className="themebtn" title={theme==='dark'?'Light theme':'Dark theme'}
   aria-label={theme==='dark'?'Light theme':'Dark theme'} onClick={toggleTheme}>
   {theme==='dark'
    ?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
    :<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>}
  </button>
  {installable&&<button className="installbtn" title="Install Tradingo app" aria-label="Install Tradingo app"
   onClick={async()=>{
   const ev=(window as unknown as{__installPrompt:{prompt:()=>void;userChoice:Promise<unknown>}}).__installPrompt;
   ev?.prompt();await ev?.userChoice;setInstallable(false)}}>
   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg></button>}
 </div>}
