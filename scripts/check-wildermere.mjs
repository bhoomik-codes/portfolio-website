/* Run from any working directory with Node; uses the project's TypeScript and Three.js. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import * as T from 'three';
const require=createRequire(import.meta.url);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temp=mkdtempSync(path.join(root,'.qa-wildermere-'));
try{
  execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2020','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',temp,'src/components/folio/chunkWorld.ts','src/components/folio/chunkStream.ts'],{cwd:root,stdio:'inherit'});
  const {createChunkWorld,isPlantBlock,isSolidBlock,chunkCoord}=(await import(pathToFileURL(path.join(temp,'chunkWorld.js')).href)).default;
  const {streamWilds}=(await import(pathToFileURL(path.join(temp,'chunkStream.js')).href)).default;
  const {textureLocations}=(await import(pathToFileURL(path.join(temp,'blockPack.js')).href)).default;
  for(const tile of ['folio_oak_leaves','folio_spruce_leaves','folio_birch_leaves','gravel','clay','sandstone','coarse_dirt','deepslate','coal_ore','iron_ore','short_grass','tall_grass_top','tall_grass_bottom','poppy','dandelion','cornflower','oxeye_daisy']){
    assert.ok(textureLocations[tile],'Missing atlas tile '+tile);
  }
  const seed='1662793134',world=createChunkWorld(seed),copy=createChunkWorld(seed),other=createChunkWorld('reverse-42');
  const biomes=new Set(),blocks=new Set(),plants=new Set();
  let caves=0,water=0,different=0,tall=null;
  for(let z=-192;z<=192;z+=4)for(let x=-192;x<=192;x+=4){
    const biome=world.biomeAt(x,z),h=world.surfaceAt(x,z);
    biomes.add(biome);
    if(x%16===0&&z%16===0){
      assert.equal(biome,copy.biomeAt(x,z));
      assert.equal(h,copy.surfaceAt(x,z));
      if(h!==other.surfaceAt(x,z))different++;
    }
    for(let y=-20;y<h+8;y++){
      const id=world.getBlock(x,y,z);
      if(x%16===0&&z%16===0)assert.equal(id,copy.getBlock(x,y,z));
      if(id)blocks.add(id);
      if(y<h-3&&id===0)caves++;
      if(id===10)water++;
      if(isPlantBlock(id)){
        plants.add(id);
        assert.equal(isSolidBlock(id),false);
        if(id===272)tall=[x,y,z];
      }
    }
  }
  assert.deepEqual([...biomes].sort(),['dunes','highlands','meadow','taiga','woodland']);
  assert.ok(different>200&&caves>100&&water>100&&blocks.size>=23);
  assert.equal(plants.size,7);
  assert.ok(tall);
  const [x,y,z]=tall;
  assert.equal(world.getBlock(x,y+1,z),273);
  assert.equal(world.hitTest(new T.Vector3(x,y+2.4,z),new T.Vector3(0,-1,0))?.id,273);
  assert.ok(world.setBlock(x,y,z,0));
  assert.equal(world.getBlock(x,y+1,z),0);
  assert.ok(world.setBlock(x,y,z,11));
  world.unloadChunk(chunkCoord(x),chunkCoord(z));
  assert.equal(world.getBlock(x,y,z),11);
  const atlas=new T.MeshLambertMaterial({vertexColors:true}),sprites=new T.MeshLambertMaterial({vertexColors:true,alphaTest:.42});
  const materials={'world:atlas':atlas,'world:plants':sprites,stone2:atlas,wildWater:atlas};
  const mesh=world.meshChunk(0,0,materials);
  assert.ok(mesh.group.children.some(m=>m.material===sprites));
  for(const {geometry:g} of mesh.group.children){
    assert.equal(g.attributes.position.count,g.attributes.color.count);
    assert.equal(g.attributes.uv.count,g.attributes.color.count);
  }
  mesh.dispose();
  assert.equal(mesh.group.children.length,0);
  const live=createChunkWorld(seed),stream=streamWilds(live,materials,2);
  for(const [x,z] of [[0,0],[160,160],[-144,-144]]){
    stream.focus(x,z);
    for(let i=0;i<26;i++)stream.renderNext();
    assert.equal(stream.visible(),21);
    assert.equal(live.loadedChunks(),21);
  }
  stream.dispose();assert.equal(live.loadedChunks(),0);
  atlas.dispose();sprites.dispose();
  console.log('Wildermere passed:',{biomes:[...biomes],terrainAndPlantTypes:blocks.size,plantTypes:plants.size,caves,water,seedHeightDifferences:different});
}finally{rmSync(temp,{recursive:true,force:true});}
