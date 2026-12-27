export const SYMBOLS=['XAUUSD','EURUSD','GBPUSD','USDJPY','NAS100','US30','SPX500','USOIL','BTCUSD','ETHUSD','SOLUSD'];
export const TIMEFRAMES=['1m','5m','15m','1h','4h','1d'];
export const TF_SEC:Record<string,number>={'1m':60,'5m':300,'15m':900,'1h':3600,'4h':14400,'1d':86400};
export const isCrypto=(s:string)=>/BTC|ETH|SOL/.test(s);
export const fmt=(p:number)=>p>=1000?p.toFixed(2):p>=10?p.toFixed(3):p.toFixed(5);
