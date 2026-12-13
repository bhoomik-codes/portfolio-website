'use client';
import {useState,type ReactNode} from 'react';
import {blockInfo,type BuildingBlock} from './creativePalette';
import type {ContainerFacing,ContainerKind,ItemStack} from './redContainers';

export type ContainerView={kind:ContainerKind;facing:ContainerFacing;slots:readonly (ItemStack|null)[];x:number;y:number;z:number;signal:number;locked:boolean;revision:number};
export function ContainerInventory({data,hotbar,selected,swatch,adjust,close}:{
 data:ContainerView;hotbar:ReactNode;selected:BuildingBlock;swatch:(id:BuildingBlock)=>ReactNode;
 adjust:(slot:number,id:BuildingBlock,delta:number)=>void;close:()=>void;
}){
 const [slot,setSlot]=useState(0);
 const current=data.slots[slot],name=data.kind==='chest'?'Chest':'Hopper';
 const itemName=blockInfo(selected).name,signal=data.signal;
 return <section className="fg-invwrap fg-creative-inv fg-container" role="dialog" aria-modal="true" aria-label={name}>
  <div className="fg-inventory">
   <header><h2>{name}</h2><button type="button" aria-label={'Close '+name.toLowerCase()} onClick={close}>×</button></header>
   <div className="fg-container-meta"><span>Comparator: {signal}/15</span>{data.kind==='hopper'&&<span>Output: {data.facing} · {data.locked?'Locked':'Transferring'}</span>}</div>
   <div className="fg-container-slots" aria-label={name+' slots'}>
    {data.slots.map((stack,i)=><button key={i} type="button" aria-pressed={i===slot} onClick={()=>setSlot(i)}
     onContextMenu={e=>{e.preventDefault();setSlot(i);if(stack)adjust(i,stack.item,-1)}}
     aria-label={'Container slot '+(i+1)+': '+(stack?stack.count+' '+blockInfo(stack.item).name:'Empty')}>
     {stack&&<>{swatch(stack.item)}<small>{stack.count}</small></>}
    </button>)}
   </div>
   <p>{current?blockInfo(current.item).name+' × '+current.count:'Empty slot'} <span>· Hotbar: {itemName}</span></p>
   <div className="fg-container-actions">
    <button onClick={()=>adjust(slot,selected,1)} disabled={!!current&&current.item!==selected||current?.count===64}>Add 1</button>
    <button onClick={()=>adjust(slot,selected,64)} disabled={!!current&&current.item!==selected||current?.count===64}>Fill stack</button>
    <button onClick={()=>current&&adjust(slot,current.item,-1)} disabled={!current}>Take 1</button>
    <button onClick={()=>current&&adjust(slot,current.item,-64)} disabled={!current}>Take stack</button>
   </div>
   {hotbar}
   <small>Choose a hotbar item and container slot. Creative items are unlimited.</small>
  </div>
 </section>;
}
