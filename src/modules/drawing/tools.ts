import type{Tool}from './types';
export interface ToolDef{id:Tool;label:string;icon:string;group:string}
export const TOOLS:ToolDef[]=[
 {id:'cursor',label:'Cursor',icon:'＋',group:'Cursor'},
 {id:'trendline',label:'Trendline',icon:'╱',group:'Lines'},
 {id:'horizontal',label:'Horizontal line',icon:'―',group:'Lines'},
 {id:'fib',label:'Fib retracement',icon:'≣',group:'Fibonacci'},
 {id:'rectangle',label:'Rectangle',icon:'▭',group:'Shapes'},
 {id:'text',label:'Text',icon:'T',group:'Text'}];
export const FIB_LEVELS=[0,0.5,0.62,0.705,0.79,0.886,1,1.1];
