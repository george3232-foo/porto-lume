import * as T from 'three';
import {traveller} from './routes';

const {sin,cos,PI}=Math;
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function smooth(x:number){x=clamp(x);return x*x*(3-2*x)}
// World X east, +Z seawards. People face +Z in their local frame.
// Small errands stay within a plaza, platform, work area, or promenade.
const walks:Record<number,[number,number,number]>={
  0:[-1.03,.11,8],1:[.19,.63,10],2:[-.85,.37,10],4:[.71,.18,7],
  7:[1.57,-.02,12],8:[1.26,.028,9],
  11:[.83,.11,9],13:[-.45,.2,6],14:[-1.24,.015,8],16:[-1.06,-.14,8],17:[.57,-.11,9],
  23:[-.9,.12,8],25:[1.6,-.01,11],32:[-.58,-.24,8],33:[.94,-.04,10],
  34:[-.14,-.54,9],35:[.97,-.03,10],37:[-.43,.21,9],39:[-.17,.83,9],41:[.68,.06,8],
  42:[-1.56,.047,11],43:[-.64,.17,9],45:[.52,.62,9],46:[-1.15,.054,9],
  47:[.68,.89,9],48:[.12,-1.26,9],49:[-.03,1.03,8],50:[-.9,-.21,9],51:[.35,-.42,10],
  52:[.04,-1.28,9],53:[.81,.1,8],54:[.17,1.54,10],55:[.26,-.54,7],58:[.99,.19,9],
  59:[.65,-.6,8],62:[-.12,-.65,9],65:[.9,-.11,10],68:[-1.09,.01,8],69:[-.56,-.04,8]
};
export function crossing(index:number,time:number){
  const forward=index<28, dir=forward?-1:1;
  const row=index-26, mid=[1.333,2.414,4.292,2.874,1.664,2.473][row];
  const top=[-2.96,-2.87,-2.93,-2.87,-2.94,-2.92][row];
  const bottom=[6.48,6.61,6.46,6.83,6.38,6.45][row];
  const start=forward?bottom:top,finish=forward?top:bottom;
  const T0=24, turn=Math.floor((time+12)/T0),u=time-turn*T0,back=turn%2!==0;
  const a=back?finish:start, b=back?start:finish;
  const pre=4.75+row*.04, post=4.12-row*.045;
  const v=(b-a)/(pre+post),m=back?a+(b-a)*(1-(mid-start)/(finish-start)):mid;
  const z=u<0?a+(m-a)*smooth(Math.min(.67,(u+pre)/pre*.67))/smooth(.67):m+(b-m)*(1-smooth(Math.min(.67,(1-u/post)*.67))/smooth(.67));
  const g=u<-pre||u>post?0:Math.min(1,Math.min(u+pre,post-u)*2.5);
  const heading=dir*(back?-1:1)>0?0:PI;
  const yaw=heading+PI*smooth((u-post-4)/1.65);
  return {z:Math.max(top,Math.min(bottom,z)),yaw,g,travel:Math.abs(z-a),v};
}

export function makeCrowd(mesh:T.Mesh,actors:number[][],options?:{
  passenger:typeof traveller;
  yieldToTraffic?:(id:number,x:number,z:number,t:number)=>{x:number,z:number};
  offsets:Record<number,[number,number]>;
}){
  const g=mesh.geometry, pos=g.getAttribute('position') as T.BufferAttribute;
  const raw=pos.array.slice() as Float32Array,ids=g.getAttribute('_motion');
  const out=pos.array as Float32Array;
  const spans:{first:number,last:number,id:number}[]=[];
  for(let i=0;i<ids.count;){const id=ids.getX(i)-1;let j=i+1;while(j<ids.count&&ids.getX(j)===id)j++;spans.push({first:3*i,last:3*j,id});i=j}
  const table=actors.map(([x,y,z,degrees,q,stride],i)=>{
    const angle=degrees*PI/180, inverse=new T.Matrix4().makeRotationY(-angle).multiply(new T.Matrix4().makeTranslation(-x,-z,y));
    const bones=[[0,0,0],[-.102,.833,0],[.102,.833,0],[-.193,1.262,.006],[.193,1.262,.006],[0,1.321,.026]].map(([bx,by,bz])=>{
      const point=new T.Vector3(bx*q,by*q,bz*q);
      return {point,bind:new T.Matrix4().makeTranslation(-point.x,-point.y,-point.z).multiply(inverse),mat:new T.Matrix4()};
    });
    return {i,x,y:-y,z,q,angle,stride,bones,walk:walks[i],phase:i*2.39996};
  });
  const matrices=table.flatMap(t=>t.bones.map(b=>b.mat.elements));
  const base=new T.Matrix4(),rotation=new T.Matrix4();
  pos.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
  return (t:number)=>{
    for(const {x,y,z,q,angle,stride,i,walk,phase,bones} of table){
      let X=x,Z=y,height=z,heading=angle,gait=0,travel=0;
      if(i===5||i===6||i===9||i===10){
        const a=(options?.passenger??traveller)(i,t);X=a.x;Z=a.z;height=a.height;heading=a.yaw;gait=a.g;travel=a.travel;
      }else if(i>=26&&i<=31){
        const a=crossing(i,t);Z=a.z;gait=a.g;travel=a.travel;heading=a.yaw;
        height=Z<-2.57?(i===28||i===29?.11:.115)*smooth((-Z-2.52)/.19):Z>5.96?(i>=30?.04:.14)*smooth((Z-5.925)/.186):0;
      }else if(walk){
        const [dx,dz,len]=walk, u=(t*Math.round(48/len)/48+(i*.347)%1)%1,half=u<.5?u*2:(u-.5)*2;
        const h=smooth(half/.79),dist=Math.hypot(dx,dz);
        X+=dx*(u<.5?h:1-h);Z+=dz*(u<.5?h:1-h);
        if(i===7||i===8)Z=-11.157;
        heading=Math.atan2(dx,dz)+(u<.5?0:PI)+PI*smooth((half-.8)/.19);
        travel=dist*h;gait=clamp(half*8)*clamp((.79-half)*8)*Math.min(1,dist*.85);
      }
      const step=sin(travel*5.41/q+phase),bounce=.029*gait*Math.abs(step),breath=.014*sin(t*1.9634954+phase);
      const offset=options?.offsets[i];
      if(offset){X+=offset[0];Z+=offset[1]}
      if(options?.yieldToTraffic&&height<1.7){
        const yieldBy=options.yieldToTraffic(i,X,Z,t);X+=yieldBy.x;Z+=yieldBy.z;
      }
      base.makeRotationY(heading);base.setPosition(X,height,Z);
      for(let j=0;j<6;j++){
        const {mat,point,bind}=bones[j];const side=j===1||j===3?-1:1;
        let lift=0;
        if(j===1||j===2){
          const swing=side*(step*.325-stride/.79)*gait;
          rotation.makeRotationX(swing);lift=gait*(.036*Math.max(0,side*cos(travel*5.41/q+phase))-.023*step*step);
        }else if(j===3||j===4){
          rotation.makeRotationX(-side*.37*gait*step+side*breath*2+.055*sin(phase+t*1.8325957));lift=bounce;
        }else if(j===5){rotation.makeRotationY(.165*sin(t*1.04719755+phase)+.086*cos(t*1.8325957-phase));lift=bounce+breath*.53}
        else{rotation.makeRotationZ(breath*.44+gait*step*.021);lift=bounce}
        rotation.setPosition(point.x,point.y+lift,point.z);
        mat.multiplyMatrices(base,rotation).multiply(bind);
      }
    }
    for(const {first,last,id} of spans){const m=matrices[id];for(let i=first;i<last;i+=3){
      const x=raw[i],y=raw[i+1],z=raw[i+2];
      out[i]=m[0]*x+m[4]*y+m[8]*z+m[12];out[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];out[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
    }}
    pos.needsUpdate=true;
  };
}
