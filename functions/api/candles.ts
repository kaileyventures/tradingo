// Cloudflare Pages Function: OANDA proxy. Token lives in env secret OANDA_TOKEN, never in client.
interface Env{OANDA_TOKEN?:string}
const MAP:Record<string,string>={XAUUSD:'XAU_USD',EURUSD:'EUR_USD',GBPUSD:'GBP_USD',USDJPY:'USD_JPY',NAS100:'NAS100_USD',US30:'US30_USD',SPX500:'SPX500_USD',USOIL:'WTICO_USD'};
const GRAN:Record<string,string>={'1m':'M1','5m':'M5','15m':'M15','1h':'H1','4h':'H4','1d':'D'};
export const onRequestGet=async({request,env}:{request:Request;env:Env})=>{
 if(!env.OANDA_TOKEN)return new Response(JSON.stringify({error:'OANDA not configured'}),{status:503,headers:{'content-type':'application/json'}});
 const u=new URL(request.url);const sym=u.searchParams.get('symbol')||'XAUUSD';const tf=u.searchParams.get('tf')||'15m';
 const inst=MAP[sym];if(!inst)return new Response(JSON.stringify({error:'unknown symbol'}),{status:400});
 const r=await fetch(`https://api-fxpractice.oanda.com/v3/instruments/${inst}/candles?granularity=${GRAN[tf]||'M15'}&count=300&price=M`,
  {headers:{Authorization:`Bearer ${env.OANDA_TOKEN}`}});
 if(!r.ok)return new Response(JSON.stringify({error:'OANDA '+r.status}),{status:502});
 const j:any=await r.json();
 const candles=(j.candles||[]).map((c:any)=>({t:Math.floor(Date.parse(c.time)/1000),o:+c.mid.o,h:+c.mid.h,l:+c.mid.l,c:+c.mid.c,v:c.volume||0}));
 return new Response(JSON.stringify({source:'OANDA',candles}),{headers:{'content-type':'application/json','cache-control':'public, max-age=15'}});};
