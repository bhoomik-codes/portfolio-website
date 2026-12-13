// Sparse, edit-driven water. ID 0 is a source, 1–7 are horizontal distances,
// 8 is falling; -1 is dry. Generated water remains a source without work.
export type WaterState=-1|0|1|2|3|4|5|6|7|8;
const sides=[[-1,0],[1,0],[0,-1],[0,1]] as const;
type Cell=[x:number,y:number,z:number];
export const fluidHeight=(state:WaterState)=>state<0?0:state===8?1:(8-state)/9;
export function createWildFluid(minY:number,maxY:number,raw:(x:number,y:number,z:number)=>'source'|'open'|'solid'){
 const columns=new Map<string,Map<number,WaterState>>();
 const queue=new Map<string,Cell>();
 const colKey=(x:number,z:number)=>x+','+z;
 const state=(x:number,y:number,z:number):WaterState=>{
   if(y<=minY||y>maxY)return -1;
   const cell=raw(x,y,z);
   return cell==='source'?0:cell==='solid'?-1:flow(x,y,z);
 };
 const flow=(x:number,y:number,z:number):WaterState=>columns.get(colKey(x,z))?.get(y)??-1;
 const highest=(x:number,z:number)=>{
   let top=minY-1;
   const column=columns.get(colKey(x,z));
   if(column)for(const y of column.keys())top=Math.max(top,y);
   return top;
 };
 function enqueue(x:number,y:number,z:number){
   if(y<=minY||y>maxY)return;
   const key=x+','+y+','+z;
   if(!queue.has(key))queue.set(key,[x,y,z]);
 }
 function neighbors(x:number,y:number,z:number){
   enqueue(x,y-1,z);enqueue(x,y+1,z);
   for(const [dx,dz] of sides)enqueue(x+dx,y,z+dz);
 }
 function edited(x:number,y:number,z:number){
   enqueue(x,y,z);neighbors(x,y,z);
   // A floor edit also affects whether the water directly above may spread.
   for(const [dx,dz] of sides)enqueue(x+dx,y+1,z+dz);
 }
 function next(x:number,y:number,z:number):WaterState{
   if(raw(x,y,z)!=='open')return -1;
   if(state(x,y+1,z)>=0)return 8;
   let best=8;
   for(const [dx,dz] of sides){
     const px=x+dx,pz=z+dz,donor=state(px,y,pz);
     if(donor<0||donor===7)continue;
     if(y>minY+1&&raw(px,y-1,pz)==='open')continue;
     best=Math.min(best,donor===8?1:donor+1);
   }
   return best===8?-1:best as WaterState;
 }
 function tick(mark:(x:number,z:number)=>void,budget=1300){
   // Process at most one propagation wave per call, with a strict work limit.
   const count=Math.min(budget,queue.size);
   const changed=new Map<string,Cell>();
   const updates:{cell:Cell,next:WaterState}[]=[];
   for(const [key,cell] of queue){
     if(updates.length>=count)break;
     queue.delete(key);
     const [x,y,z]=cell;
     updates.push({cell,next:next(x,y,z)});
   }
   for(const {cell:[x,y,z],next:level} of updates){
     if(level===flow(x,y,z))continue;
     const k=colKey(x,z);
     let column=columns.get(k);
     if(level<0){
       column?.delete(y);if(!column?.size)columns.delete(k);
     }else{
       if(!column){column=new Map();columns.set(k,column);}
       column.set(y,level);
     }
     changed.set(k,[x,y,z]);neighbors(x,y,z);
   }
   for(const [x,,z] of changed.values())mark(x,z);
   return changed.size;
 }
 return {state,flow,highest,edited,tick,pending:()=>queue.size};
}
