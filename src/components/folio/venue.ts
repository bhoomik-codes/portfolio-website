import type {CabinData} from './homeBuild';
import {spots} from './data';
import type {Spot,WorldId} from './data';
type Point={x:number;y:number;z:number};
type Decoded=CabinData&{targets:Point[]};
export type VenueConfig={url:string;format:'litematic'|'schem';spawn?:Point&{yaw?:number};border?:number;markers?:Record<string,number>};
export type VenueBuild={structure:Decoded;exhibits:Spot[];spawn?:VenueConfig['spawn'];border?:number;unsupported?:string[]};
const base='/portfolio-website/folio/worlds/';
export const venueConfigs:Partial<Record<WorldId,VenueConfig>>={
 home:{url:base+'bixpurr-cabin.litematic',format:'litematic',spawn:{x:23,y:1,z:39,yaw:0},border:11,markers:{'23,2,19':0,'17,2,25':1,'29,2,25':2}},
 lab:{url:base+'bixpurr-redstone-lab.schem',format:'schem',spawn:{x:21,y:1,z:49,yaw:0},border:0,markers:{
   '7,2,19':0,'12,2,19':1,'7,2,25':2,'12,2,25':3,'7,2,31':4,
   '31,2,31':5,'36,2,31':6,'31,2,38':7,'36,2,38':8,'31,2,23':9,'36,2,23':10,
   '18,2,13':11,'24,2,13':12,
 }},
};
async function openFile(file:Blob,format:VenueConfig['format']):Promise<Decoded>{
 if(format==='litematic'){const {decodeLitematic}=await import('./litematic');return decodeLitematic(file)}
 const {importSchematic}=await import('./schematic'),s=await importSchematic(file);
 const palette:CabinData['palette']=[['minecraft:air',{}]],lookup=new Map<string,number>();
 const {width,length,height}=s,raw=new Uint8Array(width*length*height);
 for(const b of s.blocks){
   const key=b.id+JSON.stringify(b.properties??{});
   let id=lookup.get(key);
   if(id===undefined){id=palette.length;if(id>255)throw new Error('This preview supports up to 256 block states.');palette.push([b.id,b.properties??{}]);lookup.set(key,id)}
   raw[(b.y*length+b.z)*width+b.x]=id;
 }
 let rle='';
 for(let i=0;i<raw.length;){
   let n=1;while(n<256&&i+n<raw.length&&raw[i+n]===raw[i])n++;
   rle+=String.fromCharCode(n-1,raw[i]);i+=n;
 }
 return {width,length,height,palette,data:btoa(rle),targets:s.targets};
}
export {openFile as openVenueFile};
export function markerExhibits(s:Decoded,entries:Spot[],mapping:Record<string,number>){
 return s.targets.map((p,i)=>{
   const match=entries[mapping[`${p.x},${p.y},${p.z}`]];
   return {...(match??{title:'Target '+(i+1),detail:'Choose an exhibit for this marker in Creator Studio.',icon:'gem',color:'#ffbf77'}),x:p.x-Math.floor(s.width/2),y:p.y-.83,z:p.z-Math.floor(s.length/2)};
 });
}
const loaded=new Map<string,Promise<Decoded>>();
export async function loadVenue(id:WorldId):Promise<VenueBuild|undefined>{
 const conf=venueConfigs[id];if(!conf)return;
 const structure=await loadVenueUrl(conf.url,conf.format);
 const exhibits=markerExhibits(structure,spots[id],conf.markers??{});
 // Keep authored discovery IDs stable even when the importer returns markers in scan order.
 const order=new Map(Object.values(conf.markers??{}).map(i=>[spots[id][i]?.title,i]));
 exhibits.sort((a,b)=>(order.get(a.title)??Infinity)-(order.get(b.title)??Infinity));
 return {structure,spawn:conf.spawn,border:conf.border,exhibits};
}
export async function loadVenueUrl(input:string,format?:VenueConfig['format']):Promise<Decoded>{
 const url=new URL(input,location.href);
 const kind=format??(url.pathname.toLowerCase().endsWith('.litematic')?'litematic':url.pathname.toLowerCase().endsWith('.schem')?'schem':null);
 if(!kind)throw new Error('Paste a raw .litematic or .schem file link.');
 if(url.protocol!=='https:'&&url.origin!==location.origin)throw new Error('Use a HTTPS schematic link.');
 let pending=loaded.get(url.href);
 if(!pending){
   if(loaded.size>=6){const old=loaded.keys().next().value;if(old)loaded.delete(old);}
   pending=(async()=>{
     let req:Response;
     try{req=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});}catch{throw new Error('Could not read this link. Use a raw HTTPS file that allows browser access, or import the file directly.');}
     if(!req.ok||!req.body)throw new Error('Could not download the room schematic.');
     const reader=req.body.getReader(),parts:Uint8Array<ArrayBuffer>[]=[];
     let bytes=0;
     try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2*1024*1024){void reader.cancel();throw new Error('Room file exceeds the 2 MB limit.')}parts.push(Uint8Array.from(value))}}
     finally{reader.releaseLock()}
     return openFile(new Blob(parts),kind);
   })();
   loaded.set(url.href,pending);
   void pending.catch(()=>{if(loaded.get(url.href)===pending)loaded.delete(url.href)});
 }
 return pending;
}
