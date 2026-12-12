import * as T from 'three';

export const CHUNK_SIZE=16,WORLD_MIN_Y=-24,WORLD_MAX_Y=80;
const SEA=3,H=WORLD_MAX_Y-WORLD_MIN_Y+1,AREA=CHUNK_SIZE*CHUNK_SIZE;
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
export const isSolidBlock=(id:BlockId)=>id!==0&&id!==10;
export const chunkCoord=(value:number)=>Math.floor(value/CHUNK_SIZE);
type Cell={x:number;y:number;z:number};
type Chunk={blocks:Uint8Array;tops:Int16Array};
type Hit={hit:Cell;adjacent:Cell;id:BlockId;distance:number};
const key=(cx:number,cz:number)=>cx+','+cz;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(t:number)=>t*t*(3-2*t);
const index=(lx:number,y:number,lz:number)=>(y-WORLD_MIN_Y)*AREA+lz*CHUNK_SIZE+lx;
const horizontalSteps=[[-1,0],[1,0],[0,-1],[0,1]] as const;
const sameCell=(a:Cell,b:Cell)=>a.x===b.x&&a.y===b.y&&a.z===b.z;

export function createChunkWorld(seed:string, extras:readonly BlockDefinition[]=[]){
 const seedInt=Array.from(seed).reduce((n,c)=>Math.imul(n^(c.codePointAt(0)??0),16777619),2166136261);
 const materialsById=new Map(creativeBlocks.map(def=>[def.id,def.material]));
 for(const def of extras)if(Number.isInteger(def.id)&&def.id>16&&def.id<=255)materialsById.set(def.id,def.material);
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
 const lakeX=Math.floor(hash(0,0,10)*5)-2,lakeZ=-14-Math.floor(hash(0,0,11)*5);
 function surfaceAt(x:number,z:number){
   const distance=Math.hypot(x,z);
   if(distance<5)return 6;
   let height=2.5+noise(x/66,z/66,1)*12+noise(x/23,z/23,2)*7+noise(x/7,z/7,3)*2;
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
 const treeAt=(x:number,z:number,top:number)=>{
   if(top<SEA+2||top>20||Math.hypot(x,z)<10||hash(x,z,31)<.983)return 0;
   for(const [dx,dz] of horizontalSteps)if(hash(x+dx,z+dz,31)>hash(x,z,31))return 0;
   return 4+Math.floor(hash(x,z,32)*3);
 };
 function generate(cx:number,cz:number){
   const blocks=new Uint8Array(AREA*H),tops=new Int16Array(AREA);
   const ox=cx*CHUNK_SIZE,oz=cz*CHUNK_SIZE;
   for(let z=0;z<16;z++)for(let x=0;x<16;x++){
     const gx=ox+x,gz=oz+z,top=surfaceAt(gx,gz),cave=caveField(gx,gz);
     const shore=top<=SEA+1,snow=top>=19&&noise(gx/19,gz/19,27)>.38;
     const cap=shore?4:snow?13:1;
     for(let y=WORLD_MIN_Y;y<top;y++){
       if(cave(y,top))continue;
       blocks[index(x,y,z)]=y===top-1?cap:y>=top-3?(shore?4:2):3;
     }
     for(let y=top;y<SEA;y++)blocks[index(x,y,z)]=10;
     tops[z*16+x]=Math.max(top-1,SEA-1);
   }
   // A fixed two-block apron makes leaves agree across independently generated chunks.
   function plant(x:number,y:number,z:number,id:number){
     if(x<0||z<0||x>=16||z>=16||y>WORLD_MAX_Y)return;
     const i=index(x,y,z);
     if(id===5||blocks[i]===0){blocks[i]=id;tops[z*16+x]=Math.max(tops[z*16+x],y)}
   }
   for(let z=-2;z<18;z++)for(let x=-2;x<18;x++){
     const gx=ox+x,gz=oz+z;
     if(hash(gx,gz,31)<.983)continue;
     const top=surfaceAt(gx,gz),h=treeAt(gx,gz,top);
     if(!h||caveField(gx,gz)(top-1,top))continue;
     for(let y=0;y<h;y++)plant(x,top+y,z,5);
     for(let y=h-3;y<=h;y++)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
       if(Math.abs(dx)+Math.abs(dz)+Math.max(0,y-h+2)>3.25)continue;
       plant(x+dx,top+y,z+dz,6);
     }
   }
   return {blocks,tops};
 }

 function applyEdits(chunk:Chunk,changed:Map<number,number>|undefined){
   if(!changed)return chunk;
   for(const [i,b] of changed)chunk.blocks[i]=b;
   for(const i of changed.keys())recount(chunk,i%AREA);
   return chunk;
 }
 function recount(c:Chunk,p:number){
   let y=WORLD_MAX_Y;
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
 function getBlock(x:number,y:number,z:number):BlockId{
   if(y<WORLD_MIN_Y||y>WORLD_MAX_Y)return 0;
   const cx=chunkCoord(x),cz=chunkCoord(z);
   return readChunk(cx,cz).blocks[index(x-cx*16,y,z-cz*16)];
 }
 function setBlock(x:number,y:number,z:number,id:BlockId){
   if(![x,y,z,id].every(Number.isSafeInteger)||y<=WORLD_MIN_Y||y>WORLD_MAX_Y||id!==0&&!materialsById.has(id))return false;
   const cx=chunkCoord(x),cz=chunkCoord(z),k=key(cx,cz);
   const c=readChunk(cx,cz),i=index(x-cx*16,y,z-cz*16);
   if(c.blocks[i]===id)return false;
   let changed=edits.get(k);
   if(!changed){changed=new Map();edits.set(k,changed);}
   changed.set(i,id);c.blocks[i]=id;recount(c,i%AREA);return true;
 }
 function hitTest(origin:T.Vector3,direction:T.Vector3,max=6):Hit|null{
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
     if(isSolidBlock(id)&&!sameCell(previous,hit))return {hit,adjacent:previous,id,distance};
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
 type MeshData={p:number[];n:number[];uv:number[];idx:number[];col:number[]};
 function meshChunk(cx:number,cz:number,materials:Readonly<Record<string,T.Material>>){
   const chunk=ensureChunk(cx,cz);
   const neighbors=[readChunk(cx-1,cz),readChunk(cx+1,cz),readChunk(cx,cz-1),readChunk(cx,cz+1)];
   const groups=new Map<number,MeshData>(),ox=cx*16,oz=cz*16;
   const local=(x:number,y:number,z:number)=>{
     if(y<WORLD_MIN_Y)return 3;
     if(y>WORLD_MAX_Y)return 0;
     if(x<0)return neighbors[0].blocks[index(15,y,z)];
     if(x>=16)return neighbors[1].blocks[index(0,y,z)];
     if(z<0)return neighbors[2].blocks[index(x,y,15)];
     if(z>=16)return neighbors[3].blocks[index(x,y,0)];
     return chunk.blocks[index(x,y,z)];
   };
   function transparent(id:number){
     return id===9||id===10||!!materials[materialsById.get(id)??'']?.transparent;
   }
   for(let z=0;z<16;z++)for(let x=0;x<16;x++)for(let y=WORLD_MIN_Y;y<=chunk.tops[z*16+x];y++){
     const id=chunk.blocks[index(x,y,z)];if(!id)continue;
     for(const face of faces){
       const [dx,dy,dz]=face.step,next=local(x+dx,y+dy,z+dz);
       if(id===10?(dy<0||next!==0):(next===id||next!==0&&!transparent(next)))continue;
       let d=groups.get(id);if(!d){d={p:[],n:[],uv:[],idx:[],col:[]};groups.set(id,d);}
       const begin=d.p.length/3;
       const color=face.shade;
       const lowerWater=id===10&&local(x,y+1,z)!==10;
       for(const [vx,vy,vz] of face.vertices){
         d.p.push(x+vx-.5,y+vy-(lowerWater&&vy===1?.15:0),z+vz-.5);
         d.n.push(dx,dy,dz);d.col.push(color,color,color);
       }
       d.uv.push(...uv);
       d.idx.push(begin,begin+1,begin+2,begin,begin+2,begin+3);
     }
   }
   const group=new T.Group(),geometries:T.BufferGeometry[]=[];
   group.name='Wildermere '+cx+','+cz;group.position.set(ox,0,oz);
   for(const [id,d] of groups){
     const material=materials[materialsById.get(id)??'']??materials.stone2;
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
 return {seed,spawn:{x:0,y:6,z:0},getBlock,setBlock,hitTest,ensureChunk,unloadChunk,meshChunk,surfaceAt,
   editedChunks:()=>edits.size,loadedChunks:()=>loaded.size};
}
export type ChunkWorld=ReturnType<typeof createChunkWorld>;

