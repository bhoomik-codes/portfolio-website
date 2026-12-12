import * as T from 'three';

export type SkinModel = 'classic' | 'slim';
export type PlayerSkin = { texture: T.Texture; model: SkinModel };

const SIZE = 64;
const MAX_PNG = 512 * 1024;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const PNG_DATA = 'data:image/png;base64,';
type Rect = [x:number, y:number, w:number, h:number];

function faces(u:number, v:number, w:number, h:number, d:number): Rect[] {
  // In the unfolded atlas: model's right, front, left, back, top, bottom.
  return [
    [u, v+d, d, h], [u+d, v+d, w, h], [u+d+w, v+d, d, h],
    [u+2*d+w, v+d, w, h], [u+d, v, w, d], [u+d+w, v, w, d],
  ];
}

async function pngHeight(blob: Blob): Promise<number> {
  if (blob.size < 33 || blob.size > MAX_PNG) throw new Error('Choose a Minecraft skin PNG under 512 KB.');
  const bytes = new Uint8Array(await blob.slice(0,33).arrayBuffer());
  const view = new DataView(bytes.buffer);
  if (PNG_SIGNATURE.some((part,i)=>bytes[i]!==part) || view.getUint32(8)!==13 ||
      String.fromCharCode(...bytes.slice(12,16))!=='IHDR') {
    throw new Error('This file is not a PNG. Export the original Minecraft skin as PNG.');
  }
  const width = view.getUint32(16), height = view.getUint32(20);
  if (width!==64 || (height!==64 && height!==32)) throw new Error('A Minecraft skin PNG must be 64×64 or 64×32 pixels.');
  return height;
}

function canvas64() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d',{willReadFrequently:true});
  if (!ctx) throw new Error('Skin rendering is unavailable in this browser.');
  ctx.imageSmoothingEnabled = false;
  return {canvas,ctx};
}

function decodePng(blob:Blob):Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob.slice(0,blob.size,'image/png'));
  return new Promise((resolve,reject)=>{
    const img = new Image();
    img.addEventListener('load',()=>{URL.revokeObjectURL(url);resolve(img);},{once:true});
    img.addEventListener('error',()=>{URL.revokeObjectURL(url);reject(new Error('The skin PNG could not be decoded. Try exporting it again.'));},{once:true});
    img.src = url;
  });
}

function mirrorLimb(ctx: CanvasRenderingContext2D, src:Rect[], dst:Rect[]) {
  // Mirroring swaps the left and right faces, and reverses each face horizontally.
  const map = [2,1,0,3,4,5];
  const img = ctx.getImageData(0,0,SIZE,SIZE);
  for (const [index,[dx,dy,w,h]] of dst.entries()) {
    const [sx,sy] = src[map[index]];
    const piece = ctx.createImageData(w,h);
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      const from = ((sy+y)*SIZE+sx+w-1-x)*4;
      piece.data.set(img.data.subarray(from,from+4),(y*w+x)*4);
    }
    ctx.putImageData(piece,dx,dy);
  }
}

async function normalizeCanvas(blob:Blob, model:SkinModel) {
  const height = await pngHeight(blob);
  if (height===32 && model==='slim') throw new Error('Legacy 64×32 skins use Classic arms. Select Classic and try again.');
  const img = await decodePng(blob);
  if (img.naturalWidth!==64 || img.naturalHeight!==height) throw new Error('The decoded PNG does not match its skin header.');
  const {canvas,ctx} = canvas64();
  ctx.drawImage(img,0,0);
  if (height===32) {
    // Some pre-layer images have a flat background (often black) where the
    // helmet goes. Ignore it only when all helmet faces match the empty corner.
    const pixels = ctx.getImageData(0,0,SIZE,32).data;
    const corner = (32*4);
    const helmet = faces(32,0,8,8,8);
    if (helmet.every(([x,y,w,h])=> {
      for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
        const pixel = (j*SIZE+i)*4;
        for(let c=0;c<4;c++) if(pixels[pixel+c]!==pixels[corner+c]) return false;
      }
      return true;
    })) helmet.forEach(([x,y,w,h])=>ctx.clearRect(x,y,w,h));
    mirrorLimb(ctx,faces(0,16,4,12,4),faces(16,48,4,12,4));
    mirrorLimb(ctx,faces(40,16,4,12,4),faces(32,48,4,12,4));
  }
  const pixels = ctx.getImageData(0,0,SIZE,SIZE);
  const width=model==='slim'?3:4;
  const baseFaces=[
    ...faces(0,0,8,8,8), ...faces(16,16,8,12,4),
    ...faces(0,16,4,12,4), ...faces(16,48,4,12,4),
    ...faces(40,16,width,12,4), ...faces(32,48,width,12,4),
  ];
  let visible=false;
  for (const [x,y,w,h] of baseFaces) for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){
    const a=(j*SIZE+i)*4+3;
    visible ||= pixels.data[a]!==0;
    // Base-layer cells of a Java skin are always opaque, unlike the overlays.
    pixels.data[a]=255;
  }
  if(!visible) throw new Error('This PNG does not have visible Minecraft skin pixels.');
  ctx.putImageData(pixels,0,0);
  return canvas;
}

export async function readPlayerSkin(file:Blob,model:SkinModel):Promise<Blob> {
  const canvas = await normalizeCanvas(file,model);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not save the skin PNG.')),'image/png'));
}

export function playerSkinDataUrl(blob:Blob):Promise<string> {
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.addEventListener('load',()=> typeof reader.result==='string'?resolve(reader.result):reject(new Error('Could not read the skin PNG.')),{once:true});
    reader.addEventListener('error',()=>reject(new Error('Could not read the skin PNG.')),{once:true});
    reader.readAsDataURL(blob);
  });
}

function textureFrom(canvas:HTMLCanvasElement,model:SkinModel):PlayerSkin {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = texture.minFilter = T.NearestFilter;
  texture.generateMipmaps = false;
  return {texture,model};
}

export async function loadPlayerSkin(source:Blob|string,model:SkinModel):Promise<PlayerSkin> {
  let blob:Blob;
  if (typeof source==='string') {
    if (!source.startsWith(PNG_DATA) || source.length>PNG_DATA.length+Math.ceil(MAX_PNG/3)*4) {
      throw new Error('Your saved skin was not a valid PNG.');
    }
    try {
      const raw=atob(source.slice(PNG_DATA.length));
      const bytes=Uint8Array.from(raw,character=>character.charCodeAt(0));
      blob=new Blob([bytes],{type:'image/png'});
    } catch { throw new Error('Your saved skin was not a valid PNG.'); }
  } else blob=source;
  return textureFrom(await normalizeCanvas(blob,model),model);
}


function materials(skin:PlayerSkin) {
  return [
    new T.MeshLambertMaterial({map:skin.texture}),
    new T.MeshLambertMaterial({map:skin.texture,transparent:true,alphaTest:.05,side:T.FrontSide}),
  ] as const;
}
type SkinMaterials = ReturnType<typeof materials>;

function pixelBox(rects:Rect[],w:number,h:number,d:number,extra:number,unit:number) {
  const geometry = new T.BoxGeometry((w+extra)*unit,(h+extra)*unit,(d+extra)*unit);
  const uv = geometry.getAttribute('uv');
  // Three's BoxGeometry planes: +X -X +Y -Y +Z -Z.
  const order = [2,0,4,5,1,3];
  order.forEach((rect,side)=>{
    const [x,y,rw,rh] = rects[rect];
    for(let corner=0;corner<4;corner++){
      const py=side===3?1-(corner>>1):(corner>>1);
      uv.setXY(side*4+corner,(x+rw*(corner&1))/SIZE,1-(y+rh*py)/SIZE);
    }
  });
  return geometry;
}

type LimbDef = {
  base:[u:number,v:number]; outer:[u:number,v:number];
  w:number; h:number; d:number; exterior:number;
};
const HEAD:LimbDef={base:[0,0],outer:[32,0],w:8,h:8,d:8,exterior:1};
const BODY:LimbDef={base:[16,16],outer:[16,32],w:8,h:12,d:4,exterior:.5};
const RIGHT_LEG:LimbDef={base:[0,16],outer:[0,32],w:4,h:12,d:4,exterior:.5};
const LEFT_LEG:LimbDef={base:[16,48],outer:[0,48],w:4,h:12,d:4,exterior:.5};
function armDef(which:'right'|'left', width:number):LimbDef {
  return {base:which==='right'?[40,16]:[32,48],outer:which==='right'?[40,32]:[48,48],
    w:width,h:12,d:4,exterior:.5};
}
function part(def:LimbDef, mats:SkinMaterials, unit:number, centerY:number, name:string) {
  const node = new T.Group();
  node.name = name;
  const {base,outer,w,h,d,exterior} = def;
  const baseMesh = new T.Mesh(pixelBox(faces(...base,w,h,d),w,h,d,0,unit),mats[0]);
  const cover = new T.Mesh(pixelBox(faces(...outer,w,h,d),w,h,d,exterior,unit),mats[1]);
  for(const mesh of [baseMesh,cover]) mesh.position.y=centerY*unit;
  node.add(baseMesh,cover);
  return node;
}

export function createPlayerRig(skin:PlayerSkin) {
  const unit=.06, width=skin.model==='slim'?3:4, mats=materials(skin);
  const group=new T.Group();
  group.name='Folio player';
  const head=part(HEAD,mats,unit,4,'Head');
  const body=part(BODY,mats,unit,6,'Torso');
  const rightArm=part(armDef('right',width),mats,unit,-5,'Right arm');
  const leftArm=part(armDef('left',width),mats,unit,-5,'Left arm');
  const rightLeg=part(RIGHT_LEG,mats,unit,-6,'Right leg');
  const leftLeg=part(LEFT_LEG,mats,unit,-6,'Left leg');
  head.position.y=24*unit;
  body.position.y=12*unit;
  rightArm.position.set(-(4+width/2)*unit,23*unit,0);
  leftArm.position.set((4+width/2)*unit,23*unit,0);
  rightLeg.position.set(-2*unit,12*unit,0);
  leftLeg.position.set(2*unit,12*unit,0);
  group.add(head,body,rightArm,leftArm,rightLeg,leftLeg);
  return {group,head,body,rightArm,leftArm,rightLeg,leftLeg};
}

export function createFirstPersonArm(skin:PlayerSkin):T.Group {
  const width=skin.model==='slim'?3:4;
  const arm=part(armDef('right',width),materials(skin),.067,0,'First-person right arm');
  // Shoulder ends at +Z, fist at -Z, matching the Folio viewmodel's rig.
  arm.rotation.x=Math.PI/2;
  const wrapper=new T.Group();
  wrapper.add(arm);
  return wrapper;
}

export function disposePlayerModel(group:T.Object3D) {
  const geos = new Set<T.BufferGeometry>(), mats = new Set<T.Material>();
  group.traverse(object=>{
    if(!(object instanceof T.Mesh))return;
    geos.add(object.geometry);
    for(const material of Array.isArray(object.material)?object.material:[object.material]) mats.add(material);
  });
  geos.forEach(geo=>geo.dispose());
  mats.forEach(mat=>mat.dispose());
  // Skin texture is shared with the other rigs. Its owner disposes it.
}

export function createDefaultPlayerSkin():PlayerSkin {
  const {canvas,ctx}=canvas64();
  const dot=(x:number,y:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,1,1);};
  const fill=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const paint=(def:LimbDef,getColor:(f:number,x:number,y:number,w:number,h:number)=>string,outer=false)=>{
    const {w,h,d,base,outer:cover}=def;
    faces(...(outer?cover:base),w,h,d).forEach(([tx,ty,tw,th],face)=>{
      for(let j=0;j<th;j++)for(let i=0;i<tw;i++){
        const color=getColor(face,i,j,tw,th);
        if(color) dot(tx+i,ty+j,color);
      }
    });
  };
  const check=(x:number,y:number,f:number)=>(x*13+y*41+f*7)%9<3;
  paint(HEAD,(f,x,y)=>{
    if(f===1&&y>=3&&y<=5&&x>0&&x<7)return y===3||x===1||x===6?'#315863':'#10252e';
    return check(x,y,f)?'#202a3b':'#242f44';
  });
  fill(10,12,2,1,'#58ddd6'); fill(13,12,1,1,'#78ece0');
  paint(HEAD,(f,x,y,w)=>y===0||((x===0||x===w-1)&&y<4)?'#414d62':'',true);
  paint(BODY,(f,x,y,w)=>{
    if(f===1&&x===3&&y>=1&&y<=5)return '#45d1c5';
    if(y>=10)return '#252939';
    if(f<4&&x>0&&x<w-1)return check(x,y,f)?'#27364a':'#202c3f';
    return '#384757';
  });
  for(const side of ['right','left'] as const) {
    const arm=armDef(side,4);
    paint(arm,(f,x,y)=>{
      if(f===5||y>=9) return check(x,y,f)?'#b98166':'#dca688';
      if(y===0) return '#808a9a';
      if(y===7) return '#db554e';
      if(y===8) return '#e8bc56';
      return check(x,y,f)?'#aeb7c4':'#d6dce2';
    });
    paint(arm,(f,x,y)=>f<4&&y<3&&(x===0||y===0)?'#edf0f3':'',true);
  }
  for(const leg of [RIGHT_LEG,LEFT_LEG]) paint(leg,(f,x,y)=>{
    if(f===5||y>=10)return check(x,y,f)?'#1e2934':'#283544';
    if(y===9)return '#3b6c72';
    return check(x,y,f)?'#333d52':'#2b3448';
  });
  return textureFrom(canvas,'classic');
}

