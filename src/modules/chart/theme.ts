export type ChartTheme='dark'|'light';
export const THEMES={
 dark:{bg:'#111521',panel:'#171d2e',panel2:'#1e263d',border:'#252e47',grid:'#1e263d',text:'#d7dee9',muted:'#98a3b3',up:'#26c6da',down:'#e91e63',upBorder:'#26c6da',downBorder:'#e91e63',accent:'#0fa35c'},
 light:{bg:'#ffffff',panel:'#f5f7f5',panel2:'#eef3ef',border:'#dce6e0',grid:'#dce6e0',text:'#14231c',muted:'#5a6e64',up:'#4db6ac',down:'#ef5350',upBorder:'#00796b',downBorder:'#d32f2f',accent:'#0fa35c'}} as const;
export type ThemeColors=typeof THEMES.dark;
