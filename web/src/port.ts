import * as T from 'three';
import {crew} from './crew';
import { makeCrowd, smooth, clamp } from './crowd';
export type Meta={parking:Record<string,[number,number,number,number,string]>;wheels:Record<number,number[][]>;actors:number[][];triangles:number;draws:Record<string,number>};
const {sin,cos,PI}=Math,TAU=PI*2,rad=PI/180;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,z,-y);
export const names=['Rosso','Harbour 08','Relay PX24','Pippin V36','Quay 25','Quarry HX 07','Black Cherry','Old Town 3','Riva 95','Mira','Waypost NX-41'];
import {mod,wrap,delivery,routes,service} from './routes';
import {makeCoaches} from './train';
import {harbor} from './harbor';
export {routes} from './routes';
export function animatePort(model:T.Group,meta:Meta,renderer:T.WebGLRenderer,game?:{
  service:typeof service;
  tram:(t:number)=>number;
  crowd:Parameters<typeof makeCrowd>[2];
}){
  const mesh=(name:string)=>{const o=model.getObjectByName(name);if(!o)throw Error('Missing: '+name);return o as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>};
  const fleet=names.map((_,i)=>model.getObjectByName('fleet'+i) as T.Group);
  const clip=game?[]:[new T.Plane(new T.Vector3(1,0,0),23.963),new T.Plane(new T.Vector3(-1,0,0),23.963)];
  const streetClip=[...clip,new T.Plane(new T.Vector3(0,0,1),17.47)];
  const materials=new Map<string,T.MeshLambertMaterial>();
  let sourceTris=0;
  if(!game)renderer.localClippingEnabled=true;
  model.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const name=o.name,vehicle=name.startsWith('v'),road=/^v[012678]_/.test(name);
    const geo=o.geometry as T.BufferGeometry;sourceTris+=(geo.index?.count||0)/3;
    const tex=(o.material as T.MeshBasicMaterial).map!;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const details=/^(waves|water|wake)$/.test(name),human=name==='people'||name==='garden';
    const key=tex.uuid+(road?'road':details?'sea':human?'crowd':vehicle?'fleet':'town');
    let material=materials.get(key);
    if(!material){
      // Atlas illumination is baked into the vehicle panels. Keep its contribution separate from dynamic sunlight.
      const fill=vehicle?.81:details?.53:human?.42:.295;
      material=new T.MeshLambertMaterial({map:tex,flatShading:true,color:new T.Color().setScalar(1-fill),emissiveMap:tex,emissive:new T.Color().setScalar(fill),toneMapped:false});
      if(road&&!game){material.clippingPlanes=streetClip;material.clipShadows=true}
      materials.set(key,material);
    }
    o.material=material;geo.computeVertexNormals();o.receiveShadow=true;o.castShadow=!details&&!name.includes('bulbs');
  });
  if(sourceTris!==meta.triangles)throw Error('Geometry count mismatch');
  // Clip riders at the same cut edge while they are inside their coaches.
  mesh('people').material=mesh('people').material.clone();mesh('people').material.clippingPlanes=clip;mesh('people').material.clipShadows=true;
  const updateCrowd=makeCrowd(mesh('people'),meta.actors,game?.crowd);
  // All vertex data were captured in parent space. Translate precisely once to each functional pivot.
  function pivot(name:string,point:T.Vector3){
    const o=mesh(name);o.geometry.translate(-point.x,-point.y,-point.z);o.position.copy(point);return o;
  }
  function groupAt(parent:T.Object3D,point:T.Vector3,children:T.Object3D[]){
    const g=new T.Group();parent.add(g);g.position.copy(point);
    for(const o of children){g.add(o);o.position.sub(point)} return g;
  }
  const wheels:{part:T.Mesh;id:number;r:number}[]=[];
  for(const [s,axles] of Object.entries(meta.wheels)){
    const id=+s;
    axles.forEach(([x,r],j)=>{
      for(const side of id===0?['L','R']:['']){
        const o=pivot(`v${id}_wheel${j}${side}`,v(x,side==='L'?-.9:side==='R'?.9:0,r));
        wheels.push({part:o,id,r});
      }
    });
  }
  for(const i of [3,4,8] as const)if(!game||i!==8)fleet[i].add(crew(i,clip));
  // Fold the stand against the underside of the footboard when the scooter is in service.
  const stand=mesh('v8_body').geometry.getAttribute('position') as T.BufferAttribute;
  for(let i=0;i<stand.count;i++){
    const x=stand.getX(i),y=stand.getY(i),z=stand.getZ(i);
    if(x>.048&&x<.26&&y<.162&&Math.abs(z)<.31){stand.setX(i,x+(.162-y)*.68);stand.setY(i,.162+y*.113)}
  }
  fleet[8].position.set(-2.48,.003,4.5);fleet[8].rotation.y=0;
  const updateCoaches=makeCoaches(fleet[6],clip);
  const roadIds=game?[]:[0,1,8,6,7];
  const copies=roadIds.map(id=>{const f=fleet[id];const c=f.clone();c.name='seam'+id;model.add(c);return c});
  const flatten=(o:T.Object3D)=>{const a:T.Object3D[]=[];o.traverse(b=>{if(b!==o)a.push(b)});return a};
  const sourceParts=roadIds.map(i=>flatten(fleet[i])),copyParts=copies.map(flatten);
  const doors=[mesh('v1_doorA'),mesh('v1_doorB')];
  const prop=pivot('v10_prop',v(-2.383,0,1.263));
  const forks=mesh('v4_fork'),load=mesh('load');
  const excavator=groupAt(fleet[5],v(1.02,0,.84),[mesh('v5_upper'),mesh('v5_boom'),mesh('v5_bucket')]);
  const bucket=mesh('v5_bucket'),arm=mesh('v5_boom');
  const bucketPin=v(-2.119,.337,.637);bucket.geometry.translate(-bucketPin.x,-bucketPin.y,-bucketPin.z);bucket.position.add(bucketPin);
  const shoulder=groupAt(excavator,v(-1.238,.337,.441),[arm,bucket]);
  const rods=['left','right'].map((side,i)=>{
    const pin=mesh(`v6_pin_${side}`),rod=mesh(`v6_rod_${side}`),link=pivot(`v6_link_${side}`,v(-1.266,0,.621));
    const phase=-.88+i*PI/2;return {pin,rod,link,x:.268*cos(phase),z:.268*sin(phase),phase};
  });
  const quayCrane=groupAt(model,v(11.958,-15.864,.04),[mesh('crane'),mesh('hook'),mesh('rope')]);
  const hook=mesh('hook'),rope=mesh('rope');const hookY=hook.position.y,ropeY=rope.position.y;
  const buoys=[pivot('buoy0',v(-6.693,-15.393,-.81)),pivot('buoy1',v(9.224,-12.102,-.81))];
  mesh('wake').visible=false;
  const moveWater=harbor(model,fleet[9],mesh('water'),buoys);
  const sock=pivot('sock',v(-23.387,9.48,4.68));
  const hands=Array.from({length:8},(_,i)=>{
    const a=Math.floor(i/2)*PI*.5;const normal=v(sin(a),-cos(a),0);
    const o=pivot(`clock${i>>1}_${i%2}`,v(-1.18+1.573*sin(a),8.918-1.573*cos(a),8.78));
    return {normal,o,rate:-TAU/(i%2?2160:180)};
  });
  const gulls=Array.from({length:6},(_,i)=>{
    const o=mesh('gull'+i);o.geometry.computeBoundingBox();const p=o.geometry.boundingBox!.getCenter(new T.Vector3());p.y=o.geometry.boundingBox!.min.y;return pivot(o.name,p);
  });
  for(const [n,col] of ['#45ffb0','#ffbd42','#ff4135'].entries()){
    mesh('lamp'+n).material=new T.MeshLambertMaterial({color:col,emissive:col,flatShading:true});
  }
  const lamps=[mesh('lamp0'),mesh('lamp1'),mesh('lamp2')];
  const bulbs=[mesh('bulbs0'),mesh('bulbs1')];for(const o of bulbs)o.material=o.material.clone();
  // Low-frequency vertex deformation, using the original, fixed-size paint batches in both render passes.
  const windMeshes=['garden','flags','waves'].map((name,j)=>{
    const o=mesh(name),p=o.geometry.getAttribute('position') as T.BufferAttribute;
    const dest=p.array as Float32Array,source=dest.slice();p.setUsage(T.DynamicDrawUsage);
    const phase=new Float32Array(p.count),weight=new Float32Array(p.count);
    for(let n=0;n<p.count;n++){
      const x=source[n*3],y=source[n*3+1],z=source[n*3+2];
      phase[n]=j===2?x*2.74+z*2.136:x*.68+z*.35;
      if(!j)weight[n]=.14*smooth((y-1.02)/3.1);
      else if(j===1){const front=z<-5, u=front?(x+4.868)/4.632:(x+14.11)/7.845;weight[n]=.201*clamp(((front?2.971:3.783)-.48*sin(PI*u)-y)/.409)}
      else weight[n]=smooth(Math.min(x+9.81,11.17-x,z-10.8,17.45-z)*1.4);
    }
    return (t:number,w:number)=>{
      const wave=t*TAU/48*(j===0?11:j===1?32:10),gust=.41*sin(t*TAU/48*7)+.72;
      for(let n=0;n<p.count;n++){
        if(weight[n]===0)continue;
        const u=n*3,phi=phase[n],a=weight[n]*(sin(wave-phi)+.42*sin(wave*2+phi*.77));
        if(!j){dest[u]=source[u]+a*w*gust;dest[u+2]=source[u+2]+.38*w*a}
        else if(j===1){dest[u+2]=source[u+2]+w*(a+.41*weight[n]);dest[u+1]=source[u+1]+.47*w*Math.abs(a)}
        else{dest[u]=source[u]+.133*a;dest[u+1]=source[u+1]+.006*a;dest[u+2]=source[u+2]+.061*weight[n]*sin(.67*phi+wave)}
      }
      p.needsUpdate=true;
    };
  });
  // Individually timed puffs lift from the funnel; one instanced draw for the whole plume.
  const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xfff4dc,transparent:true,opacity:.51,depthWrite:false}),12);
  smoke.name='Chimney steam';smoke.frustumCulled=false;model.add(smoke);
  const smokePoint=new T.Object3D(),distance=new Float32Array(11);
  let previous=-1,prevWind=-1;
  function update(t:number,wind:number){
    if(previous===t&&wind===prevWind)return;previous=t;prevWind=wind;
    const {u,hatch,bus,tram,train,scooter,rail:localRail}=routes(t);
    const rail=game?game.service(t):localRail;
    const pos=[hatch,bus,0,0,0,0,train,tram,scooter];
    for(let j=0;j<roadIds.length;j++){
      const id=roadIds[j],o=fleet[id],c=copies[j],x=wrap(pos[id]);
      o.position.x=x;
      // The full consist, including both coaches, continues across the east/west boundary.
      c.position.x=x+(x<0?48:-48);
      c.visible=x<(id===7?-20.43:id===8?-22.78:-20.63)||x>(id===6?10.02:id===7?20.43:id===8?22.78:20.63);
    }
    distance[0]=-6.24-hatch;distance[1]=4.32-bus;distance[8]=-2.48-scooter;
    distance[6]=rail.distance%48;distance[7]=14.23-tram;
    if(game){
      fleet[6].position.x=rail.x;
      fleet[7].position.x=game.tram(t);
      distance[7]=14.23-fleet[7].position.x;
    }else{
      const open=smooth((u-.27)/.76)-smooth((u-3.26)/.86);
      doors[0].position.x=-.361*open;doors[1].position.x=.361*open;
      doors[0].position.z=doors[1].position.z=.085*open;
      const van=delivery(t);fleet[2].position.set(van.x,0,van.z);fleet[2].rotation.y=van.yaw;distance[2]=van.distance;
    }
    // Parked work machines have complete lift and discharge cycles. They stay within their work bays.
    const q=mod(t,12),rise=.874*(smooth(q/3.05)-smooth((q-7.11)/3.73));
    forks.position.y=rise;load.position.y=Math.max(0,rise-.032);
    const lift=smooth((q-.27)/3.31)-smooth((q-7.33)/3.524);
    excavator.rotation.y=.304*(smooth((q-2.48)/2.6)-smooth((q-7.05)/2.82));
    shoulder.rotation.z=-.367*lift;bucket.rotation.z=.218*lift-.528*(smooth((q-4.41)/1.26)-smooth((q-6.02)/1.37));
    const roll=(id:number,r:number)=>{
      const vanLength=7.468+(1.78-4.24)+4.24*PI/2+(6.129-4.24)+27.65+21.051-7.468;
      const length=id===2?vanLength:48;
      return distance[id]*TAU*Math.round(length/(TAU*r))/length;
    };
    for(const {part,id,r} of wheels)if(!game||id===6||id===7)part.rotation.z=roll(id,r);
    updateCoaches(rail.doors,rail.distance%48);
    const rotation=roll(6,meta.wheels[6][0][1]);
    for(const {pin,rod,link,x,z,phase} of rods){
      const dx=.268*cos(phase+rotation),dz=.268*sin(phase+rotation);
      pin.position.set(dx-x,dz-z,0);rod.position.copy(pin.position);
      const ax=1.566+x,ay=.5304-.621+z,bx=1.566+dx,by=.5304-.621+dz;
      link.rotation.z=Math.atan2(by,bx)-Math.atan2(ay,ax);link.scale.x=Math.hypot(bx,by)/Math.hypot(ax,ay);
    }
    // The aircraft runs up on its apron while the courier rolls with traffic.
    prop.rotation.x=TAU*(t*84/24)+1.4*sin(t*TAU*4/24);
    moveWater(t);
    sock.rotation.y=wind*(.23*sin(TAU*17*t/48)+.14*sin(t*TAU*10/48));sock.rotation.z=wind*(.135*sin(t*TAU*24/48)+.047*sin(t*TAU*60/48));
    quayCrane.rotation.y=.208*sin(t*TAU/24);
    const hoist=.673*sin(t*TAU/8);hook.position.y=hookY+hoist;rope.scale.y=1-hoist/3.515;rope.position.y=ropeY+(1-rope.scale.y)*6.775;
    for(const {normal,o,rate} of hands)o.quaternion.setFromAxisAngle(normal,t*rate);
    for(const [i,o] of gulls.entries())o.rotation.y=.44*sin(t*TAU/48*(7+i)+i);
    const light=u<4.22||u>19.07?2:u>17.69?1:0;
    for(let i=0;i<3;i++){lamps[i].material.emissiveIntensity=i===light?1.7:.004;lamps[i].material.color.setScalar(i===light?.16:.027)}
    for(let i=0;i<2;i++)bulbs[i].material.emissiveIntensity=1.6+.79*sin(t*TAU*52/48+i*PI);
    for(let j=0;j<copies.length;j++)if(copies[j].visible){
      const f=sourceParts[j],g=copyParts[j];
      for(let k=0;k<g.length;k++){g[k].position.copy(f[k].position);g[k].quaternion.copy(f[k].quaternion);g[k].scale.copy(f[k].scale)}
    }
    for(let i=0;i<smoke.count;i++){
      const life=mod(t*.5+i/smoke.count,1),age=life*2.12,old=(game?.service??service)(t-age);
      const r=.378*Math.pow(sin(life*PI),.76);
      const drift=(rail.distance-old.distance)*.132;
      const puff=old.x-1.753-drift+wind*.927*life+.109*sin(i*7.1)*life;
      smokePoint.position.set(game?puff:wrap(puff),8.14+2.14*life,-14.98+life*(.39*sin(i*2+t*TAU/48)+.23));
      smokePoint.rotation.set(i+t*TAU/12,life*2,life*3+i);smokePoint.scale.setScalar(r);smokePoint.updateMatrix();smoke.setMatrixAt(i,smokePoint.matrix);
    }
    smoke.instanceMatrix.needsUpdate=true;
    for(const action of windMeshes)action(t,wind);
    updateCrowd(t);
  }
  return {fleet,copies,update,sourceTris};
}
