import {atlasCreative,terrainTiles,textureLocations} from './blockPack';
import {redstoneIds,type RedKind} from './redstone';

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
const circuitLook:Record<RedKind,[string,string]>={
 dust:['Redstone Dust','redstone_dust_dot'],block:['Redstone Block','redstone_block'],
 lever:['Lever','lever'],button:['Stone Button','stone'],plate:['Stone Pressure Plate','stone_bricks'],
 torch:['Redstone Torch','redstone_torch'],repeater:['Redstone Repeater','repeater'],
 comparator:['Redstone Comparator','comparator'],observer:['Observer','observer_front'],
 lamp:['Redstone Lamp','redstone_lamp'],bulb:['Copper Bulb','copper_bulb'],piston:['Piston','piston_top'],
 stickyPiston:['Sticky Piston','piston_top_sticky'],door:['Iron Door','iron_door_bottom'],trapdoor:['Iron Trapdoor','iron_trapdoor'],
 daylight:['Daylight Detector','daylight_detector_top'],note:['Note Block','note_block'],
 chest:['Chest','folio_chest_front'],hopper:['Hopper','hopper_top'],bell:['Bell','bell_side'],tnt:['TNT','tnt_side'],
};
const circuitItems=Object.entries(circuitLook).map(([key,[name,texture]]):CreativeBlock=>({number:redstoneIds[key as RedKind],id:'red:'+key,name,texture,category:'redstone'}));
const used=new Set([...base,...circuitItems].map(x=>x.texture));
// Preserve existing IDs and append additional placeable full cubes already in the atlas.
const more=['gravel','coarse_dirt','deepslate','coal_ore','iron_ore','folio_birch_leaves','folio_spruce_leaves','bookshelf','chiseled_bookshelf_occupied','redstone_block','redstone_lamp','redstone_lamp_on','honey_block_side','glass','green_stained_glass'] as const;
const names:Record<string,string>={honey_block_side:'Honey Block',folio_birch_leaves:'Birch Leaves',folio_spruce_leaves:'Spruce Leaves',redstone_lamp_on:'Lit Redstone Lamp',chiseled_bookshelf_occupied:'Chiseled Bookshelf'};
const categoryFor=(k:string):BuildCategory=>
 /_(wool|concrete|terracotta)$/.test(k)||k==='terracotta'?'colored':
 /^redstone_|^(?:slime|honey)_block/.test(k)?'redstone':
 /(?:glass|bookshelf|copper_bulb|lantern|glowstone)/.test(k)?'functional':
 /^(?:[a-z]+_ore|(?:folio_)?[a-z]+_leaves|sand|gravel|coarse_dirt|deepslate|clay|moss_block|pale_moss_block|rooted_dirt|ice|packed_ice|blue_ice|amethyst_block|budding_amethyst|calcite|tuff|end_stone|obsidian|crying_obsidian)$/.test(k)?'natural':'building';
const extras=[...new Set([...atlasCreative,...more])].filter(k=>!used.has(k)&&!!textureLocations[k]&&!['redstone_lamp_on','copper_bulb_lit','copper_bulb_powered','copper_bulb_lit_powered'].includes(k)).slice(0,239);
export const buildingBlocks:CreativeBlock[]=[...base,...extras.map((k,i)=>({number:i+17,id:'pack:'+k,name:names[k]??label(k),texture:k,category:categoryFor(k)})),...circuitItems];
const honeyId=buildingBlocks.find(item=>item.texture==='honey_block_side')?.number;
const slimeId=buildingBlocks.find(item=>item.texture==='slime_block')?.number;
export const adhesiveBlock=(id:number)=>id===honeyId?'honey':id===slimeId?'slime':null;
export const pistonImmovable=new Set(buildingBlocks.filter(item=>['obsidian','crying_obsidian'].includes(item.texture)).map(item=>item.number));
export const initialPalette=buildingBlocks.slice(0,9).map(b=>b.id);
export const blockInfo=(id:BuildingBlock)=>buildingBlocks.find(b=>b.id===id)??buildingBlocks[0];
export const coreExtras=[
 ...buildingBlocks.filter(b=>b.number>=17).map(b=>({id:b.number,name:b.name,material:b.id})),
 ...[296,297,298,299,300].map(id=>({id,name:'Circuit Part',material:'red:part'})),
];

// Java's Creative tabs group related materials; only categories usable in Wildermere appear.
export const creativeTabs:readonly {id:CreativeCategory;title:string;icon:BuildingBlock}[]=[
 {id:'building',title:'Building Blocks',icon:'stone'},
 {id:'colored',title:'Colored Blocks',icon:'wool'},
 {id:'natural',title:'Natural Blocks',icon:'grass'},
 {id:'functional',title:'Functional Blocks',icon:'pack:bookshelf'},
 {id:'redstone',title:'Redstone Blocks',icon:'red:block'},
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
