import {atlasCreative,terrainTiles,textureLocations} from './blockPack';

export type BuildingBlock=string;
export type BuildCategory='building'|'colored'|'natural'|'functional'|'redstone'|'utilities';
export type CreativeCategory=BuildCategory|'search';
type CreativeBlock={number:number;id:BuildingBlock;name:string;texture:string;category:BuildCategory};
const baseItems=[
 [1,'grass','Grass Block','natural'],[2,'dirt','Dirt','natural'],[3,'stone2','Stone','natural'],
 [8,'stone','Stone Bricks','building'],[7,'planks','Oak Planks','building'],[5,'wood','Oak Log','building'],
 [6,'leaf','Leaves','natural'],[4,'sand','Sand','natural'],[9,'glass','Glass','functional'],
 [14,'cutFresh','Cut Copper','building'],[15,'cutOxidized','Oxidized Copper','building'],
 [16,'wool','Blue Wool','colored'],[11,'gold','Gold Block','building'],[13,'snow','Snow','natural'],
 [10,'wildWater','Water Bucket','utilities'],
] as const;

const label=(k:string)=>k.split('_').map(s=>s[0].toUpperCase()+s.slice(1)).join(' ');
const base:CreativeBlock[]=baseItems.map(([number,id,name,category])=>({number,id,name,category,texture:terrainTiles[id]}));
const used=new Set(base.map(x=>x.texture));
// Preserve existing IDs and append additional placeable full cubes already in the atlas.
const more=['gravel','coarse_dirt','deepslate','coal_ore','iron_ore','folio_birch_leaves','folio_spruce_leaves','bookshelf','chiseled_bookshelf_occupied','redstone_block','redstone_lamp','redstone_lamp_on','glass','green_stained_glass'] as const;
const names:Record<string,string>={folio_birch_leaves:'Birch Leaves',folio_spruce_leaves:'Spruce Leaves',redstone_lamp_on:'Lit Redstone Lamp',chiseled_bookshelf_occupied:'Chiseled Bookshelf'};
const categoryFor=(k:string):BuildCategory=>
 /_(wool|concrete|terracotta)$/.test(k)||k==='terracotta'?'colored':
 /^redstone_|^(?:slime|honey)_block/.test(k)?'redstone':
 /(?:glass|bookshelf|copper_bulb|lantern|glowstone)/.test(k)?'functional':
 /^(?:[a-z]+_ore|(?:folio_)?[a-z]+_leaves|sand|gravel|coarse_dirt|deepslate|clay|moss_block|pale_moss_block|rooted_dirt|ice|packed_ice|blue_ice|amethyst_block|budding_amethyst|calcite|tuff|end_stone|obsidian|crying_obsidian)$/.test(k)?'natural':'building';
const extras=[...new Set([...atlasCreative,...more])].filter(k=>!used.has(k)&&!!textureLocations[k]).slice(0,239);
export const buildingBlocks:CreativeBlock[]=[...base,...extras.map((k,i)=>({number:i+17,id:'pack:'+k,name:names[k]??label(k),texture:k,category:categoryFor(k)}))];
export const initialPalette=buildingBlocks.slice(0,9).map(b=>b.id);
export const blockInfo=(id:BuildingBlock)=>buildingBlocks.find(b=>b.id===id)??buildingBlocks[0];
export const coreExtras=buildingBlocks.filter(b=>b.number>=17).map(b=>({id:b.number,name:b.name,material:b.id}));

// Java's Creative tabs group related materials; only categories usable in Wildermere appear.
export const creativeTabs:readonly {id:CreativeCategory;title:string;icon:BuildingBlock}[]=[
 {id:'building',title:'Building Blocks',icon:'stone'},
 {id:'colored',title:'Colored Blocks',icon:'wool'},
 {id:'natural',title:'Natural Blocks',icon:'grass'},
 {id:'functional',title:'Functional Blocks',icon:'pack:bookshelf'},
 {id:'redstone',title:'Redstone Blocks',icon:'pack:redstone_block'},
 {id:'utilities',title:'Tools & Utilities',icon:'wildWater'},
 {id:'search',title:'Search Items',icon:'search'},
];
const families=['oak','spruce','birch','jungle','acacia','dark oak','mangrove','cherry','pale oak','bamboo','crimson','warped','poplar'];
const familyOrder=(name:string)=>{
 const lower=name.toLowerCase().replace(/^stripped /,'');
 const idx=families.findIndex(f=>lower.startsWith(f+' '));
 return idx<0?families.length:idx;
};
const ordered=creativeTabs.flatMap(tab=>buildingBlocks.filter(b=>b.category===tab.id).sort((a,b)=>familyOrder(a.name)-familyOrder(b.name)||a.name.localeCompare(b.name)));
export function creativeItems(tab:CreativeCategory,query:string){
 const tokens=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return tab==='search'?ordered.filter(b=>tokens.every(token=>b.name.toLowerCase().includes(token))):ordered.filter(b=>b.category===tab);
}
