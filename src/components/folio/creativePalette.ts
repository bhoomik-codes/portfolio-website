import {atlasCreative,terrainTiles} from './blockPack';
const baseItems=[
 [1,'grass','Grass Block'],[2,'dirt','Dirt'],[3,'stone2','Stone'],
 [8,'stone','Stone Bricks'],[7,'planks','Oak Planks'],[5,'wood','Oak Log'],
 [6,'leaf','Leaves'],[4,'sand','Sand'],[9,'glass','Glass'],
 [14,'cutFresh','Cut Copper'],[15,'cutOxidized','Oxidized Copper'],
 [16,'wool','Blue Wool'],[11,'gold','Gold Block'],[13,'snow','Snow'],
] as const;
const label=(k:string)=>k.split('_').map(s=>s[0].toUpperCase()+s.slice(1)).join(' ');
const base=baseItems.map(([number,id,name])=>({number,id:String(id),name,texture:terrainTiles[id]}));
const used=new Set(base.map(x=>x.texture));
export const buildingBlocks=[...base,...atlasCreative.filter(k=>!used.has(k)).slice(0,230).map((k,i)=>({number:i+17,id:'pack:'+k,name:label(k),texture:k}))];
export type BuildingBlock=string;
export const initialPalette=buildingBlocks.slice(0,9).map(b=>b.id);
export const blockInfo=(id:BuildingBlock)=>buildingBlocks.find(b=>b.id===id)??buildingBlocks[0];
export const coreExtras=buildingBlocks.filter(b=>b.number>=17).map(b=>({id:b.number,name:b.name,material:b.id}));
