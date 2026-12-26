import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {coaches} from './routes';

// Compact reefers converted to two short, low-entry passenger saloons. +Z is the platform side.
const dark=0x172332,coal=0x363446,iron=0x536075,chrome=0xb8c6bc,gold=0xffbd4b,cream=0xffe5aa,
  paper=0xfff0cb,wine=0x852639,red=0xb7353d,plum=0x532339,pine=0x126066,glass=0x345569;
const sides=[-1,1];
export function makeCoaches(engine:T.Group,clip:T.Plane[]){
  const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,clippingPlanes:clip,clipShadows:true});
  const parts:T.BufferGeometry[]=[];
  function add(geo:T.BufferGeometry,x:number,y:number,z:number,color:number){
    const p=geo.index?geo.toNonIndexed():geo;p.deleteAttribute('uv');p.translate(x,y,z);
    const rgb=new T.Color(color),array=new Float32Array(p.attributes.position.count*3);
    for(let i=0;i<array.length;i+=3)rgb.toArray(array,i);
    p.setAttribute('color',new T.BufferAttribute(array,3));parts.push(p);
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,col:number)=>add(new T.BoxGeometry(w,h,d),x,y,z,col);
  function disk(x:number,y:number,z:number,r:number,d:number,col:number,sides=12){add(new T.CylinderGeometry(r,r,d,sides).rotateX(Math.PI/2),x,y,z,col)}
  function batch(key:string){
    const obj=new T.Mesh(mergeGeometries(parts)!,mat);obj.name=key;obj.castShadow=obj.receiveShadow=true;
    for(const g of parts)g.dispose();parts.length=0;return obj;
  }
  // Steel wheel, rail head radius 284 mm. Reuse the same axle pair eight times.
  disk(0,0,0,.061,1.61,iron);
  for(const s of sides){
    disk(0,0,s*.699,.2895,.144,coal,16);disk(0,0,s*.777,.237,.039,chrome,16);disk(0,0,s*.804,.198,.03,dark,16);
    for(let k=0;k<4;k++)add(new T.BoxGeometry(.368,.03,.025).rotateZ(k*Math.PI/4),0,0,s*.827,iron);
    disk(0,0,s*.856,.081,.053,gold,10);
  }
  const wheel=batch('Coach axle');
  for(const [j,center] of coaches.entries()){
    const base=new T.Group();base.name=`Passenger coach ${j+1}`;base.position.x=center;engine.add(base);
    const paint=j?pine:wine, lining=j?0x21807a:red;
    box(0,.54,0,4.997,.197,1.568,dark);box(0,.644,0,5.014,.104,1.967,0x946340);
    box(0,.379,0,1.419,.228,1.063,iron);
    for(const s of sides){
      for(const t of sides){
        const axle=wheel.clone();axle.position.set(s*1.613+t*.361,.284,0);base.add(axle);
      }
      box(s*1.613,.495,0,1.392,.167,1.696,coal);
      for(const e of sides){
        box(s*1.613,.367,e*.84,1.303,.112,.085,iron);
        for(let k=0;k<3;k++)box(s*1.613,.25+k*.065,e*.9,.524-k*.037,.042,.068,chrome);
        box(s*2.461,1.64,e*.724,.104,2.011,.444,paint);
        box(s*2.512,1.873,e*.728,.029,.802,.328,dark);
        box(s*2.465,2.022,e*.924,.063,1.332,.082,gold);
        box(s*2.511,.787,e*.692,.112,.166,.174,iron);
        box(s*2.58,.787,e*.692,.066,.247,.277,coal);
      }
      box(s*2.445,1.645,0,.127,1.996,1.115,plum);box(s*2.501,1.721,0,.161,1.832,.956,dark);
      box(s*2.538,2.022,0,.122,.804,.627,glass);
      if(j===1&&s===1)for(const e of sides){box(2.55,1.17,e*.782,.11,.183,.173,gold);box(2.619,1.17,e*.782,.037,.106,.132,0xff4532)}
    }
    box(-2.664,.853,0,.762,.142,.194,dark);box(-2.66,.875,0,.245,.157,.28,iron);
    // Open centre vestibule: the inner wall is set back and does not span the doorway.
    box(0,1.62,-.899,5.035,1.986,.118,paint);box(0,1.991,-.969,4.81,.964,.066,cream);
    box(0,2.619,0,5.107,.184,1.999,cream);
    for(const s of sides){
      const xx=1.511*s;
      box(xx,1.638,.856,1.999,2.004,.119,paint);
      for(const face of sides){
        const z=face*.973;
        box(xx,1.051,z,1.982,.843,.091,paint);
        box(xx,.728,z+face*.052,1.969,.078,.025,gold);
        box(xx,1.423,z+face*.048,1.979,.042,.032,gold);
        box(xx,1.991,z,1.982,1.035,.096,cream);
        box(xx,1.52,z+face*.073,2.022,.055,.061,paper);
        for(const q of sides){
          const x=xx+q*.473;
          box(x,2.009,z+face*.064,.823,.911,.048,plum);
          box(x,2.009,z+face*.093,.749,.828,.021,glass);
          box(x,2.31,z+face*.108,.731,.159,.015,0x67919e);
          box(x,2.194,z+face*.116,.757,.039,.033,gold);
          box(x,1.614,z+face*.116,.777,.041,.042,paper);
          box(x,1.074,z+face*.055,.837,.464,.034,lining);
          box(x,1.065,z+face*.077,.738,.366,.021,paint);
          if((s===q)!==!!j||q===1){
            // Passengers visible in the compartment windows.
            const x0=x+q*.067;
            box(x0,1.741,z+face*.116,.316,.182,.034,j===0?0xd56b39:0xa84e3a);
            disk(x0,1.913,z+face*.117,.138,.038,0xe9ac71,8);
            box(x0,2.006,z+face*.139,.263,.105,.034,q===1?dark:0x744135);
            box(x0-.11,1.933,z+face*.143,.063,.112,.035,dark);
          }
        }
        for(const dx of [-.962,.962])box(xx+dx,1.574,z+face*.081,.065,1.936,.054,gold);
      }
    }
    for(const s of sides){
      box(0,2.545,s*1.013,5.037,.16,.132,paint);box(0,2.633,s*1.061,5.082,.054,.078,gold);
      box(s*.541,1.585,.972,.052,1.857,.227,dark);box(s*.568,1.603,1.11,.033,1.633,.047,gold);
      box(s*.61,1.552,1.111,.14,.045,.062,gold);
      box(s*.587,.802,1.113,.111,.035,.062,gold);
    }
    box(0,1.641,-1.012,.978,1.917,.078,lining);box(0,1.97,-1.068,.69,.749,.054,glass);
    for(const s of sides)box(s*.487,1.426,-.059,.069,1.417,1.717,0x54372e);
    box(0,.58,.999,1.038,.078,.235,chrome);box(0,.48,1.106,1.046,.061,.142,iron);
    box(0,.451,1.164,1.053,.045,.078,gold);box(0,.611,1.086,1.042,.038,.055,gold);
    // Shallow barrel roof, rolled gutter and ventilated clerestory.
    box(0,2.694,0,5.168,.115,2.212,coal);box(0,2.781,0,5.115,.122,1.971,iron);
    for(const s of sides)add(new T.BoxGeometry(5.158,.118,.464).rotateX(s*.226),0,2.756,s*.87,0x445365);
    box(0,2.875,0,4.227,.119,1.167,plum);box(0,2.971,0,4.374,.114,1.282,0x536575);
    for(let k=-4;k<=4;k++){
      box(k*.461,3.031,0,.029,.027,1.259,chrome);
      for(const s of sides)box(k*.459,2.876,s*.596,.355,.071,.035,0x92adad);
    }
    for(const x of [-1.461,0,1.461])box(x,3.075,0,.32,.088,.581,coal);
    // Brass plate, enamelled service numeral and tail belt.
    box(0,2.522,1.104,.651,.211,.039,dark);box(0,2.515,1.135,.588,.139,.028,gold);
    for(const x of (j?[-.053,.053]:[0]))box(x,2.513,1.162,.052,.134,.036,paint);
    base.add(batch('Heritage saloon '+(j+1)));
    for(const s of sides){
      box(0,1.577,1.061,.515,1.78,.113,lining);box(0,1.889,1.133,.408,.872,.049,cream);
      box(0,1.889,1.161,.33,.79,.029,glass);box(0,2.169,1.18,.328,.155,.021,0x67919e);
      box(0,1.111,1.136,.411,.434,.058,paint);box(-s*.143,1.277,1.178,.036,.177,.048,gold);
      box(-s*.236,1.578,1.134,.02,1.763,.04,gold);
      const door=batch(s<0?'Sliding leaf L':'Sliding leaf R');door.position.x=s*.26;base.add(door);
    }
  }
  const axles:T.Object3D[]=[],leaves:T.Object3D[]=[];
  engine.traverse(o=>{if(o.name==='Coach axle')axles.push(o);if(o.name.startsWith('Sliding leaf'))leaves.push(o)});
  return (door:number,m:number)=>{
    for(const axle of axles)axle.rotation.z=m*27*Math.PI*2/48;
    for(const leaf of leaves){leaf.position.x=(leaf.name.endsWith('L')?-1:1)*(.26+.528*door);leaf.position.z=.035*door}
  };
}