// Exercise the actual exported mesh attributes, moving joints and 48-second transit cycle without a GPU.
import * as T from 'three';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {animatePort, routes} from './src/port';
import {crossing} from './src/crowd';
const dir='public/';const buf=readFileSync(dir+'Porto-Lume.glb');const size=buf.readUInt32LE(12),start=28+size;
const gl=JSON.parse(buf.toString('utf8',20,20+size)),meta=JSON.parse(readFileSync(dir+'motion.json','utf8'));
function attr(i){const a=gl.accessors[i],view=gl.bufferViews[a.bufferView],dim={VEC3:3,VEC2:2,SCALAR:1}[a.type];const C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];return new T.BufferAttribute(new C(buf.buffer,buf.byteOffset+start+view.byteOffset,a.count*dim),dim)}
const mats=gl.materials.map(()=>new T.MeshBasicMaterial({map:new T.Texture()}));
const model=new T.Group(),nodes=gl.nodes.map(a=>{
  const prim=a.mesh!==undefined&&gl.meshes[a.mesh].primitives[0];let node;
  if(prim){const g=new T.BufferGeometry();for(const [k,i] of Object.entries(prim.attributes))g.setAttribute(({POSITION:'position',TEXCOORD_0:'uv'})[k]||k.toLowerCase(),attr(i));g.setIndex(attr(prim.indices));node=new T.Mesh(g,mats[prim.material])}else node=new T.Group();
  if(a.translation)node.position.fromArray(a.translation);if(a.rotation)node.quaternion.fromArray(a.rotation);node.name=a.name;return node;
});
gl.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])));gl.scenes[0].nodes.forEach(i=>model.add(nodes[i]));
const {fleet,update,sourceTris,copies}=animatePort(model,meta,{capabilities:{getMaxAnisotropy:()=>8}});
assert.equal(sourceTris,260648);assert.equal(fleet.length,11);let cnt=0;
const frames=[0,.7,2,4.6,6,8,10,12,14,16,18,21,24,32,40,48,62,96,3600];
for(const t of frames){
 update(t,1);model.updateMatrixWorld(true);model.traverse(o=>{assert(o.matrixWorld.elements.every(Number.isFinite),o.name)});
 for(const id of [0,1,8]){const c=copies[[0,1,8].indexOf(id)];if(c.visible)assert(Math.abs(Math.abs(c.position.x-fleet[id].position.x)-48)<.0001)}
 const people=model.getObjectByName('people').geometry.getAttribute('position');assert(people.array.every(Number.isFinite));
 const pt=new T.Box3(),minY=[];for(const [id,a] of fleet.entries()){
  pt.setFromObject(a,true);minY.push(pt.min.y.toFixed(3));const d=pt.getSize(new T.Vector3());assert(d.length()<(id===6?18:10),`loose pieces ${id} · ${t}: ${d.toArray()}`);
  if([0,1,2,3,4,5,6,7,8,10].includes(id))assert(Math.abs(pt.min.y-(id===8?.003:meta.parking[id][2]))<.05,`road contact ${id} · ${t}: ${pt.min.y}`);
 }
 assert(Math.abs(fleet[7].position.z+1.02)<1e-6);assert(Math.abs(fleet[6].position.z+14.98)<1e-6);cnt++;
}
const hits={},trips={};let min=100;
for(let i=0;i<48*60;i++){
 const t=i/60,{hatch,bus,tram,scooter}=routes(t);
 for(const j of [26,27,28,29,30,31]){
   const {z}=crossing(j,t),x=meta.actors[j][0];
   for(const [name,X,Z,w,d] of [['Rosso',hatch,1.78,2.052,1.19],['Bus',bus,4.59,3.229,1.273],['Scooter',scooter,4.5,1.071,.43],['Tram',tram,-1.02,3.445,1.089]]){
     const dx=(Math.abs(((x-X+120)%48)-24))-w,dz=Math.abs(z-Z)-d;
     const dist=Math.hypot(Math.max(0,dx),Math.max(0,dz));min=Math.min(dist,min);
     if(dist<.32){const key=name+'_'+j;hits[key]=(hits[key]||0)+1;trips[key]=[t,dist]}
   }
 }
}
console.log('GLB',sourceTris,'triangles,',cnt,'poses, 2880 crossing frames, closest pedestrian centre to vehicle box',min,'m',hits,trips);
assert.equal(Object.keys(hits).length,0);
import {tugAt} from './src/harbor';
import {delivery,service,traveller,wrap} from './src/routes';
// Verify every metre of a full duty cycle including the departure and the two cut edges.
const body=model.getObjectByName('v9_body').geometry.getAttribute('position');const points=[];
for(let j=0;j<body.count;j++)if(body.getY(j)>.134)points.push([body.getX(j),body.getZ(j)]);
const hull=[];
for(let i=0;i<120;i++){
 const theta=i*Math.PI/60,dx=Math.sin(theta),dz=Math.cos(theta);let score=-1e6,q;
 for(const p of points){const measure=dx*p[0]+dz*p[1];if(measure>score){score=measure;q=p}}
 hull.push(q);
}
let minBank=10,minSpeed=1e3,doorsCrossed=0,vehicleGap=30,who='',closestPed=10;
const sat=(a,b)=>{
 let best=-1e6;
 for(const theta of [a[2],b[2]])for(const side of [0,Math.PI/2]){
  const phi=theta+side,dx=Math.cos(phi),dz=-Math.sin(phi);
  const length=q=>Math.abs(Math.cos(phi-q[2]))*q[3]+Math.abs(Math.sin(phi-q[2]))*q[4];
  best=Math.max(best,Math.abs((a[0]-b[0])*dx+(a[1]-b[1])*dz)-length(a)-length(b));
 }
 return best;
};
for(let i=0;i<48*60;i++){
 const t=i/60,d=1/60,boat=tugAt(t),b=tugAt(t+d),s=Math.sin(boat.yaw),c=Math.cos(boat.yaw);
 const advance=(-(b.x-boat.x)*c+(b.z-boat.z)*s)/d;minSpeed=Math.min(minSpeed,advance);
 assert(advance>.5);assert(Math.abs(wrap(service(t+d).x-service(t).x))<.09&&wrap(service(t+d).x-service(t).x)<=1e-7);
 for(const [x,z] of hull){const X=boat.x+c*x+s*z,Z=boat.z-s*x+c*z;minBank=Math.min(minBank,Z-11.01,17.46-Z,X+9.48,10.88-X,Math.hypot(X+8.794,Z-15.88)-.4,Math.hypot(X-9.914,Z-12.02)-.4)}
 for(const n of [5,6,9,10]){
  const p=traveller(n,t),next=traveller(n,t+d);
  if((p.z+13.93)*(next.z+13.93)<0){doorsCrossed++;assert.equal(service(t).doors,1);assert(Math.abs(p.x-[-5.67,-.26][p.coach])<.04)}
  assert(Math.hypot(wrap(p.x-next.x),p.z-next.z)<.102);
 }
 const r=routes(t),van=delivery(t),a=[van.x,van.z,van.yaw,3.074,1.275];
 for(const [name,x,z,w,h] of [['Hatch',r.hatch,1.78,2.05,1.19],['Bus',r.bus,4.59,3.214,1.275],['Tram',r.tram,-1.02,3.45,1.09],['Scooter',r.scooter,4.5,1.07,.424]])for(const offset of [-48,0,48]){
   const dist=sat(a,[wrap(x)+offset,z,0,w,h]);if(dist<vehicleGap){vehicleGap=dist;who=name+' at '+t.toFixed(3)}
 }
 for(let n=26;n<32;n++){const p=crossing(n,t),pt=[meta.actors[n][0],p.z,0,.22,.22];closestPed=Math.min(closestPed,sat(a,pt))}
}
for(const n of ['v0_wheel0L','v0_wheel0R']){
 const attr=model.getObjectByName(n).geometry.getAttribute('position');
 const z=Array.from({length:attr.count},(_,i)=>attr.getZ(i));assert(Math.abs(Math.max(...z)-Math.min(...z)-.275)<.000002);
 let sum=0,xx=0;for(let i=0;i<z.length;i++){const x=attr.getX(i);sum+=x*z[i];xx+=x*x}assert(Math.abs(sum/xx)<.001);
}
console.log({minBank,minSpeed,doorsCrossed,vehicleGap,who,closestPed});assert.equal(doorsCrossed,8);assert(minBank>.055);assert(vehicleGap>.05);assert(closestPed>.026);
// Compare the moving assemblies either side of the 48 s cycle, including the foam and original crowd batches.
function capture(t){
  update(t,1);model.updateMatrixWorld(true);
  const selected=['v0_wheel0L','v0_wheel0R','v2_wheel0','v6_body','v6_rod_left','v6_link_right','v7_body','v8_body','v9_body','v10_prop','v4_fork','v5_bucket','Sliding leaf L','Sliding leaf R','Coach axle','crane','hook','buoy0','buoy1','sock'];
  const poses=selected.flatMap(key=>model.getObjectByName(key).matrixWorld.elements.slice());
  const vertices=['garden','flags','waves','people','Mira | bow waves & prop wash','Mira | divergent waves'].map(n=>model.getObjectByName(n).geometry.getAttribute('position').array.slice());
  return [poses,...vertices];
}
let largestDelta=0;
const first=capture(0),last=capture(48);
for(const [k,src] of first.entries()){
  const dst=last[k];for(let j=0;j<src.length;j++)largestDelta=Math.max(largestDelta,Math.abs(src[j]-dst[j]));
}
console.log('Max change across the 48 s motion loop:',largestDelta);assert(largestDelta<.00004);