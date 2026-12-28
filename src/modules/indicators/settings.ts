// Inbuilt indicator settings, same defaults as the Pepe Lord dashboard.
export interface KillzoneSession{id:string;title:string;name:string;start:string;end:string;
 color:string;opacity:number;show:boolean}
export type KillzoneColourMode='full'|'hl';
export interface KillzoneSettings{sessions:KillzoneSession[];names:boolean;tint:number;
 colourMode:KillzoneColourMode}
export interface IctZoneStyle{id:string;label:string;bg:string;bgOpacity:number;
 outline:string;outlineOpacity:number;textColor:string;textOpacity:number;textSize:number;show:boolean}
export interface IctSettings{zones:IctZoneStyle[];extend:number;max:number;labels:boolean}
export const KZ_KEY='tradingo:killzones';export const ICT_KEY='tradingo:ict-zones';
export const defaultKillzones=():KillzoneSettings=>({names:true,tint:7,colourMode:'hl',sessions:[
 {id:'asian',title:'Asian killzone',name:'Asian',start:'20:00',end:'00:00',color:'#26c6da',opacity:35,show:true},
 {id:'london',title:'London killzone',name:'London',start:'02:00',end:'05:00',color:'#ab47bc',opacity:35,show:true},
 {id:'nyam',title:'New York AM killzone',name:'NY AM',start:'07:00',end:'10:00',color:'#2ee66b',opacity:35,show:true},
 {id:'ldnclose',title:'London close killzone',name:'LDN Close',start:'10:00',end:'12:00',color:'#ffa726',opacity:35,show:true},
 {id:'nypm',title:'New York PM killzone',name:'NY PM',start:'13:30',end:'16:00',color:'#ec407a',opacity:35,show:true}]});
export const defaultIct=():IctSettings=>({extend:20,max:6,labels:true,zones:[
 {id:'buob',label:'Bu-OB',bg:'#2ee66b',bgOpacity:5,outline:'#2ee66b',outlineOpacity:45,textColor:'#2ee66b',textOpacity:100,textSize:16,show:true},
 {id:'beob',label:'Be-OB',bg:'#ff5252',bgOpacity:5,outline:'#ff5252',outlineOpacity:45,textColor:'#ff5252',textOpacity:100,textSize:16,show:true},
 {id:'bubb',label:'Bu-BB',bg:'#00bfa5',bgOpacity:5,outline:'#00bfa5',outlineOpacity:45,textColor:'#00bfa5',textOpacity:100,textSize:16,show:true},
 {id:'bebb',label:'Be-BB',bg:'#ff9100',bgOpacity:5,outline:'#ff9100',outlineOpacity:45,textColor:'#ff9100',textOpacity:100,textSize:16,show:true},
 {id:'fvg',label:'FVG',bg:'#ffffff',bgOpacity:6,outline:'#ffffff',outlineOpacity:0,textColor:'#ffffff',textOpacity:100,textSize:12,show:true}]});
function load<T>(key:string,fallback:()=>T,merge:(base:T,saved:Partial<T>)=>T):T{
 try{const raw=localStorage.getItem(key);if(!raw)return fallback();
  return merge(fallback(),JSON.parse(raw)as Partial<T>)}catch{return fallback()}}
export const loadKillzones=():KillzoneSettings=>load(KZ_KEY,defaultKillzones,(base,saved)=>({
 names:saved.names??base.names,tint:saved.tint??base.tint,
 colourMode:saved.colourMode==='full'?'full':'hl',
 sessions:base.sessions.map(s=>({...s,...(saved.sessions?.find(x=>x.id===s.id)||{})}))}));
export const loadIct=()=>load(ICT_KEY,defaultIct,(base,saved)=>({
 extend:saved.extend??base.extend,max:saved.max??base.max,labels:saved.labels??base.labels,
 zones:base.zones.map(z=>({...z,...(saved.zones?.find(x=>x.id===z.id)||{})}))}));
export function saveKillzones(s:KillzoneSettings){try{localStorage.setItem(KZ_KEY,JSON.stringify(s))}catch{/* ignore */}}
export function saveIct(s:IctSettings){try{localStorage.setItem(ICT_KEY,JSON.stringify(s))}catch{/* ignore */}}
export const hexA=(hex:string,opacity:number)=>{
 const m=/^#?([0-9a-f]{6})$/i.exec(hex.trim());if(!m)return hex;
 const n=parseInt(m[1],16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${Math.max(0,Math.min(100,opacity))/100})`};
export const timeToHour=(t:string)=>{const[h,m]=t.split(':').map(Number);
 return (Number.isFinite(h)?h%24:0)+(Number.isFinite(m)?m:0)/60};
export function inSession(hour:number,s:KillzoneSession){
 const a=timeToHour(s.start),b=timeToHour(s.end);
 return a===b?false:a<b?hour>=a&&hour<b:hour>=a||hour<b}
