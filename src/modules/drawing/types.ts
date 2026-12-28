export type Tool='cursor'|'crosshair'|'trend'|'ray'|'extended'|'hline'|'vline'|'channel'|
 'fib'|'fibext'|'pitchfork'|'rect'|'ellipse'|'triangle'|'arrow'|'text'|'pricellabel'|
 'measure'|'brush'|'eraser'|'hray'|'crossline'|'infoline'|'trendangle'|'regression'|
 'flattop'|'disjoint'|'fibchannel'|'fibtime'|'fibfan'|'fibarc'|'fibspiral'|'fibcircle'|
 'fibwedge'|'gannbox'|'gannsquare'|'gannfan'|'xabcd'|'cypher'|'headshoulders'|'abcd'|
 'trianglepattern'|'threedrives'|'elliott'|'cyclic'|'timecycles'|'sine'|'rotrect'|
 'path'|'circle'|'polyline'|'arc'|'curve'|'doublecurve'|'arrowmarker'|'arrowup'|
 'arrowdown'|'longpos'|'shortpos'|'pricerange'|'daterange'|'datepricerange'|'note'|'pricenote'|'pin'|'callout'|'comment'|'signpost'|'flag'|'highlighter';
export interface Pt{time:number;price:number}
export interface Drawing{id:string;tool:Exclude<Tool,'cursor'|'crosshair'|'eraser'>;
 a:Pt;b:Pt;c?:Pt;d?:Pt;e?:Pt;pts?:Pt[];text?:string}
export const FIB=[0,0.5,0.62,0.705,0.79,0.886,1,1.1];
export const FIBEXT=[0,0.618,1,1.618,2.618];
// Points needed to finish a drawing (brush is freehand drag, handled apart)
export const TOOL_POINTS:Partial<Record<Tool,number>>={
 hline:1,vline:1,text:1,pricellabel:1,hray:1,crossline:1,arrowup:1,arrowdown:1,
 note:1,pricenote:1,pin:1,comment:1,signpost:1,flag:1,
 longpos:3,shortpos:3,channel:3,fibext:3,pitchfork:3,triangle:3,flattop:3,disjoint:3,fibchannel:3,
 fibwedge:3,abcd:3,trianglepattern:3,arc:3,curve:3,doublecurve:3,callout:3,
 xabcd:5,cypher:5,headshoulders:5,threedrives:5,elliott:5};
export const TOOL_GROUPS:{id:string;tools:{id:Tool;label:string}[]}[]=[
 {id:'cursor',tools:[{id:'cursor',label:'Cursor'},{id:'crosshair',label:'Crosshair'}]},
 {id:'lines',tools:[{id:'trend',label:'Trend line'},{id:'ray',label:'Ray'},
  {id:'infoline',label:'Info line'},{id:'extended',label:'Extended line'},
  {id:'trendangle',label:'Trend angle'},{id:'hline',label:'Horizontal line'},
  {id:'hray',label:'Horizontal ray'},{id:'vline',label:'Vertical line'},
  {id:'crossline',label:'Cross line'}]},
 {id:'channels',tools:[{id:'channel',label:'Parallel channel'},
  {id:'regression',label:'Regression trend'},{id:'flattop',label:'Flat top/bottom'},
  {id:'disjoint',label:'Disjoint channel'},{id:'pitchfork',label:'Pitchfork'}]},
 {id:'fib',tools:[{id:'fib',label:'Fib retracement'},{id:'fibext',label:'Fib extension'},
  {id:'fibchannel',label:'Fib channel'},{id:'fibtime',label:'Fib time zone'},
  {id:'fibfan',label:'Fib speed fan'},{id:'fibarc',label:'Fib speed resistance arcs'},
  {id:'fibspiral',label:'Fib spiral'},{id:'fibcircle',label:'Fib circles'},
  {id:'fibwedge',label:'Fib wedge'}]},
 {id:'gann',tools:[{id:'gannbox',label:'Gann box'},{id:'gannsquare',label:'Gann square'},
  {id:'gannfan',label:'Gann fan'}]},
 {id:'patterns',tools:[{id:'xabcd',label:'XABCD pattern'},{id:'cypher',label:'Cypher pattern'},
  {id:'headshoulders',label:'Head and shoulders'},{id:'abcd',label:'ABCD pattern'},
  {id:'trianglepattern',label:'Triangle pattern'},{id:'threedrives',label:'Three drives'},
  {id:'elliott',label:'Elliott wave'}]},
 {id:'cycles',tools:[{id:'cyclic',label:'Cyclic lines'},{id:'timecycles',label:'Time cycles'},
  {id:'sine',label:'Sine line'}]},
 {id:'shape',tools:[{id:'rect',label:'Rectangle'},{id:'rotrect',label:'Rotated rectangle'},
  {id:'path',label:'Path'},{id:'circle',label:'Circle'},{id:'ellipse',label:'Ellipse'},
  {id:'polyline',label:'Polyline'},{id:'triangle',label:'Triangle'},{id:'arc',label:'Arc'},
  {id:'curve',label:'Curve'},{id:'doublecurve',label:'Double curve'}]},
 {id:'note',tools:[{id:'arrow',label:'Arrow'},{id:'arrowmarker',label:'Arrow marker'},
  {id:'arrowup',label:'Arrow mark up'},{id:'arrowdown',label:'Arrow mark down'},
  {id:'text',label:'Text'},{id:'note',label:'Note'},{id:'pricenote',label:'Price note'},
  {id:'pin',label:'Pin'},{id:'callout',label:'Callout'},{id:'comment',label:'Comment'},
  {id:'signpost',label:'Signpost'},{id:'flag',label:'Flag'},
  {id:'pricellabel',label:'Price label'},{id:'measure',label:'Measure / ruler'}]},
 {id:'forecast',tools:[{id:'longpos',label:'Long position'},
  {id:'shortpos',label:'Short position'}]},
 {id:'measure',tools:[{id:'pricerange',label:'Price range'},
  {id:'daterange',label:'Date range'},
  {id:'datepricerange',label:'Date and price range'}]},
 {id:'brush',tools:[{id:'brush',label:'Brush'},{id:'highlighter',label:'Highlighter'},
  {id:'eraser',label:'Eraser'}]}];
export const TOOL_LABELS:Record<string,string>=Object.fromEntries(
 TOOL_GROUPS.flatMap(g=>g.tools.map(t=>[t.id,t.label])));
