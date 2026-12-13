import * as T from 'three';
import {createWildFluid,fluidHeight,type WaterState} from './wildFluid';
import {atlasHeight,atlasWidth,terrainTiles,textureLocations} from './blockPack';

export const CHUNK_SIZE=16,WORLD_MIN_Y=-64,WORLD_MAX_Y=319,BEDROCK_ID=274;
// Wildermere's terrain and trees fit below this plane; builds in the upper
// air are sparse so Java's full height does not quadruple chunk allocations.
const SEA=3,GENERATED_TOP=47,H=GENERATED_TOP-WORLD_MIN_Y+1,AREA=CHUNK_SIZE*CHUNK_SIZE;
const DENSE_CELLS=H*AREA;
export type BlockId=number;
export type BlockDefinition={id:number;name:string;material:string};
export const creativeBlocks:readonly BlockDefinition[]=[
 {id:1,name:'Grass Block',material:'grass'},{id:2,name:'Dirt',material:'dirt'},
 {id:3,name:'Stone',material:'stone2'},{id:4,name:'Sand',material:'sand'},
 {id:5,name:'Oak Log',material:'wood'},{id:6,name:'Oak Leaves',material:'leaf'},
 {id:7,name:'Oak Planks',material:'planks'},{id:8,name:'Stone Bricks',material:'stone'},
 {id:9,name:'Glass',material:'glass'},{id:10,name:'Water',material:'wildWater'},
 {id:11,name:'Gold',material:'gold'},{id:12,name:'Red Block',material:'red'},
 {id:13,name:'Snow',material:'snow'},{id:14,name:'Cut Copper',material:'cutFresh'},
 {id:15,name:'Oxidized Cut Copper',material:'cutOxidized'},{id:16,name:'Blue Wool',material:'wool'},
];
// Generated blocks use an independent ID range; the creative palette can grow to 255.
const wildTiles={
  256:'gravel',257:'clay',258:'sandstone',259:'coarse_dirt',260:'deepslate',
  261:'coal_ore',262:'iron_ore',263:'spruce_log',264:'folio_spruce_leaves',
  265:'birch_log',266:'folio_birch_leaves',
  267:'short_grass',268:'poppy',269:'dandelion',270:'cornflower',271:'oxeye_daisy',
  272:'tall_grass_bottom',273:'tall_grass_top',274:'bedrock',
} as const;
const tileForWild=(id:number):string|undefined=>wildTiles[id as keyof typeof wildTiles];
export const isPlantBlock=(id:BlockId)=>id>=267&&id<=273;
const thinRedstone=new Set([281,283,284,285,286,287,288,297,298,299,301]);
export const isSolidBlock=(id:BlockId)=>id!==0&&id!==10&&!isPlantBlock(id)&&!thinRedstone.has(id);
export type Biome='meadow'|'woodland'|'taiga'|'dunes'|'highlands';
export const chunkCoord=(value:number)=>Math.floor(value/CHUNK_SIZE);
type Cell={x:number;y:number;z:number};
type Chunk={blocks:Uint16Array;tops:Int16Array;upper:Map<number,Map<number,BlockId>>};
type Hit={hit:Cell;adjacent:Cell;id:BlockId;distance:number};
const key=(cx:number,cz:number)=>cx+','+cz;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(t:number)=>t*t*(3-2*t);
const index=(lx:number,y:number,lz:number)=>(y-WORLD_MIN_Y)*AREA+lz*CHUNK_SIZE+lx;
function chunkBlock(chunk:Chunk,i:number):BlockId{
  if(i<DENSE_CELLS)return chunk.blocks[i]??0;
  return chunk.upper.get(i%AREA)?.get(WORLD_MIN_Y+Math.floor(i/AREA))??0;
}
function writeChunkBlock(chunk:Chunk,i:number,id:BlockId){
  if(i<DENSE_CELLS){chunk.blocks[i]=id;return;}
  const column=i%AREA,y=WORLD_MIN_Y+Math.floor(i/AREA);
  let values=chunk.upper.get(column);
  if(id){
    if(!values){values=new Map();chunk.upper.set(column,values);}
    values.set(y,id);
  }else if(values){
    values.delete(y);
    if(!values.size)chunk.upper.delete(column);
  }
}
const horizontalSteps=[[-1,0],[1,0],[0,-1],[0,1]] as const;
const sameCell=(a:Cell,b:Cell)=>a.x===b.x&&a.y===b.y&&a.z===b.z;

export function createChunkWorld(seed:string, extras:readonly BlockDefinition[]=[]){
 const seedInt=Array.from(seed).reduce((n,c)=>Math.imul(n^(c.codePointAt(0)??0),16777619),2166136261);
 const materialsById=new Map(creativeBlocks.map(def=>[def.id,def.material]));
 for(const def of extras)if(Number.isInteger(def.id)&&def.id>16&&(def.id<=255||def.id>=281&&def.id<=511))materialsById.set(def.id,def.material);
 const loaded=new Map<string,Chunk>(),scratch=new Map<string,Chunk>(),edits=new Map<string,Map<number,number>>();
 function hash(x:number,z:number,salt:number){
   let n=seedInt^Math.imul(x,0x1f123bb5)^Math.imul(z,0x5f356495)^Math.imul(salt,0x165667b1);
   n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
   return ((n^(n>>>16))>>>0)/4294967296;
 }
 function noise(x:number,z:number,salt:number){
   const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b);
   return lerp(lerp(hash(a,b,salt),hash(a+1,b,salt),u),lerp(hash(a,b+1,salt),hash(a+1,b+1,salt),u),v);
 }
 function climateAt(x:number,z:number){
   const heat=noise(x/89,z/89,94)*.77+noise(x/32,z/32,95)*.23;
   const damp=noise(x/77,z/77,85)*.79+noise(x/38,z/38,86)*.21;
   const relief=noise(x/120,z/120,87);
   return {heat,damp,relief};
 }
 function biomeAt(x:number,z:number):Biome{
   if(x*x+z*z<27*27)return 'meadow';
   const {heat,damp,relief}=climateAt(x,z);
   if(heat>.56&&damp<.49)return 'dunes';
   if(relief>.67)return 'highlands';
   if(heat<.44)return 'taiga';
   return damp>.52?'woodland':'meadow';
 }
 const lakeX=Math.floor(hash(0,0,10)*5)-2,lakeZ=-14-Math.floor(hash(0,0,11)*5);
 function surfaceAt(x:number,z:number){
   const distance=Math.hypot(x,z);
   if(distance<5)return 6;
   let height=2.5+noise(x/66,z/66,1)*12+noise(x/23,z/23,2)*7+noise(x/7,z/7,3)*2;
   const {heat,damp,relief}=climateAt(x,z);
   const blend=smooth(Math.min(1,Math.max(0,(distance-27)/23)));
   const dunes=smooth(Math.min(1,Math.max(0,(heat-.50)*5)))*smooth(Math.min(1,Math.max(0,(.53-damp)*7)));
   const ridge=smooth(Math.min(1,Math.max(0,(relief-.50)*3)));
   height+=blend*(ridge*ridge*12+dunes*(noise(x/13,z/13,98)*7-4));
   const riverDist=Math.abs(noise(x/104,z/104,4)-.51);
   if(riverDist<.075)height=lerp(SEA-4+(riverDist/.075)*5,height,smooth(riverDist/.075));
   const d=Math.hypot((x-lakeX)/8,(z-lakeZ)/12);
   if(d<1.65)height=lerp(-2+noise(x/8,z/8,8)*4,height,smooth(Math.min(1,Math.max(0,(d-.72)/.93))));
   if(distance<10)height=lerp(6,height,smooth((distance-5)/5));
   return Math.floor(height);
 }
 function caveField(x:number,z:number){
   const protectedSpawn=Math.hypot(x,z)<8;
   const band=noise(x/25,z/25,6), turn=noise(x/29,z/29,7),pocket=noise(x/10,z/10,12);
   // Two continuous winding tunnels plus narrower columns that sometimes reach a dry surface.
   const tunnelA=-12+(turn-.5)*17,tunnelB=-3+(band-.5)*15;
   const a=Math.abs(band-.51),b=Math.abs(turn-.52);
   const entrance=!protectedSpawn&&a<.075&&pocket>.58&&noise(x/46,z/46,19)>.53;
   return (y:number,top:number)=>{
     if(protectedSpawn||y<=WORLD_MIN_Y||y>=top)return false;
     if(entrance&&y>tunnelA-2&&a<.028+(y-top+10)*.0015&&b<.19)return true;
     if(y>top-3)return false;
     return (a<.07&&Math.abs(y-tunnelA)<1.65+(1-a/.07)*2.15)
       ||(b<.061&&Math.abs(y-tunnelB)<1.4+(1-b/.061)*1.76);
   };
 }
 const treeAt=(x:number,z:number,top:number,biome:Biome)=>{
   if(top<SEA+2||Math.hypot(x,z)<10||biome==='dunes'||top>27)return 0;
   const pick=hash(x,z,31),limit=biome==='woodland'?.955:biome==='taiga'?.957:biome==='highlands'?.988:.992;
   if(pick<limit)return 0;
   for(const [dx,dz] of horizontalSteps)if(hash(x+dx,z+dz,31)>pick)return 0;
   return (biome==='taiga'?6:4)+Math.floor(hash(x,z,32)*3);
 };
 function generate(cx:number,cz:number){
   const blocks=new Uint16Array(DENSE_CELLS),tops=new Int16Array(AREA);
   const ox=cx*CHUNK_SIZE,oz=cz*CHUNK_SIZE;
   for(let z=0;z<16;z++)for(let x=0;x<16;x++){
     const gx=ox+x,gz=oz+z,top=surfaceAt(gx,gz),cave=caveField(gx,gz),biome=biomeAt(gx,gz);
     const patch=noise(gx/8,gz/8,29);
     const shore=top<=SEA+1, snow=(biome==='highlands'&&top>=22)||(biome==='taiga'&&top>=16&&patch>.58);
     const cap=shore?(top<SEA-1&&patch>.56?257:biome==='highlands'?256:4):
       biome==='dunes'?4:snow?13:biome==='taiga'&&patch>.46?259:biome==='highlands'&&patch>.56?3:1;
     for(let y=WORLD_MIN_Y;y<top;y++){
       const depth=y-WORLD_MIN_Y;
       if(depth<5&&hash(gx,gz,2001+depth)<(5-depth)/5){
         blocks[index(x,y,z)]=BEDROCK_ID;continue;
       }
       if(cave(y,top))continue;
       let block=3;
       if(y===top-1)block=cap;
       else if(y>=top-3)block=cap===4?4:cap===256||cap===257?cap:2;
       else if(biome==='dunes'&&y>=top-6)block=258;
       else {
         if(y<0||y<8&&hash(gx,gz,310+y)<(8-y)/8)block=260;
         if(y<top-5&&y>WORLD_MIN_Y+4){
           const rolls=hash(gx+(y>>1)*213,gz,60+y);
           if(rolls>.991)block=y<3?262:261;
         }
       }
       blocks[index(x,y,z)]=block;
     }
     for(let y=top;y<SEA;y++)blocks[index(x,y,z)]=10;
     tops[z*16+x]=Math.max(top-1,SEA-1);
   }
   // A fixed two-block apron makes leaves agree across independently generated chunks.
   function plant(x:number,y:number,z:number,id:number){
     if(x<0||z<0||x>=16||z>=16||y>WORLD_MAX_Y)return;
     const i=index(x,y,z);
     if(id===5||id===263||id===265||blocks[i]===0){blocks[i]=id;tops[z*16+x]=Math.max(tops[z*16+x],y)}
   }
   for(let z=-2;z<18;z++)for(let x=-2;x<18;x++){
     const gx=ox+x,gz=oz+z;
     if(hash(gx,gz,31)<.955)continue;
     const top=surfaceAt(gx,gz),biome=biomeAt(gx,gz),h=treeAt(gx,gz,top,biome);
     if(!h)continue;
     const spruce=biome==='taiga'||biome==='highlands',birch=!spruce&&hash(gx,gz,83)>.63;
     const log=spruce?263:birch?265:5,leaf=spruce?264:birch?266:6;
     for(let y=0;y<h;y++)plant(x,top+y,z,log);
     for(let y=h-(spruce?5:3);y<=h+(spruce?1:0);y++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
       const dist=Math.abs(dx)+Math.abs(dz);
       if(spruce?dist>(y>=h?0:y>=h-2?1:2)+(y===h-4?1:0):dist+Math.max(0,y-h+2)>3.25)continue;
       plant(x+dx,top+y,z+dz,leaf);
     }
   }
   for(let z=0;z<16;z++)for(let x=0;x<16;x++){
     const gx=ox+x,gz=oz+z,top=surfaceAt(gx,gz);
     if(top<SEA+2||blocks[index(x,top-1,z)]!==1||blocks[index(x,top,z)]!==0||gx*gx+gz*gz<8)continue;
     const biome=biomeAt(gx,gz),pick=hash(gx,gz,123),patch=noise(gx/11,gz/11,125);
     const density=biome==='meadow'?.36:biome==='woodland'?.26:biome==='taiga'?.15:.12;
     if(pick>density*(.65+patch*.64))continue;
     if(pick<.05){plant(x,top,z,268+Math.floor(hash(gx,gz,126)*4));}
     else if(pick<.10&&blocks[index(x,top+1,z)]===0){
       plant(x,top,z,272);plant(x,top+1,z,273);
     }else plant(x,top,z,267);
   }
   return {blocks,tops,upper:new Map()};
 }

 function applyEdits(chunk:Chunk,changed:Map<number,number>|undefined){
   if(!changed)return chunk;
   for(const [i,b] of changed)writeChunkBlock(chunk,i,b);
   for(const i of changed.keys())recount(chunk,i%AREA);
   return chunk;
 }
 function recount(c:Chunk,p:number){
   const upper=c.upper.get(p);
   if(upper){let top=GENERATED_TOP;for(const y of upper.keys())top=Math.max(top,y);c.tops[p]=top;return;}
   let y=GENERATED_TOP;
   while(y>=WORLD_MIN_Y&&c.blocks[(y-WORLD_MIN_Y)*AREA+p]===0)y--;
   c.tops[p]=y;
 }
 function readChunk(cx:number,cz:number){
   const k=key(cx,cz);
   const active=loaded.get(k);if(active)return active;
   let c=scratch.get(k);if(c){scratch.delete(k);scratch.set(k,c);return c;}
   c=applyEdits(generate(cx,cz),edits.get(k));
   scratch.set(k,c);
   if(scratch.size>10){const oldest=scratch.keys().next().value;if(oldest!==undefined)scratch.delete(oldest);}
   return c;
 }
 function ensureChunk(cx:number,cz:number){
   const k=key(cx,cz),c=readChunk(cx,cz);
   scratch.delete(k);loaded.set(k,c);return c;
 }
 function unloadChunk(cx:number,cz:number){
   const k=key(cx,cz);loaded.delete(k);scratch.delete(k);
 }
 function rawBlock(x:number,y:number,z:number):BlockId{
   if(y<WORLD_MIN_Y||y>WORLD_MAX_Y)return 0;
   const cx=chunkCoord(x),cz=chunkCoord(z);
   return chunkBlock(readChunk(cx,cz),index(x-cx*16,y,z-cz*16));
 }
 const water=createWildFluid(WORLD_MIN_Y,WORLD_MAX_Y,(x,y,z)=>{
   const id=rawBlock(x,y,z);return id===10?'source':isSolidBlock(id)?'solid':'open';
 });
 const waterState=water.state;
 function waterSurface(x:number,y:number,z:number){
   const state=waterState(x,y,z);return state<0?null:y+(waterState(x,y+1,z)>=0?1:fluidHeight(state));
 }
 function getBlock(x:number,y:number,z:number):BlockId{
   const id=rawBlock(x,y,z);
   return !isSolidBlock(id)&&id!==10&&water.flow(x,y,z)>=0?10:id;
 }
 function setBlock(x:number,y:number,z:number,id:BlockId){
   if(![x,y,z,id].every(Number.isSafeInteger)||y<=WORLD_MIN_Y||y>WORLD_MAX_Y||id!==0&&!materialsById.has(id))return false;
   const cx=chunkCoord(x),cz=chunkCoord(z),k=key(cx,cz);
   const c=readChunk(cx,cz),i=index(x-cx*16,y,z-cz*16);
   const old=chunkBlock(c,i);
   if(old===id||old===BEDROCK_ID||id===BEDROCK_ID)return false;
   let changed=edits.get(k);
   if(!changed){changed=new Map();edits.set(k,changed);}
   changed.set(i,id);writeChunkBlock(c,i,id);
   // Keep authored two-block plants and their supports coherent after creative edits.
   const companion=old===272&&y<WORLD_MAX_Y&&chunkBlock(c,i+AREA)===273?i+AREA:
     old===273&&y>WORLD_MIN_Y&&chunkBlock(c,i-AREA)===272?i-AREA:-1;
   if(companion>=0){changed.set(companion,0);writeChunkBlock(c,companion,0)}
   if(id===0&&y<WORLD_MAX_Y&&isPlantBlock(chunkBlock(c,i+AREA))){
     const tall=chunkBlock(c,i+AREA)===272;
     changed.set(i+AREA,0);writeChunkBlock(c,i+AREA,0);
     if(tall&&y+2<=WORLD_MAX_Y&&chunkBlock(c,i+AREA*2)===273){changed.set(i+AREA*2,0);writeChunkBlock(c,i+AREA*2,0);}
   }
   recount(c,i%AREA);water.edited(x,y,z);return true;
 }
 function hitTest(origin:T.Vector3,direction:T.Vector3,max=6,includeWater=false):Hit|null{
   const ox=origin.x+.5,oy=origin.y,oz=origin.z+.5;
   let x=Math.floor(ox),y=Math.floor(oy),z=Math.floor(oz),distance=0;
   const dx=direction.x,dy=direction.y,dz=direction.z;
   if(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<1e-9)return null;
   const sx=dx>=0?1:-1,sy=dy>=0?1:-1,sz=dz>=0?1:-1;
   const tx=dx===0?Infinity:Math.abs(1/dx),ty=dy===0?Infinity:Math.abs(1/dy),tz=dz===0?Infinity:Math.abs(1/dz);
   let ax=dx===0?Infinity:(dx>0?x+1-ox:ox-x)*tx;
   let ay=dy===0?Infinity:(dy>0?y+1-oy:oy-y)*ty;
   let az=dz===0?Infinity:(dz>0?z+1-oz:oz-z)*tz;
   let previous={x,y,z};
   for(let i=0;i<64&&distance<=max;i++){
     const id=getBlock(x,y,z),hit={x,y,z};
     if(id!==0&&id!==10&&!sameCell(previous,hit))return {hit,adjacent:previous,id,distance};
     if(includeWater&&id===10&&waterState(x,y,z)===0){
       const high=waterSurface(x,y,z)??y;
       const end=Math.min(ax,ay,az,max);
       const entry=oy+dy*distance;
       const d=entry<=high?distance:dy<0?(high-oy)/dy:Infinity;
       if(d<=end)return {hit,adjacent:previous,id,distance:d};
     }
     previous=hit;
     if(ax<=ay&&ax<=az){distance=ax;ax+=tx;x+=sx;}
     else if(ay<=az){distance=ay;ay+=ty;y+=sy;}
     else{distance=az;az+=tz;z+=sz;}
   }
   return null;
 }

 const faces=[
   {step:[ 1,0,0], vertices:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]], shade:.92},
   {step:[-1,0,0], vertices:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]], shade:.83},
   {step:[0, 1,0], vertices:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]], shade:1},
   {step:[0,-1,0], vertices:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]], shade:.67},
   {step:[0,0, 1], vertices:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]], shade:.96},
   {step:[0,0,-1], vertices:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]], shade:.86},
 ] as const;
 const uv=[0,0,1,0,1,1,0,1] as const;
 const grassTints:Record<Biome,readonly [number,number,number]>={
   meadow:[1,1.04,.95],woodland:[.90,.96,.79],taiga:[.83,.93,1.04],dunes:[1.04,.94,.72],highlands:[.85,.94,1]
 };
 const plantQuads=[
   [[-.36,0,-.36],[.36,0,.36],[.36,1,.36],[-.36,1,-.36]],
   [[.36,0,-.36],[-.36,0,.36],[-.36,1,.36],[.36,1,-.36]]
 ] as const;
 function texUV(out:number[],name:string|undefined){
   const tile=name?textureLocations[name]:undefined;
   if(!tile){out.push(...uv);return;}
   const [tx,ty]=tile;
   for(let j=0;j<8;j+=2)out.push((tx+.05+uv[j]*15.9)/atlasWidth,(atlasHeight-ty-15.95+uv[j+1]*15.9)/atlasHeight);
 }
 function faceTile(id:number,faceY:number){
   if(id===1)return faceY>0?'folio_grass_top':faceY<0?'dirt':'folio_grass_side';
   if(id===6)return 'folio_oak_leaves';
   if(id===5||id===263||id===265){
     const name=id===5?'oak_log':id===263?'spruce_log':'birch_log';
     return faceY?name+'_top':name;
   }
   const material=materialsById.get(id);
   if(material==='pack:honey_block_side'&&faceY)return faceY>0?'honey_block_top':'honey_block_bottom';
   return tileForWild(id)??(material?.startsWith('pack:')?material.slice(5):material?terrainTiles[material]:undefined);
 }
 type MeshData={p:number[];n:number[];uv:number[];idx:number[];col:number[]};
 function meshChunk(cx:number,cz:number,materials:Readonly<Record<string,T.Material>>){
   const chunk=ensureChunk(cx,cz);
   const neighbors=[readChunk(cx-1,cz),readChunk(cx+1,cz),readChunk(cx,cz-1),readChunk(cx,cz+1)];
   const groups=new Map<number|string,MeshData>(),ox=cx*16,oz=cz*16;
   const localRaw=(x:number,y:number,z:number)=>{
     if(y<WORLD_MIN_Y)return 3;
     if(y>WORLD_MAX_Y)return 0;
     if(x<0)return chunkBlock(neighbors[0],index(15,y,z));
     if(x>=16)return chunkBlock(neighbors[1],index(0,y,z));
     if(z<0)return chunkBlock(neighbors[2],index(x,y,15));
     if(z>=16)return chunkBlock(neighbors[3],index(x,y,0));
     return chunkBlock(chunk,index(x,y,z));
   };
   function localWater(x:number,y:number,z:number,id=localRaw(x,y,z)):WaterState{
     return id===10?0:isSolidBlock(id)?-1:water.flow(ox+x,y,oz+z);
   }
   function local(x:number,y:number,z:number){
     const id=localRaw(x,y,z);
     return localWater(x,y,z,id)>=0?10:id;
   }
   const cellHeight=(x:number,y:number,z:number,state:WaterState)=>local(x,y+1,z)===10?1:fluidHeight(state);
   // Cache occlusion flags once per chunk; hot neighbor lookups need no material map.
   const visibleThrough=new Uint8Array(512);
   visibleThrough[0]=visibleThrough[9]=visibleThrough[10]=1;
   for(let id=267;id<=273;id++)visibleThrough[id]=1;
   for(const id of thinRedstone)visibleThrough[id]=1;
   for(const [id,key] of materialsById)if(materials[key]?.transparent)visibleThrough[id]=1;
   const useAtlas=!!materials['world:atlas'];
   const dataFor=(key:number|string)=>{
     let data=groups.get(key);
     if(!data){data={p:[],n:[],uv:[],idx:[],col:[]};groups.set(key,data);}
     return data;
   };
   for(let z=0;z<16;z++)for(let x=0;x<16;x++){
     let tint:readonly [number,number,number]|undefined;
     const biomeTint=()=>tint??=grassTints[biomeAt(ox+x,oz+z)];
     const column=z*16+x,flowTop=water.highest(ox+x,oz+z);
     const denseTop=Math.max(Math.min(chunk.tops[column],GENERATED_TOP),flowTop);
     const high=chunk.upper.get(column);
     const sparse=high?[...high.keys()].filter(y=>y>denseTop):[];
     for(let n=WORLD_MIN_Y;n<=denseTop+sparse.length;n++){
       const y=n<=denseTop?n:sparse[n-denseTop-1];
       const raw=chunkBlock(chunk,index(x,y,z));
       const state=localWater(x,y,z,raw),id=state>=0?10:raw;if(!id||id>=281&&id<=306)continue;
       const waterTop=id===10?cellHeight(x,y,z,state):1;
       if(isPlantBlock(id)){
         if(!materials['world:plants'])continue;
         const d=dataFor('world:plants'),col=id===267||id>=272?biomeTint().map((n,i)=>n*[.40,.94,.26][i]):[1,1,1];
         for(const quad of plantQuads){
           const begin=d.p.length/3;
           for(const [vx,vy,vz] of quad){
             d.p.push(x+vx,y+vy,z+vz);d.n.push(0,.85,.52);d.col.push(...col);
           }
           texUV(d.uv,tileForWild(id));d.idx.push(begin,begin+1,begin+2,begin,begin+2,begin+3);
         }
         continue;
       }
       for(const face of faces){
         const [dx,dy,dz]=face.step,next=local(x+dx,y+dy,z+dz);
         const nextState=id===10&&next===10?localWater(x+dx,y+dy,z+dz):-1;
         const nextTop=nextState>=0&&!dy?cellHeight(x+dx,y,z+dz,nextState):0;
         if(id===10){
           // Draw the exposed height of a waterfall or a step, not an internal face.
           if(dy>0&&next===10||dy<0&&next!==0&&!isPlantBlock(next)||
              !dy&&(nextTop>=waterTop||next!==10&&isSolidBlock(next)))continue;
         }else if(next===id||!visibleThrough[next])continue;
         const tile=faceTile(id,dy),atlas=useAtlas&&!visibleThrough[id]&&!!tile&&!!textureLocations[tile];
         const d=dataFor(atlas?'world:atlas':id),begin=d.p.length/3;
         const shade=face.shade;
         const col=id===1&&dy!==-1?biomeTint():[1,1,1];
         for(const [vx,vy,vz] of face.vertices){
           d.p.push(x+vx-.5,y+(id===10?(vy?waterTop:nextTop):vy),z+vz-.5);
           d.n.push(dx,dy,dz);d.col.push(shade*col[0],shade*col[1],shade*col[2]);
         }
         texUV(d.uv,atlas?tile:undefined);
         d.idx.push(begin,begin+1,begin+2,begin,begin+2,begin+3);
       }
     }
   }
   const group=new T.Group(),geometries:T.BufferGeometry[]=[];
   group.name='Wildermere '+cx+','+cz;group.position.set(ox,0,oz);
   for(const [id,d] of groups){
     const material=typeof id==='string'?materials[id]:materials[materialsById.get(id)??'']??materials.stone2;
     if(!material)continue;
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(d.p,3));
     geo.setAttribute('normal',new T.Float32BufferAttribute(d.n,3));
     geo.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));
     geo.setAttribute('color',new T.Float32BufferAttribute(d.col,3));
     geo.setIndex(d.idx);geo.computeBoundingSphere();
     const mesh=new T.Mesh(geo,material);
     if(id===10)mesh.renderOrder=1;
     group.add(mesh);geometries.push(geo);
   }
   return {group,dispose(){for(const g of geometries)g.dispose();group.clear();}};
 }
 return {seed,spawn:{x:0,y:6,z:0},getBlock,setBlock,hitTest,ensureChunk,unloadChunk,meshChunk,surfaceAt,biomeAt,
   waterState,waterSurface,tickWater:water.tick,waterPending:water.pending,
   editedChunks:()=>edits.size,loadedChunks:()=>loaded.size};
}
export type ChunkWorld=ReturnType<typeof createChunkWorld>;

