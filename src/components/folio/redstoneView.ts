import * as T from 'three';
import {atlasHeight,atlasWidth,textureLocations} from './blockPack';
import {redDirections,type RedFacing,type RedNode,type createRedstone} from './redstone';

type Sim=ReturnType<typeof createRedstone>;
const rotations:Record<RedFacing,number>={north:0,west:Math.PI/2,south:Math.PI,east:-Math.PI/2};
type Pool={geometry:T.BufferGeometry;material:T.MeshLambertMaterial;mesh:T.InstancedMesh|null;poses:T.Matrix4[];colors:T.Color[]};
export function createRedstoneView(atlas:T.Texture){
 const group=new T.Group();group.name='Wildermere redstone devices';
 const temp=new T.Object3D(),pools=new Map<string,Pool>();
 let dirty=true,lastX=NaN,lastZ=NaN;
 function pool(tiles:string[],flat:boolean,glow:number){
  const names=[...tiles],key=names.join('/')+':'+flat+':'+glow;
  let val=pools.get(key);if(val)return val;
  const geometry=flat?new T.PlaneGeometry(1,1):new T.BoxGeometry(1,1,1);
  if(flat)geometry.rotateX(-Math.PI/2);
  const uv=geometry.getAttribute('uv');
  for(let face=0;face<(flat?1:6);face++){
   const [tx,ty]=textureLocations[names[face]??names[0]]??textureLocations.stone;
   for(let k=face*4;k<face*4+4;k++){
    uv.setXY(k,(tx+.05+uv.getX(k)*15.9)/atlasWidth,(atlasHeight-ty-15.95+uv.getY(k)*15.9)/atlasHeight);
   }
  }
  geometry.clearGroups();
  const material=new T.MeshLambertMaterial({map:atlas,alphaTest:.32,emissive:glow?'#ffd0ad':'#000',emissiveMap:glow?atlas:null,emissiveIntensity:glow});
  val={geometry,material,mesh:null,poses:[],colors:[]};pools.set(key,val);return val;
 }
 function write(n:RedNode,tiles:string|string[],offsetX:number,offsetY:number,offsetZ:number,w:number,h:number,d:number,turn=0,glow=0,flat=false,tint?:T.Color,angle=0){
  const key=typeof tiles==='string'?[tiles]:tiles,g=pool(key,flat,glow);
  const sin=Math.sin(turn),cos=Math.cos(turn);
  temp.position.set(n.x+offsetX*cos+offsetZ*sin,n.y+offsetY,n.z-offsetX*sin+offsetZ*cos);
  temp.rotation.set(angle,turn,0,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
  g.poses.push(temp.matrix.clone());g.colors.push(tint??new T.Color(1,1,1));
 }
 const off=new T.Color('#430f0d'),on=new T.Color('#ff3a1e');
 const names:RedFacing[]=['north','east','south','west'];
 function add(n:RedNode,sim:Sim,isOn:(n:RedNode)=>boolean,bellAngle:(n:RedNode)=>number,hopperDown:(n:RedNode)=>boolean){
  const face=rotations[n.facing],active=isOn(n),bright=active?.42:0;
  switch(n.kind){
   case 'dust':{
    const color=off.clone().lerp(on,n.power/15);
    write(n,'redstone_dust_dot',0,.016,0,1,1,1,0,0,true,color);
    for(const facing of names){
     const [dx,dz]=redDirections[facing];
     const near=[0,-1,1].map(dy=>sim.at(n.x+dx,n.y+dy,n.z+dz)).find(Boolean);
     if(!near)continue;
     write(n,'redstone_dust_line0',0,.017,-.257,1,1,.515,rotations[facing],0,true,color);
     if(near.y>n.y){
      const v=rotations[facing];
      write(n,'redstone_dust_line0',0,.51,-.493,1,1,.98,v,0,true,color,Math.PI/2);
     }
    }
    break;
   }
   case 'block':write(n,'redstone_block',0,.5,0,1,1,1);break;
   case 'lamp':write(n,active?'redstone_lamp_on':'redstone_lamp',0,.5,0,1,1,1,0,active?.66:0);break;
   case 'bulb':write(n,active?(n.power?'copper_bulb_lit_powered':'copper_bulb_lit'):(n.power?'copper_bulb_powered':'copper_bulb'),0,.5,0,1,1,1,0,active?.64:0);break;
   case 'lever':
    write(n,'stone',0,.062,0,.46,.124,.38,face);
    write(n,'oak_log',0,.245,active?.07:-.07,.102,.365,.102,face,0,false,undefined,active?.53:-.53);break;
   case 'button':write(n,'stone',0,active?.027:.06,0,.34,active?.054:.12,.25,face);break;
   case 'plate':write(n,'stone',0,active?.02:.037,0,.89,active?.04:.074,.89,face);break;
   case 'torch':
    write(n,'oak_log',0,.28,0,.105,.54,.105);
    write(n,active?'redstone_block':'redstone_torch_off',0,.59,0,.171,.18,.171,0,bright);break;
   case 'repeater':
   case 'comparator':{
    write(n,n.kind+(active?'_on':''),0,.065,0,.97,.13,.97,face,bright*.32);
    const pin=active?'redstone_block':'redstone_torch_off';
    const marker=n.kind==='repeater'?-.04+(.13*(n.delay-1)):.19;
    write(n,'oak_log',0,.226,-.25,.113,.23,.113,face);
    write(n,pin,0,.355,-.25,.11,.105,.11,face,bright);
    for(const offset of n.kind==='comparator'?[-.19,.19]:[0]){
     write(n,'oak_log',offset,.226,marker,.108,.23,.108,face);
     write(n,pin,offset,.355,marker,.108,.107,.108,face,bright);
    }
    if(n.kind==='comparator'&&n.subtract)write(n,'redstone_block',0,.125,.37,.14,.085,.14,face,.32);
    break;
   }
   case 'tnt':write(n,['tnt_side','tnt_side','tnt_top','tnt_bottom','tnt_side','tnt_side'],0,.5,0,1,1,1,0,active?1.05:0);break;
   case 'chest':{
    const side='folio_chest_side',top='folio_chest_top';
    write(n,[side,side,top,side,side,'folio_chest_front'],0,.46,0,.89,.9,.89,face);
    break;
   }
   case 'hopper':
    write(n,['hopper_outside','hopper_outside','hopper_top','hopper_outside','hopper_outside','hopper_outside'],0,.68,0,.99,.62,.99);
    write(n,'hopper_outside',0,.25,0,.50,.31,.50,face);
    write(n,'hopper_outside',0,.07,0,.26,.16,.26,face);
    if(!hopperDown(n))write(n,'hopper_outside',0,.11,-.31,.25,.21,.36,face);
    break;
   case 'bell':
    write(n,'stone',0,.055,0,.62,.11,.49,face);
    for(const off of [-.31,.31])write(n,'oak_log',off,.54,0,.12,.95,.13,face);
    write(n,'oak_log',0,.99,0,.74,.13,.19,face);
    write(n,['bell_side','bell_side','bell_top','bell_bottom','bell_side','bell_side'],0,.61,0,.45,.48,.44,face,.14,false,undefined,bellAngle(n));
    write(n,'bell_bottom',0,.34,0,.52,.105,.49,face,.14,false,undefined,bellAngle(n));
    break;
   case 'note':write(n,'note_block',0,.5,0,1,1,1);break;
   case 'daylight':write(n,['daylight_detector_side','daylight_detector_side',n.subtract?'daylight_detector_inverted_top':'daylight_detector_top','daylight_detector_side','daylight_detector_side','daylight_detector_side'],0,.1875,0,1,.375,1);break;
   case 'observer':write(n,['observer_side','observer_side','observer_top','observer_side','observer_front',active?'observer_back_on':'observer_back'],0,.5,0,1,1,1,face,bright*.34);break;
   case 'piston':
   case 'stickyPiston':{
    const cap=n.kind==='stickyPiston'?'piston_top_sticky':'piston_top';
    write(n,['piston_side','piston_side','piston_side','piston_side','piston_bottom',active?'piston_inner':cap],0,.5,active?.107:0,1,1,active?.786:1,face);
    if(active){
     write(n,'oak_log',0,.5,-.88,.25,.24,.92,face);
     write(n,cap,0,.5,-1.397,1,1,.206,face);
    }
    break;
   }
   case 'door':
    for(let i=0;i<=1;i++)if(active)write(n,i?'iron_door_top':'iron_door_bottom',-.42,.5+i,0,.114,1,1,face);
    else write(n,i?'iron_door_top':'iron_door_bottom',0,.5+i,-.42,1,1,.114,face);
    break;
   case 'trapdoor':
    if(active)write(n,'iron_trapdoor',0,.5,-.418,1,1,.164,face);
    else write(n,'iron_trapdoor',0,.082,0,1,.164,1,face);
    break;
  }
 }
 function sync(sim:Sim,x:number,z:number,isOn:(n:RedNode)=>boolean,bellAngle:(n:RedNode)=>number,hopperDown:(n:RedNode)=>boolean){
  const cx=Math.floor(x/8),cz=Math.floor(z/8);
  if(!dirty&&lastX===cx&&lastZ===cz)return;
  dirty=false;lastX=cx;lastZ=cz;
  for(const b of pools.values()){b.poses.length=0;b.colors.length=0;}
  for(const n of sim.nodes())if(Math.abs(n.x-x)<44&&Math.abs(n.z-z)<44)add(n,sim,isOn,bellAngle,hopperDown);
  for(const b of pools.values()){
   if(!b.poses.length){if(b.mesh)b.mesh.count=0;continue;}
   if(!b.mesh||b.mesh.instanceMatrix.count<b.poses.length){
    if(b.mesh){b.mesh.removeFromParent();b.mesh.dispose();}
    b.mesh=new T.InstancedMesh(b.geometry,b.material,Math.max(4,b.poses.length*2));group.add(b.mesh);
   }
   b.mesh.count=b.poses.length;
   for(let i=0;i<b.poses.length;i++){b.mesh.setMatrixAt(i,b.poses[i]);b.mesh.setColorAt(i,b.colors[i]);}
   b.mesh.instanceMatrix.needsUpdate=true;if(b.mesh.instanceColor)b.mesh.instanceColor.needsUpdate=true;
   b.mesh.computeBoundingSphere();
  }
 }
 return {group,sync,dirty(){dirty=true;},dispose(){
  for(const {mesh,geometry,material} of pools.values()){mesh?.dispose();geometry.dispose();material.dispose();}
  group.clear();group.removeFromParent();pools.clear();
 }};
}
