import type {RedFacing} from './redstone';

export type ContainerKind='chest'|'hopper';
export type ContainerFacing=RedFacing|'down';
export type ItemStack=Readonly<{item:string;count:number}>;
export type ContainerNode=Readonly<{x:number;y:number;z:number;kind:ContainerKind;facing:ContainerFacing;slots:readonly (ItemStack|null)[];locked:boolean}>;
type Stored={x:number;y:number;z:number;kind:ContainerKind;facing:ContainerFacing;slots:(ItemStack|null)[];locked:boolean;availableAt:number};
const key=(x:number,y:number,z:number)=>x+','+y+','+z;
const outlet:Record<ContainerFacing,readonly [number,number,number]>={down:[0,-1,0],north:[0,0,-1],east:[1,0,0],south:[0,0,1],west:[-1,0,0]};
const maxContainers=4096;
export function containerStackLimit(item:string){
 // Wildermere's regular items are blocks, plus a non-stackable Water Bucket.
 return item==='wildWater'||item==='water_bucket'||item==='minecraft:water_bucket'?1:64;
}

// Chest contents are session-local, just like the rest of a populated Creative
// world. No per-chunk copies: comparator reads and hopper edits see one store.
export function createRedContainers(onChange?:(x:number,y:number,z:number)=>void,stackLimit=containerStackLimit){
 const cells=new Map<string,Stored>(),hoppers=new Map<string,Stored>();
 let time=0,revision=0;
 const lookup=(x:number,y:number,z:number)=>cells.get(key(x,y,z));
 const at=(x:number,y:number,z:number):ContainerNode|undefined=>lookup(x,y,z);
 const cap=(item:string)=>{
   const value=stackLimit(item);
   return Number.isFinite(value)?Math.max(1,Math.min(64,Math.floor(value))):64;
 };
 const announce=(x:number,y:number,z:number)=>{revision++;onChange?.(x,y,z);};
 function place(x:number,y:number,z:number,kind:ContainerKind,facing:ContainerFacing='down'){
   if(![x,y,z].every(Number.isSafeInteger)||kind!=='chest'&&kind!=='hopper'||!Object.prototype.hasOwnProperty.call(outlet,facing))return false;
   const k=key(x,y,z);
   if(cells.has(k)||cells.size>=maxContainers)return false;
   const node:Stored={x,y,z,kind,facing,slots:Array.from({length:kind==='chest'?27:5},()=>null),locked:false,availableAt:0};
   cells.set(k,node);
   if(kind==='hopper')hoppers.set(k,node);
   announce(x,y,z);return true;
 }
 function remove(x:number,y:number,z:number){
   const k=key(x,y,z);
   if(!cells.delete(k))return false;
   hoppers.delete(k);announce(x,y,z);return true;
 }
 function adjust(x:number,y:number,z:number,slot:number,item:string,delta:number):number{
   const target=lookup(x,y,z);
   if(!target||!Number.isSafeInteger(slot)||slot<0||slot>=target.slots.length||!Number.isSafeInteger(delta)||!delta||item.length>100)return 0;
   const current=target.slots[slot];
   if(delta>0&&!item||current&&item&&current.item!==item||delta<0&&!current)return 0;
   const kind=current?.item??item,previous=current?.count??0;
   const next=Math.max(0,Math.min(cap(kind),previous+delta));
   if(next===previous)return 0;
   target.slots[slot]=next?{item:kind,count:next}:null;
   announce(x,y,z);return next-previous;
 }
 function signalAt(x:number,y:number,z:number){
   const node=lookup(x,y,z);if(!node)return 0;
   let fullness=0;
   for(const stack of node.slots)if(stack)fullness+=stack.count/cap(stack.item);
   return fullness>0?Math.max(1,Math.min(15,Math.floor(1+14*fullness/node.slots.length))):0;
 }
 function moveOne(source:Stored,destination:Stored){
   if(source===destination)return false;
   // Match the first transferable source slot; try compatible partial stacks
   // before taking an empty slot. A full chest preserves source items.
   for(let i=0;i<source.slots.length;i++){
     const stack=source.slots[i];if(!stack)continue;
     const limit=cap(stack.item);
     let to=destination.slots.findIndex(target=>target?.item===stack.item&&target.count<limit);
     if(to<0)to=destination.slots.indexOf(null);
     if(to<0)continue;
     const wasEmpty=destination.kind==='hopper'&&destination.slots.every(s=>s===null);
     destination.slots[to]={item:stack.item,count:(destination.slots[to]?.count??0)+1};
     source.slots[i]=stack.count>1?{item:stack.item,count:stack.count-1}:null;
     // Delay freshly loaded hoppers rather than teleporting stacks through a
     // long downstream chain in one update.
     if(wasEmpty)destination.availableAt=Math.max(destination.availableAt,time+4);
     return true;
   }
   return false;
 }
 function tick(isPowered:(x:number,y:number,z:number)=>boolean){
   if(!hoppers.size)return 0;
   time++;
   let moves=0;
   const changed=new Map<string,Stored>();
   const mark=(n:Stored)=>changed.set(key(n.x,n.y,n.z),n);
   for(const node of hoppers.values()){
     const locked=!!isPowered(node.x,node.y,node.z);
     if(node.locked!==locked){node.locked=locked;mark(node);}
     if(locked||node.availableAt>time)continue;
     const [dx,dy,dz]=outlet[node.facing];
     const output=lookup(node.x+dx,node.y+dy,node.z+dz);
     const input=lookup(node.x,node.y+1,node.z);
     let moved=false;
     // Java hoppers attempt to push first, then pull from above. They don't
     // pull from the side they face; power stops their own transfers only.
     if(output&&moveOne(node,output)){mark(output);moved=true;moves++;}
     if(input&&moveOne(input,node)){mark(input);moved=true;moves++;}
     if(moved){node.availableAt=time+4;mark(node);}
   }
   if(changed.size){
     revision++;
     for(const n of changed.values())onChange?.(n.x,n.y,n.z);
   }
   return moves;
 }
 return {place,remove,at,adjust,signalAt,tick,nodes:():Iterable<ContainerNode>=>cells.values(),revision:()=>revision};
}
