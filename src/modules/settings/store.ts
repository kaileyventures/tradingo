import{useEffect,useState}from 'react';
export function useStored<T>(key:string,init:T){const[v,setV]=useState<T>(()=>{try{const s=localStorage.getItem('tradingo:'+key);return s?JSON.parse(s):init}catch{return init}});
 useEffect(()=>{try{localStorage.setItem('tradingo:'+key,JSON.stringify(v))}catch{}},[key,v]);return[v,setV]as const}
export interface ChartSettings{theme:'dark'|'light';up:string;down:string;bg:string;grid:boolean;timer:boolean;magnet:boolean;timezone:string}
// bot candle colours: dark cyan/pink, light teal/red with darker border
export const BOT_CANDLES={dark:{up:'#26c6da',down:'#e91e63',bg:'#111521'},light:{up:'#4db6ac',down:'#ef5350',bg:'#ffffff'}} as const;
export const DEFAULT_SETTINGS:ChartSettings={theme:'dark',up:'#26c6da',down:'#e91e63',bg:'#111521',grid:true,timer:true,magnet:true,timezone:'America/New_York'};
