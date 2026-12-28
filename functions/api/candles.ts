// Cloudflare Pages Function: OANDA proxy. Token in env secret OANDA_TOKEN, never client.
interface Env{OANDA_TOKEN?:string}
const MAP:Record<string,string>={};
for(const p of['EURUSD','GBPUSD','USDJPY','USDCHF','AUDUSD','NZDUSD','USDCAD','EURGBP','EURJPY','GBPJPY','AUDJPY','EURCHF','GBPCHF','AUDNZD','EURAUD','GBPAUD','USDINR','EURINR','GBPINR','XAUUSD','XAGUSD'])
 MAP[p]=p.slice(0,3)+'_'+p.slice(3);
Object.assign(MAP,{USOIL:'WTICO_USD',UKOIL:'BCO_USD',NAS100:'NAS100_USD',US30:'US30_USD',SPX500:'SPX500_USD',GER40:'DE30_EUR',UK100:'UK100_GBP',JP225:'JP225_USD',AU200:'AU200_AUD',EU50:'EU50_EUR',FR40:'FR40_EUR'});
const GRAN:Record<string,string>={'1m':'M1','2m':'M2','4m':'M4','5m':'M5','10m':'M10','15m':'M15','30m':'M30','1h':'H1','2h':'H2','3h':'H3','4h':'H4','6h':'H6','8h':'H8','12h':'H12','1d':'D','1w':'W','1M':'M'};
export const onRequestGet=async({request,env}:{request:Request;env:Env})=>{
 if(!env.OANDA_TOKEN)return new Response(JSON.stringify({error:'OANDA not configured'}),{status:503,headers:{'content-type':'application/json'}});
 const u=new URL(request.url);const sym=(u.searchParams.get('symbol')||'XAUUSD').toUpperCase();
 const tf=u.searchParams.get('tf')||'15m';
 const count=Math.min(1000,Math.max(2,+(u.searchParams.get('count')||300)));
 const inst=MAP[sym];if(!inst)return new Response(JSON.stringify({error:'unknown symbol '+sym}),{status:400,headers:{'content-type':'application/json'}});
 const r=await fetch(`https://api-fxpractice.oanda.com/v3/instruments/${inst}/candles?granularity=${GRAN[tf]||'M15'}&count=${count}&price=M`,
  {headers:{Authorization:`Bearer ${env.OANDA_TOKEN}`}});
 if(!r.ok)return new Response(JSON.stringify({error:'OANDA '+r.status}),{status:502,headers:{'content-type':'application/json'}});
 const j:any=await r.json();
 const candles=(j.candles||[]).filter((c:any)=>c.mid).map((c:any)=>({t:Math.floor(Date.parse(c.time)/1000),o:+c.mid.o,h:+c.mid.h,l:+c.mid.l,c:+c.mid.c,v:c.volume||0}));
 return new Response(JSON.stringify({source:'OANDA',instrument:inst,candles}),
  {headers:{'content-type':'application/json','cache-control':'public, max-age=1'}});};
