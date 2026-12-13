import * as T from 'three';

// A browser-friendly sky: one point cloud and two billboard disks per world.
export function createWildDaylight(){
  const group=new T.Group();
  const geometry=new T.BufferGeometry(),values=[];
  for(let i=0;i<280;i++){
    const height=.03+.96*(i+.5)/280, angle=i*2.39996322973, radius=Math.sqrt(1-height*height);
    values.push(93*radius*Math.cos(angle),93*height,93*radius*Math.sin(angle));
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(values,3));
  const starMat=new T.PointsMaterial({color:'#dce6ff',size:1.4,sizeAttenuation:false,transparent:true,depthWrite:false,fog:false});
  const stars=new T.Points(geometry,starMat);stars.frustumCulled=false;group.add(stars);
  const makeDisk=(color:string,size:number)=>{
    const disk=new T.Sprite(new T.SpriteMaterial({color,fog:false,depthWrite:false}));
    disk.scale.set(size,size,1);group.add(disk);return disk;
  };
  const sun=makeDisk('#fff1b8',6),moon=makeDisk('#e2edff',3.6);
  const day=new T.Color('#81b2ef'),dusk=new T.Color('#d28e79'),night=new T.Color('#172442');
  const dayLight=new T.Color('#fff0cc'),warm=new T.Color('#ffd1a0'),nightLight=new T.Color('#aabaff');
  const sky=new T.Color();
  function update(elapsed:number,position:T.Vector3,light:T.DirectionalLight,ambient:T.HemisphereLight){
    const phase=.22+(elapsed/240)%1, angle=phase*Math.PI*2, height=Math.sin(angle);
    const daylight=T.MathUtils.smoothstep(height,-.19,.32);
    const twilight=(1-T.MathUtils.smoothstep(Math.abs(height),.015,.4))*.75;
    group.position.copy(position);
    sun.position.set(89*Math.cos(angle),89*height,-23);
    moon.position.copy(sun.position).negate();
    sun.visible=height>-.035;moon.visible=height<.035;
    starMat.opacity=(1-daylight)*.92;stars.visible=starMat.opacity>.02;
    sky.copy(night).lerp(day,daylight).lerp(dusk,twilight);
    light.position.set(24*Math.cos(angle),Math.max(6,28*Math.abs(height)),-12);
    light.color.copy(nightLight).lerp(dayLight,daylight).lerp(warm,twilight);
    light.intensity=.23+1.39*daylight;ambient.intensity=.53+1.17*daylight;
    return {sky,daylight,phase:height>.14?'Day':height<-.14?'Night':Math.cos(angle)>0?'Dawn':'Dusk'};
  }
  return {group,update,dispose(){group.removeFromParent();geometry.dispose();starMat.dispose();sun.material.dispose();moon.material.dispose();}};
}
