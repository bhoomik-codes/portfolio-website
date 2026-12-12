// Geometry-only decoder for the Litematica block palette and packed longs.
// Author / timestamps / entities / block-entity data never leave this parser.
export type LitematicData={
  width:number;height:number;length:number;
  palette:[string,Record<string,string>][];data:string;
  targets:{x:number;y:number;z:number}[];
};
export const litematicLimits={compressed:2*1024*1024,inflated:8*1024*1024,axis:128,volume:262144,blocks:50000,targets:128,regions:48} as const;
type Nbt=number|string|Uint8Array|Compound|Compound[];
type Compound=Map<string,Nbt>;
type Scope='root'|'regions'|'region'|'position'|'state'|'props'|'skip';
const error=(message='The Litematica file is malformed or incomplete.'):never=>{throw new Error(message)};
class Reader{
  private p=0; private work=0;
  private readonly view:DataView;
  private readonly utf=new TextDecoder();
  constructor(private readonly data:Uint8Array){this.view=new DataView(data.buffer,data.byteOffset,data.byteLength)}
  private need(n:number){
    const pos=this.p;
    if(!Number.isSafeInteger(n)||n<0||pos+n>this.data.length)error();
    this.p+=n;
    return pos;
  }
  private u8(){return this.view.getUint8(this.need(1))}
  private i32(){return this.view.getInt32(this.need(4))}
  private string(keep:boolean){
    const length=this.view.getUint16(this.need(2)),p=this.need(length);
    if(keep&&length>512)error('A Litematica block state name is too long.');
    return keep?this.utf.decode(this.data.subarray(p,p+length)):'';
  }
  private compound(scope:Scope,depth:number):Compound{
    const map:Compound=new Map();
    for(;;){
      const tag=this.u8();
      if(!tag)return map;
      const key=this.string(scope!=='skip');
      let expected=0,child:Scope='skip';
      if(scope==='root'){
        if(key==='Version')expected=3;
        if(key==='Regions'){expected=10;child='regions'}
      }else if(scope==='regions'){
        if(map.size>=litematicLimits.regions)error('There are too many Litematica regions.');
        expected=10;child='region';
      }else if(scope==='region'){
        if(key==='Position'||key==='Size'){expected=10;child='position'}
        if(key==='BlockStatePalette'){expected=9;child='state'}
        if(key==='BlockStates')expected=12;
      }else if(scope==='position'&&['x','y','z'].includes(key))expected=3;
      else if(scope==='state'){
        if(key==='Name')expected=8;
        if(key==='Properties'){expected=10;child='props'}
      }else if(scope==='props'){
        if(map.size>=64)error('A Litematica palette entry has too many properties.');
        expected=8;
      }
      if(expected&&(tag!==expected||map.has(key)))error();
      const value=this.payload(tag,child,!!expected,depth+1);
      if(expected)map.set(key,value);
    }
  }
  private payload(tag:number,scope:Scope,keep:boolean,depth:number):Nbt{
    if(++this.work>300000||depth>24)error('This file has too much nested NBT.');
    switch(tag){
      case 1:return this.u8();
      case 2:this.need(2);return 0;
      case 3:return this.i32();
      case 4:case 6:this.need(8);return 0;
      case 5:this.need(4);return 0;
      case 8:return this.string(keep);
      case 7:case 11:case 12:{
        const count=this.i32(),length=count*(tag===12?8:tag===11?4:1),start=this.need(length);
        return keep?this.data.subarray(start,start+length):0;
      }
      case 10:return this.compound(scope,depth);
      case 9:{
        const item=this.u8(),n=this.i32();
        if(n<0||item>12||(!item&&n))error();
        if(keep){
          if(item!==10||n<1||n>4096)error('Invalid Litematica block palette.');
          return Array.from({length:n},()=>this.payload(10,scope,true,depth+1) as Compound);
        }
        const stride=([0,1,2,4,8,4,8] as const)[item];
        if(stride)this.need(n*stride);
        else for(let i=0;i<n;i++)this.payload(item,'skip',false,depth+1);
        return 0;
      }
      default:return error();
    }
  }
  read(){
    if(this.u8()!==10)error();
    this.string(false);
    const root=this.payload(10,'root',true,0) as Compound;
    if(this.p!==this.data.length)error();
    return root;
  }
}
async function inflate(file:Blob){
  if(!file.size||file.size>litematicLimits.compressed)error('Litematica files must be under 2 MB.');
  const bytes=new Uint8Array(await file.slice(0,3).arrayBuffer());
  if(bytes[0]!==0x1f||bytes[1]!==0x8b||bytes[2]!==8)error('Expected a gzip-compressed .litematic file.');
  if(typeof DecompressionStream==='undefined')error('This browser does not support gzip schematic previews.');
  const reader=file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const chunks:Uint8Array[]=[];let size=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>litematicLimits.inflated){
        await reader.cancel().catch(()=>{});
        error('The Litematica file expands past 8 MB.');
      }
      chunks.push(value);
    }
  }catch(e){if(size>litematicLimits.inflated)throw e;error('Could not decompress the Litematica file.')}
  finally{reader.releaseLock();}
  const result=new Uint8Array(size);let start=0;
  for(const bytes of chunks){result.set(bytes,start);start+=bytes.length;}
  return result;
}

type PaletteState=LitematicData['palette'][number];
type Vec=[number,number,number];
type Region={origin:Vec; size:Vec; packed:DataView; bits:number; ids:number[]};
const airNames=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air','minecraft:structure_void']);
function vec(tag:Nbt|undefined):Vec{
  if(!(tag instanceof Map))return error();
  return ['x','y','z'].map(axis=>{
    const n=tag.get(axis);
    if(typeof n!=='number'||!Number.isInteger(n))return error();
    return n;
  }) as Vec;
}
function paletteState(item:Compound):PaletteState{
  const name=item.get('Name'),properties=item.get('Properties');
  if(typeof name!=='string'||!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(name))return error('A block has an invalid namespaced ID.');
  if(airNames.has(name))return ['minecraft:air',{}];
  const props:Record<string,string>={};
  if(properties instanceof Map)for(const [key,value] of [...properties].sort(([a],[b])=>a<b?-1:a>b?1:0)){
    if(!/^[a-z0-9_]+$/.test(key)||['__proto__','constructor','prototype'].includes(key)||typeof value!=='string'||!/^[a-z0-9_-]+$/.test(value))return error('A block has an invalid state property.');
    props[key]=value;
  }
  return [name,props];
}
export async function decodeLitematic(file:Blob):Promise<LitematicData>{
  const doc=new Reader(await inflate(file)).read();
  const version=doc.get('Version'),regions=doc.get('Regions');
  if(typeof version!=='number'||version<5||version>7||!(regions instanceof Map)||regions.size<1)
    return error('Expected a Litematica v5–v7 file with at least one region.');
  const all:Region[]=[],palette:PaletteState[]=[['minecraft:air',{}]];
  const stateIds=new Map([[JSON.stringify(palette[0]),0]]);
  const low:Vec=[Infinity,Infinity,Infinity],high:Vec=[-Infinity,-Infinity,-Infinity];
  let scanned=0;
  for(const region of regions.values()){
    if(!(region instanceof Map))return error();
    const pos=vec(region.get('Position')),signed=vec(region.get('Size')),
      states=region.get('BlockStatePalette'),bytes=region.get('BlockStates');
    if(!Array.isArray(states)||!(bytes instanceof Uint8Array))return error();
    const size=signed.map(Math.abs) as Vec;
    if(size.some(v=>!v||v>litematicLimits.axis))return error('Litematica regions must be 128 blocks or less per axis.');
    const cells=size[0]*size[1]*size[2];
    scanned+=cells;
    if(scanned>litematicLimits.volume)return error('The Litematica regions contain too many cells.');
    const origin=pos.map((v,i)=>v+Math.min(0,signed[i]+1)) as Vec;
    origin.forEach((v,i)=>{low[i]=Math.min(low[i],v);high[i]=Math.max(high[i],v+size[i]-1);});
    const ids=states.map(state=>{
      const parsed=paletteState(state),key=JSON.stringify(parsed);
      const existing=stateIds.get(key);
      if(existing!==undefined)return existing;
      if(palette.length>=256)return error('This build has more than 256 unique render states.');
      const id=palette.length;palette.push(parsed);stateIds.set(key,id);return id;
    });
    const bits=Math.max(2,Math.ceil(Math.log2(states.length)));
    if(bytes.byteLength!==Math.ceil(cells*bits/64)*8)return error('Unexpected size for the packed Litematica block indices.');
    all.push({origin,size,packed:new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),bits,ids});
  }
  const [width,height,length]=high.map((n,i)=>n-low[i]+1);
  const volume=width*height*length;
  if(Math.max(width,height,length)>litematicLimits.axis||volume>litematicLimits.volume)return error('The combined Litematica build is too large.');
  const data=new Uint8Array(volume);
  for(const {origin,size,packed,bits,ids} of all){
    const [w,h,l]=size, cells=w*h*l, mask=(BigInt(1)<<BigInt(bits))-BigInt(1);
    let a=packed.getBigUint64(0),b=BigInt(0),current=0;
    for(let i=0;i<cells;i++){
      const bit=bits*i,word=Math.floor(bit/64),offset=bit%64;
      if(word!==current){current=word;a=packed.getBigUint64(word*8)}
      let packedIndex=a>>BigInt(offset);
      if(offset+bits>64){b=packed.getBigUint64((word+1)*8);packedIndex|=b<<BigInt(64-offset)}
      const id=ids[Number(packedIndex&mask)];
      if(id===undefined)return error('A Litematica block refers to a missing palette entry.');
      if(!id)continue; // overlapping air never erases solid geometry
      const x=i%w+origin[0]-low[0],y=Math.floor(i/(w*l))+origin[1]-low[1],z=Math.floor(i/w)%l+origin[2]-low[2];
      const index=(y*length+z)*width+x;
      if(data[index]&&data[index]!==id)return error('Two Litematica regions contain different blocks in the same position.');
      data[index]=id;
    }
  }
  const target=new Set<number>();
  palette.forEach(([name],index)=>{if(name==='minecraft:target')target.add(index)});
  let blocks=0,rle='';
  const targets:LitematicData['targets']=[];
  for(let next=0;next<volume;){
    const id=data[next],start=next;
    while(++next<volume&&data[next]===id&&next-start<256){}
    if(id)blocks+=next-start;
    if(blocks>litematicLimits.blocks)return error('This Litematica build contains over 50,000 visible blocks.');
    if(target.has(id))for(let i=start;i<next;i++){
      if(targets.length>=litematicLimits.targets)return error('This Litematica build contains over 128 Target Blocks.');
      targets.push({x:i%width,y:Math.floor(i/(width*length)),z:Math.floor(i/width)%length});
    }
    rle+=String.fromCharCode(next-start-1,id);
  }
  if(!blocks)return error('This Litematica selection contains no visible blocks.');
  return {width,height,length,palette,data:btoa(rle),targets};
}

