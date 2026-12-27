export type Tool='cursor'|'trendline'|'horizontal'|'fib'|'rectangle'|'text';
export interface Drawing{id:string;tool:Exclude<Tool,'cursor'>;x1:number;y1:number;x2:number;y2:number;text?:string;color:string}
