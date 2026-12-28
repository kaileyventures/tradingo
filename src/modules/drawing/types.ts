export type Tool='cursor'|'crosshair'|'trend'|'ray'|'extended'|'hline'|'vline'|'channel'|
 'fib'|'fibext'|'pitchfork'|'rect'|'ellipse'|'triangle'|'arrow'|'text'|'pricellabel'|
 'measure'|'brush'|'eraser';
export interface Pt{time:number;price:number}
export interface Drawing{id:string;tool:Exclude<Tool,'cursor'|'crosshair'|'eraser'>;
 a:Pt;b:Pt;c?:Pt;pts?:Pt[];text?:string}
export const FIB=[0,0.5,0.62,0.705,0.79,0.886,1,1.1];
export const FIBEXT=[0,0.618,1,1.618,2.618];
// Points needed to finish a drawing (brush is freehand drag, handled apart)
export const TOOL_POINTS:Partial<Record<Tool,number>>={
 hline:1,vline:1,text:1,pricellabel:1,
 channel:3,fibext:3,pitchfork:3,triangle:3};
export const TOOL_GROUPS:{id:string;tools:{id:Tool;label:string}[]}[]=[
 {id:'cursor',tools:[{id:'cursor',label:'Cursor'},{id:'crosshair',label:'Crosshair'}]},
 {id:'lines',tools:[{id:'trend',label:'Trend line'},{id:'ray',label:'Ray'},
  {id:'extended',label:'Extended line'},{id:'hline',label:'Horizontal line'},
  {id:'vline',label:'Vertical line'},{id:'channel',label:'Parallel channel'}]},
 {id:'fib',tools:[{id:'fib',label:'Fib retracement'},{id:'fibext',label:'Fib extension'},
  {id:'pitchfork',label:'Pitchfork'}]},
 {id:'shape',tools:[{id:'rect',label:'Rectangle'},{id:'ellipse',label:'Circle / ellipse'},
  {id:'triangle',label:'Triangle'}]},
 {id:'note',tools:[{id:'arrow',label:'Arrow'},{id:'text',label:'Text'},
  {id:'pricellabel',label:'Price label'},{id:'measure',label:'Measure / ruler'}]},
 {id:'brush',tools:[{id:'brush',label:'Brush'},{id:'eraser',label:'Eraser'}]}];
export const TOOL_LABELS:Record<string,string>=Object.fromEntries(
 TOOL_GROUPS.flatMap(g=>g.tools.map(t=>[t.id,t.label])));
