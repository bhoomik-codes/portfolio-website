import * as T from 'three';
import {chunkCoord,type ChunkWorld} from './chunkWorld';

type Coord=[number,number];
const key=(x:number,z:number)=>x+','+z;
const cells=(x:number,z:number,radius:number):Coord[]=>{
 const list:Coord[]=[];
 for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
   if(dx*dx+dz*dz<=radius*radius+1)list.push([x+dx,z+dz]);
 }
 return list.sort((a,b)=>(a[0]-x)**2+(a[1]-z)**2-(b[0]-x)**2-(b[1]-z)**2);
};
// Render lifecycle only. Edits belong to ChunkWorld, not any loaded chunk mesh.
export function streamWilds(world:ChunkWorld,materials:Record<string,T.Material>,radius:number){
 const group=new T.Group(),meshes=new Map<string,{x:number;z:number;mesh:ReturnType<ChunkWorld['meshChunk']>}>();
 group.name='Wildermere streaming chunks';
 let cx=NaN,cz=NaN,soon:Coord[]=[];const dirty=new Map<string,Coord>();
 const rebuild=(x:number,z:number)=>{
   const k=key(x,z),previous=meshes.get(k);
   world.ensureChunk(x,z);
   const mesh=world.meshChunk(x,z,materials);
   if(previous){previous.mesh.group.removeFromParent();previous.mesh.dispose();}
   meshes.set(k,{x,z,mesh});group.add(mesh.group);
 };
 function focus(x:number,z:number){ 
   const ix=chunkCoord(Math.round(x)),iz=chunkCoord(Math.round(z));
   if(ix===cx&&iz===cz)return;
   cx=ix;cz=iz;
   const wanted=cells(cx,cz,radius),keep=new Set(wanted.map(([x,z])=>key(x,z)));
   for(const [k,old] of meshes){
     if(keep.has(k))continue;
     old.mesh.group.removeFromParent();old.mesh.dispose();meshes.delete(k);world.unloadChunk(old.x,old.z);dirty.delete(k);
   }
   soon=wanted.filter(([x,z])=>!meshes.has(key(x,z)));
 }
 function renderNext(){
   const edit=dirty.entries().next().value;
   if(edit){dirty.delete(edit[0]);if(meshes.has(edit[0]))rebuild(edit[1][0],edit[1][1]);return;}
   const next=soon.shift();if(next)rebuild(...next);
 }
 function mark(x:number,z:number){
   const ix=chunkCoord(x),iz=chunkCoord(z);
   const mod=(n:number)=>((n%16)+16)%16;
   const edits:Coord[]=[[ix,iz]];
   if(mod(x)===0)edits.push([ix-1,iz]);if(mod(x)===15)edits.push([ix+1,iz]);
   if(mod(z)===0)edits.push([ix,iz-1]);if(mod(z)===15)edits.push([ix,iz+1]);
   for(const [x,z] of edits){const n=key(x,z);if(meshes.has(n))dirty.set(n,[x,z]);}
 }
 return {group,focus,renderNext,mark,visible:()=>meshes.size,dispose(){
   for(const {x,z,mesh} of meshes.values()){mesh.group.removeFromParent();mesh.dispose();world.unloadChunk(x,z);}
   meshes.clear();dirty.clear();soon=[];
 }};
}
