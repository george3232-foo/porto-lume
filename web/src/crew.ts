import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// One merged draw per crew member. Coordinates are measured in each vehicle's own frame.
export function crew(vehicle:3|4|8,planes:T.Plane[]){
  const scooter=vehicle===8,tractor=vehicle===3;
  const ink=0x273044,boots=0x302532,denim=0x395a80,skin=tractor?0xbe6d47:0xe7a270;
  const shirt=scooter?0xde492d:tractor?0xfac96a:0xef8233,hat=scooter?0xffefcc:tractor?0x327064:0xffc342;
  const parts:T.BufferGeometry[]=[];
  const V=(x:number,y:number,z:number)=>new T.Vector3(x,z,-y);
  const org=V(scooter?.286:tractor?.565:.826,0,scooter?.824:tractor?1.365:1.213);
  const scale=scooter?1:tractor?.918:.926;
  function add(g:T.BufferGeometry,pos:T.Vector3,color:number,quat?:T.Quaternion){
    const part=g.index?g.toNonIndexed():g;
    if(quat)part.applyQuaternion(quat);
    part.translate(pos.x,pos.y,pos.z);part.deleteAttribute('uv');
    part.computeVertexNormals();const c=new T.Color(color),a=new Float32Array(part.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)c.toArray(a,i);
    part.setAttribute('color',new T.BufferAttribute(a,3));parts.push(part);
  }
  function limb(a:T.Vector3,b:T.Vector3,r:number,s:number,color:number){const u=b.clone().sub(a);add(new T.CylinderGeometry(s,r,u.length()+.012,7),a.clone().lerp(b,.5),color,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.normalize()))}
  function round(x:number,y:number,z:number,w:number,d:number,h:number,color:number){add(new T.IcosahedronGeometry(1,0).scale(w,d,h),V(x,y,z),color)}
  function box(x:number,y:number,z:number,w:number,d:number,h:number,color:number){add(new T.BoxGeometry(w,h,d),V(x,y,z),color)}
  const head=scooter?-.214:-.151;
  round(0,0,.077,.199,.137,.222,denim);
  limb(V(-.013,0,.094),V(head+.053,0,.501),.171,.211,shirt);
  if(!scooter)limb(V(-.071,0,.299),V(-.08,0,.35),.198,.204,0xffeb95);
  limb(V(head+.054,0,.461),V(head,0,.639),.083,.085,skin);
  round(head,0,.692,.192,.224,.186,skin);round(head+.043,0,.77,.178,.145,.191,ink);
  limb(V(head,0,.778),V(head,0,.914),.217,.132,hat);
  limb(V(head,0,.759),V(head,0,.792),.22,.213,hat);
  if(scooter){
    box(head-.157,0,.719,.067,.303,.091,ink);box(head-.193,0,.735,.014,.247,.025,0x9fcdd2);
    box(.156,0,.331,.204,.327,.394,0x294e71);box(.17,0,.448,.201,.353,.062,0xffcb59);
  }else box(head-.14,0,.768,.237,.32,.045,hat);
  for(const s of [-1,1]){
    if(!scooter)box(head-.15,.066*s,.702,.03,.03,.039,ink);
    const knee=V(-.39,s*.165,-.076),foot=V(-.449,s*.164,-.484);
    limb(V(.026,s*.116,.087),knee,.11,.088,denim);limb(knee,foot,.092,.077,denim);
    box(-.502,s*.164,-.493,.247,.153,.109,boots);
    const hand=V(scooter?-.727:tractor?-.405:-.584,s*(scooter?.333:.188),scooter?.331:tractor?.21:.311),elbow=V(-.344,s*.263,.272);
    limb(V(head+.05,s*.151,.457),elbow,.097,.08,shirt);limb(elbow,hand,.073,.065,skin);round(hand.x,-hand.z,hand.y,.079,.091,.077,boots);
  }
  const geo=mergeGeometries(parts)!;geo.scale(scale,scale,scale);geo.translate(org.x,org.y,org.z);
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({flatShading:true,vertexColors:true,clippingPlanes:scooter?planes:null,clipShadows:scooter}));
  m.castShadow=m.receiveShadow=true;m.name=scooter?'Courier':tractor?'Market driver':'Stevedore';return m;
}