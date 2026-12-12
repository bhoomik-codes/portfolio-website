import {atlasWidth,atlasHeight,textureLocations} from './blockAtlas';
export const blockPackUrl='/portfolio-website/folio/blocks-ppf.20261212c.png';
export {atlasWidth,atlasHeight,textureLocations};
export const terrainTiles:Record<string,string>={
 grass:'folio_grass_top',dirt:'dirt',stone2:'stone',stone:'stone_bricks',sand:'sand',
 wood:'oak_log',leaf:'folio_oak_leaves',planks:'oak_planks',glass:'glass',gold:'gold_block',
 red:'red_wool',snow:'snow',cutFresh:'cut_copper',cutOxidized:'oxidized_cut_copper',wool:'blue_wool',wildWater:'water_still',
};
const special:Record<string,string>={grass_block:'grass_block_top',lantern:'lantern',waxed_lightning_rod:'lightning_rod',shelf_mushroom:'shelf_mushroom_stage0',short_grass:'short_grass',tall_grass:'tall_grass_bottom'};
export function textureId(block:string):string|undefined{
 const plain=block.replace(/^minecraft:/,'').replace(/^waxed_/,'');
 if(textureLocations['folio_'+plain]&&plain.endsWith('_leaves'))return 'folio_'+plain;
 if(special[plain]&&textureLocations[special[plain]])return special[plain];
 if(textureLocations[plain])return plain;
 const shaped=plain.replace(/_(stairs|slab|wall|fence_gate|fence|pane)$/,'');
 if(textureLocations[shaped])return shaped;
 if(textureLocations[shaped+'_planks'])return shaped+'_planks';
 if(textureLocations[shaped+'s'])return shaped+'s';
 if(shaped==='brick')return 'bricks';
 if(shaped==='stone_brick')return 'stone_bricks';
 return undefined;
}
// Cube-like choices generated from the same pinned atlas used for authored worlds.
// Do not offer side maps, foliage, plants, panes or special shape textures as cubes.
export const atlasCreative=Object.keys(textureLocations).filter(k=>
 /(_planks|_bricks|_tiles|_wool|_concrete|_terracotta|_block|_log|_copper)$/.test(k)&&!/(redstone|water|hay|wood|grass_block_top)/.test(k)
 || ['obsidian','crying_obsidian','calcite','tuff','moss_block','clay','ice','packed_ice','blue_ice','smooth_stone','cobblestone','sandstone','glowstone','sea_lantern'].includes(k));
