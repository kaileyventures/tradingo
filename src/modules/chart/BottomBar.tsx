export default function BottomBar({source,timezone}:{source:string;timezone:string}){
 return <footer className="bottombar"><span>{source}</span><span className="spacer"/>
 <span>{timezone}</span><span>Developed by Yallah Habibi</span></footer>}
