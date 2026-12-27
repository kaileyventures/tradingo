import{useEffect,useState}from 'react';
import TvChart from './modules/tv/TvChart';
// Tradingo wordmark only
function Logo(){return <svg className="brandlogo" viewBox="0 0 330 120" aria-label="Tradingo">
 <text x="0" y="82" fontFamily="Arial,Helvetica,sans-serif" fontSize="72" fontWeight="700" letterSpacing="-2" fill="#fff">Tradingo</text>
 <path d="M168 18 L182 40 L154 40 Z" fill="#0FA35C"/>
</svg>}
export default function App(){
 const[installable,setInstallable]=useState(false);
 useEffect(()=>{const f=()=>setInstallable(true);
  window.addEventListener('tradingo-installable',f);
  return()=>window.removeEventListener('tradingo-installable',f)},[]);
 return <div className="app tvapp">
  <TvChart/>
  <div className="brandwrap"><Logo/></div>
  <div className="devfoot">Developed by Yallah Habibi</div>
  {installable&&<button className="installbtn" title="Install Tradingo app" aria-label="Install Tradingo app"
   onClick={async()=>{
   const ev=(window as unknown as{__installPrompt:{prompt:()=>void;userChoice:Promise<unknown>}}).__installPrompt;
   ev?.prompt();await ev?.userChoice;setInstallable(false)}}>
   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg></button>}
 </div>}
