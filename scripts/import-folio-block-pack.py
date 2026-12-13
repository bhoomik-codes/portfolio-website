"""Import needed 16px tiles from the pinned Pixel Perfection Fidelity archive.
Usage: python scripts/import-folio-block-pack.py pack.zip (requires Pillow).
The block artwork remains CC BY-SA 4.0; see public/folio/CREDITS.txt.
"""
import io,json,pathlib,zipfile
from PIL import Image, ImageChops
import sys
ids="""grass_block_top grass_block_side grass_block_side_overlay dirt stone cobblestone stone_bricks sand spruce_planks spruce_log spruce_log_top spruce_fence spruce_fence_gate oak_planks oak_log oak_log_top oak_leaves glass green_stained_glass deepslate_bricks short_grass tall_grass_bottom tall_grass_top cornflower poppy dandelion azure_bluet oxeye_daisy red_poplar_leaves orange_poplar_leaves yellow_poplar_leaves poplar_log poplar_log_top poplar_planks poplar_fence shelf_mushroom_stage0 shelf_mushroom_stage1 lantern cut_copper exposed_cut_copper weathered_cut_copper oxidized_cut_copper chiseled_copper exposed_chiseled_copper weathered_chiseled_copper oxidized_chiseled_copper lightning_rod target_side snow gold_block water_still blue_wool bricks red_bricks redstone_block redstone_lamp redstone_lamp_on polished_blackstone polished_deepslate polished_andesite polished_diorite polished_granite deepslate_tiles mud_bricks quartz_block_side smooth_stone tuff tuff_bricks polished_tuff sandstone red_sandstone basalt_side obsidian crying_obsidian calcite amethyst_block budding_amethyst nether_bricks red_nether_bricks end_stone end_stone_bricks purpur_block sea_lantern glowstone magma moss_block pale_moss_block rooted_dirt crimson_planks warped_planks birch_planks acacia_planks jungle_planks dark_oak_planks mangrove_planks cherry_planks bamboo_planks pale_oak_planks stripped_poplar_log stripped_spruce_log stripped_oak_log cherry_log pale_oak_log birch_log cherry_leaves azalea_leaves pale_oak_leaves bookshelves bookshelf chiseled_bookshelf_occupied hay_block_side sulfur sulfur_block chiseled_sulfur cinnabar cinnabar_bricks chiseled_resin_bricks resin_bricks diamond_block emerald_block lapis_block iron_block copper_block coal_block white_wool black_wool gray_wool green_wool red_wool orange_wool yellow_wool purple_wool blue_concrete red_concrete white_concrete black_concrete gray_concrete green_concrete lime_concrete red_terracotta terracotta white_terracotta copper_bulb copper_bulb_lit oxidized_copper_bulb bone_block_side slime_block honey_block_side ice packed_ice blue_ice water_lily gravel coarse_dirt deepslate coal_ore iron_ore birch_log_top clay spruce_leaves birch_leaves bedrock lever redstone_torch redstone_torch_off redstone_dust_dot redstone_dust_line0 repeater repeater_on comparator comparator_on observer_back observer_back_on observer_front observer_side observer_top piston_inner piston_side piston_bottom piston_top piston_top_sticky iron_door_bottom iron_door_top iron_trapdoor copper_bulb_powered copper_bulb_lit_powered note_block daylight_detector_top daylight_detector_inverted_top daylight_detector_side bell_side bell_top bell_bottom hopper_inside hopper_outside hopper_top honey_block_top honey_block_bottom tnt_top tnt_side tnt_bottom""".split()
def make():
 leaves={name+'_leaves':value for name,value in [('oak',(108,173,65)),('spruce',(101,163,105)),('birch',None),('red_poplar',None),('orange_poplar',None),('yellow_poplar',None),('cherry',None),('azalea',None),('pale_oak',None)]}
 derived=['folio_'+name for name in leaves]+['folio_grass_top','folio_grass_side','folio_lantern_panel','folio_lantern_cap','folio_lantern_base','folio_chest_front','folio_chest_side','folio_chest_top','folio_chest_lid']
 names=list(dict.fromkeys(ids+sys.argv[2:]+derived))
 atlas=Image.new('RGBA',(256,16*((len(names)+15)//16)))
 manifest={}
 with zipfile.ZipFile(sys.argv[1]) as z:
  def source(key):
   return Image.open(io.BytesIO(z.read('assets/minecraft/textures/block/'+key+'.png'))).convert('RGBA')
  def tint(im,var):
   a=im.getchannel('A')
   out=ImageChops.multiply(im,Image.new('RGBA',im.size,var));out.putalpha(a)
   return out
  def detail(key):
   if key=='folio_grass_top': return tint(source('grass_block_top'),'#9bbf6f')
   if key=='folio_grass_side':
    return Image.alpha_composite(source('grass_block_side'),tint(source('grass_block_side_overlay'),'#9bbf6f'))
   if key in {'folio_'+name for name in leaves}:
    name=key.removeprefix('folio_')
    im=source(name)
    if color:=leaves[name]: im=tint(im,(*color,255))
    pixels=im.load()
    solid=[p for p in im.getdata() if p[3]>=128]
    if not solid: return im
    # Fast-style leaves: keep the pack's low-alpha RGB, filling genuinely
    # empty pixels with a dark shade sampled from the original leaf palette.
    shade=tuple(round(min(p[i] for p in solid)*.73) for i in range(3))
    for y in range(im.height):
     for x in range(im.width):
      r,g,b,a=pixels[x,y]
      pixels[x,y]=(*((r,g,b) if a>0 else shade),255)
    return im
   if key.startswith('folio_chest_'):
    raw=Image.open(io.BytesIO(z.read('assets/minecraft/textures/entity/chest/normal.png'))).convert('RGBA')
    if key=='folio_chest_top': return raw.crop((14,0,28,14)).resize((16,16),Image.Resampling.NEAREST)
    if key=='folio_chest_lid': return raw.crop((14,14,28,19)).resize((16,16),Image.Resampling.NEAREST)
    x=14 if key=='folio_chest_front' else 28
    face=Image.new('RGBA',(14,15));face.paste(raw.crop((x,14,x+14,19)),(0,0))
    face.paste(raw.crop((x,33,x+14,43)),(0,5))
    if x==14: face.alpha_composite(raw.crop((1,1,3,5)),dest=(6,3))
    return face.resize((16,16),Image.Resampling.NEAREST)
   tex=source('lantern')
   if key=='folio_lantern_cap': return tex.crop((2,10,6,14)).resize((16,16),Image.Resampling.NEAREST)
   if key=='folio_lantern_base': return tex.crop((0,9,6,15)).resize((16,16),Image.Resampling.NEAREST)
   # Compose the packed lamp's corner posts and flame window into side UVs.
   panel=Image.new('RGBA',(6,5))
   panel.paste(tex.crop((0,2,6,3)),(0,0))
   for i in [0,5]:panel.paste(tex.crop((0,3,1,7)),(i,1))
   panel.paste(tex.crop((1,3,5,7)),(1,1))
   return panel.resize((16,16),Image.Resampling.NEAREST)
  for key in names:
   try: im=detail(key) if key in derived else source(key)
   except KeyError: continue
   if im.width==32 and im.height==32 and key.startswith('shelf_mushroom_'):
    im=im.resize((16,16),Image.Resampling.NEAREST)
   if im.width!=16 or im.height<16: continue
   idx=len(manifest);x=(idx%16)*16;y=(idx//16)*16
   atlas.paste(im.crop((0,0,16,16)),(x,y));manifest[key]=[x,y]
 atlas=atlas.crop((0,0,256,16*((len(manifest)+15)//16)))
 atlas.save('public/folio/blocks-ppf.20261213a.png',optimize=True)
 corners=json.dumps(manifest,separators=(',',':'))
 pathlib.Path('src/components/folio/blockAtlas.ts').write_text('// Generated by scripts/import-folio-block-pack.py\n'+'export const atlasWidth=256,atlasHeight='+str(atlas.height)+';\nexport const textureLocations:Record<string,[number,number]>='+corners+';\n')
 print(len(manifest),'tiles')
make()
