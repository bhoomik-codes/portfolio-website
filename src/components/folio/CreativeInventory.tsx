'use client';

import {useRef,useState,type ReactNode} from 'react';
import {blockInfo,creativeTabs,creativeItems,type BuildingBlock,type CreativeCategory} from './creativePalette';
import {Icon} from './icons';

export const buildDragType='application/x-folio-block';
export function BucketIcon(){
 return <svg viewBox="0 0 16 16" className="fg-bucket-icon" shapeRendering="crispEdges" aria-hidden="true"><path fill="#151c20" d="M3 1h10v1h2v4h-1v4h-1v4h-2v1H5v-1H3v-4H2V6H1V2h2z"/><path fill="#d7e1e3" d="M3 2h10v1h1v3h-1v4h-1v3h-2v1H6v-1H4v-3H3V6H2V3h1z"/><path fill="#718088" d="M4 7h8v3h-1v3H5v-3H4z"/><path fill="#235786" d="M3 3h10v3h-1v1H4V6H3z"/><path fill="#5cb6ec" d="M4 3h8v1H9v1H4z"/><path fill="#eff9ff" d="M4 7h1v4H4z"/></svg>;
}
export function CreativeInventory({slot,selected,swatch,hotbar,assign,close}:{
 slot:number;selected:BuildingBlock;swatch:(id:BuildingBlock)=>ReactNode;hotbar:ReactNode;
 assign:(id:BuildingBlock,slot:number)=>void;close:()=>void;
}){
 const [tab,setTab]=useState<CreativeCategory>('building'),[query,setQuery]=useState(''),[hover,setHover]=useState<BuildingBlock|null>(null);
 const scroll=useRef<HTMLDivElement>(null),search=useRef<HTMLInputElement>(null),tabs=useRef<(HTMLButtonElement|null)[]>([]);
 const items=creativeItems(tab,query),active=creativeTabs.find(t=>t.id===tab)!;
 function choose(next:CreativeCategory,focusSearch=false){
  setTab(next);setHover(null);
  if(next!=='search')setQuery('');
  if(scroll.current)scroll.current.scrollTop=0;
  if(focusSearch)search.current?.focus();
 }
 function changeQuery(text:string){
  if(tab!=='search')setTab('search');
  setQuery(text);setHover(null);
  if(scroll.current)scroll.current.scrollTop=0;
 }
 const note=tab==='redstone'?'Place on solid blocks. Use F or right-click; R rotates directional parts.':tab==='utilities'?'Pour against a block. Left-click or tap Scoop to collect a source.':'Click a block or drag it to your hotbar.';
 return <section className="fg-invwrap fg-creative-inv" role="dialog" aria-modal="true" aria-labelledby="fg-creative-heading">
  <div className="fg-creative-tabs" role="tablist" aria-label="Creative inventory categories">
   {creativeTabs.map((item,i)=><button type="button" role="tab" id={'fg-build-tab-'+item.id} key={item.id} ref={el=>{tabs.current[i]=el}} aria-label={item.title} title={item.title}
    aria-selected={tab===item.id} aria-controls="fg-build-panel" tabIndex={tab===item.id?0:-1} onClick={()=>choose(item.id,item.id==='search')}
    onKeyDown={e=>{
     const size=creativeTabs.length;
     const next=e.key==='ArrowRight'?(i+1)%size:e.key==='ArrowLeft'?(i-1+size)%size:e.key==='Home'?0:e.key==='End'?size-1:-1;
     if(next<0)return;
     e.preventDefault();choose(creativeTabs[next].id);tabs.current[next]?.focus();
    }}>{item.id==='search'?<Icon name="compass"/>:swatch(item.icon)}</button>)}
  </div>
  <div className="fg-inventory">
   <header><h2 id="fg-creative-heading">Creative Inventory</h2><button type="button" aria-label="Close inventory" onClick={close}>×</button></header>
   <div role="tabpanel" id="fg-build-panel" aria-labelledby={'fg-build-tab-'+tab}>
    <div className="fg-creative-toolbar">
     <strong>{active.title}</strong>
     <label className="fg-block-search"><span className="fg-creative-visually-hidden">Search all items</span><input ref={search} type="search" value={query} placeholder="Search items…" onChange={e=>changeQuery(e.target.value)}/></label>
    </div>
    <div className="fg-creative-recess" ref={scroll}>
     <div className="fg-build-blocks" aria-label={active.title+' items'}>
      {items.map(block=><button key={block.id} type="button" draggable aria-label={'Assign '+block.name} title={block.name} 
       data-equipped={selected===block.id} onPointerEnter={()=>setHover(block.id)} onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(block.id)} onBlur={()=>setHover(null)}
       onDragStart={e=>{e.dataTransfer.setData(buildDragType,block.id);e.dataTransfer.effectAllowed='copy'}}
       onClick={()=>assign(block.id,slot)}>{swatch(block.id)}</button>)}
      {Array.from({length:Math.max(0,45-items.length)},(_,n)=><i key={'empty-'+n} className="fg-build-empty" aria-hidden="true"/>)}
     </div>
     {!items.length&&<div className="fg-creative-no-results" role="status">No items match “{query.trim()}”.</div>}
    </div>
   </div>
   <div className="fg-creative-slotlabel"><span>{hover?blockInfo(hover).name:note}</span><b aria-live="polite">Slot {slot+1} · {blockInfo(selected).name}</b></div>
   {hotbar}
  </div>
 </section>;
}
