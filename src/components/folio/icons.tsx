const art:Record<string,string[]> = {
  book:['.aaaaaaa.','.abbbbba.','.abcccba.','.abbbbba.','.abcccba.','.abbbbba.','.abcbcba.','.aaaaaaa.'],
  cabin:['....a....','...aba...','..abbba..','.abbbbba.','aabbbbbaa','..cdedc..','..cdedc..','..ccdcc..'],
  trophy:['..aaaaa..','.abababa.','.abababa.','..abbba..','...aba...','...aba...','..abbba..','.aaaaaaa.'],
  lab:['...aaa...','....a....','....a....','...aba...','..accca..','..accca..','..accba..','...aaa...'],
  gem:['...aaa...','..abcca..','.abcccc a.','abcccccca','abcccccba','.acccbba.','..abcba..','...aaa...'],
  star:['....a....','...aba...','aabababaa','.abcccba.','..accba..','.abbcbba.','.aa...aa.'],
  shield:['.aaaaaaa.','.abbbbba.','.abbcbba.','.abcccba.','..abcba..','..abbba..','...aba...','....a....'],
  compass:['...aaa...','..abbba..','.abbcbba.','abbbcb bba','abbcdbbba','.abdbbba.','..abbba..','...aaa...'],
  door:['..aaaaa..','..abbba..','..abcca..','..abcca..','..abcba..','..abcca..','..abcca..','..aaaaa..'],
};
const palettes:Record<string,string[]>={book:['#654b27','#eee2a3','#a98c5b'],cabin:['#57371f','#a1612e','#bd9163','#835430','#9acddb'],trophy:['#73501b','#f8cb42'],gem:['#226b69','#cffbf2','#47e2ce'],lab:['#404f64','#e9f8e6','#ad61d6'],star:['#744c28','#ffd161','#ffed9f'],shield:['#24394c','#587985','#96cbd5'],compass:['#292d34','#d6d8cf','#fb4649','#373b40'],door:['#593620','#a0663a','#d8a65e']};
export function Icon({name}:{name:string}){
  const lines=art[name]??art.book,p=palettes[name]??palettes.book;
  return <svg viewBox="0 0 9 8" shapeRendering="crispEdges" aria-hidden="true">{lines.flatMap((line,y)=>[...line.replaceAll(' ','')].map((c,x)=>c==='.'?null:<rect key={y*10+x} x={x} y={y} width={1} height={1} fill={p[c.charCodeAt(0)-97]}/>))}</svg>;
}
export function Player(){
 return <svg viewBox="0 0 43 70" shapeRendering="crispEdges" aria-label="Pixel character based on Bixpurr’s reference" role="img">
  <ellipse cx="21" cy="67" rx="16" ry="2.4" fill="#26282c"/>
  <path fill="#0e1520" d="M12 8h20v17H12zM14 27h17v25H14zM14 51h7v13h-7zM23 51h8v13h-8z"/>
  <path fill="#3d4650" d="M28 10h5v14h-5zM28 27h4v33h-4z"/>
  <path fill="#fd4a4f" d="M10 11h3V8h4V5h12v3h5v4h-4V9H18v3h-5v3h-3z"/>
  <path fill="#ffce4c" d="M12 12h6V9h12v3h4v3h-4v-3H18v3h-6z"/>
  <path fill="#49eee8" d="M15 16h4v4h-4zM25 15h4v4h-4zM18 30h2v6h-2zM24 30h2v6h-2zM8 45h6v4H8zM31 45h7v4h-7zM13 61h8v5h-8zM23 61h9v5h-9z"/>
  <path fill="#adb2bb" d="M8 29h6v16H8zM31 29h6v16h-6z"/>
  <path fill="#e0e3e4" d="M8 30h3v12H8zM31 30h3v12h-3z"/>
  <path fill="#767f89" d="M10 33h4v3h-4zM34 32h3v6h-3z"/>
  <path fill="#a58bf5" d="M16 64h5v2h-5zM26 64h5v2h-5z"/>
 </svg>
}
export function Brand({name}:{name:string}){
  if(name==='GitHub')return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.55.1.75-.24.75-.53v-2.13c-3.06.66-3.7-1.3-3.7-1.3-.5-1.25-1.22-1.59-1.22-1.59-1-.68.07-.67.07-.67 1.11.08 1.7 1.14 1.7 1.14.99 1.69 2.59 1.2 3.22.92.1-.72.39-1.2.7-1.48-2.44-.28-5.01-1.22-5.01-5.47 0-1.2.43-2.2 1.14-2.98-.11-.28-.49-1.4.11-2.92 0 0 .93-.3 3.05 1.14a10.6 10.6 0 0 1 5.56 0c2.11-1.44 3.04-1.14 3.04-1.14.6 1.53.22 2.65.11 2.92.72.78 1.14 1.78 1.14 2.98 0 4.26-2.57 5.19-5.03 5.47.4.34.75 1 .75 2.02v3c0 .29.2.64.76.53A11.1 11.1 0 0 0 12 .9Z"/></svg>;
  if(name==='LinkedIn')return <svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="3" fill="#0878ad"/><path fill="#fff" d="M5 9h3v10H5zM6.5 4.8a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM10 9h3v1.4a3.4 3.4 0 0 1 6 2.3V19h-3v-5.5c0-2.4-3-2.4-3 0V19h-3z"/></svg>;
  if(name==='Instagram')return <svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#bd477f"/><g fill="none" stroke="#fff" strokeWidth="1.6"><rect x="4.5" y="4.5" width="15" height="15" rx="4"/><circle cx="12" cy="12" r="3.5"/></g><circle cx="16.6" cy="7.6" r="1" fill="#fff"/></svg>;
  return <Icon name="book"/>;
}
