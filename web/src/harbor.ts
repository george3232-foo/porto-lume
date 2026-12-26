import * as T from 'three';
import {mod,smooth} from './routes';
const {PI,sin,cos}=Math,TAU=2*PI;
const R=.94,half=4.79,cx=.415,cz=14.235,straight=6.68,turn=12-straight;
// Integrate the forward tangent, easing the helm through each turn. Speed stays positive.
const N=640,px=new Float64Array(N+1),pz=new Float64Array(N+1);
for(let i=1;i<=N;i++){
  const a=PI*smooth((i-.5)/N);px[i]=px[i-1]-cos(a);pz[i]=pz[i-1]+sin(a);
}
const unit=2*R/pz[N],slow=unit*N/turn,extra=(2*half/straight-slow);
export function tugAt(time:number){
  const p=mod(time+3.18,24),q=p%12,sign=p<12?1:-1;
  let x,z,yaw,speed,yawRate;
  if(q<straight){
    x=half-slow*q-extra*(q-straight/TAU*sin(TAU*q/straight));z=-R;yaw=0;
    speed=slow+extra*(1-cos(TAU*q/straight));yawRate=0;
  }else{
    const f=(q-straight)/turn,u=N*f,i=Math.min(N-1,Math.floor(u)),a=u-i;
    x=-half+unit*(px[i]+a*(px[i+1]-px[i]));z=-R+unit*(pz[i]+a*(pz[i+1]-pz[i]));
    yaw=PI*smooth(f);speed=slow;yawRate=PI*6*f*(1-f)/turn;
  }
  return {x:cx+sign*x,z:cz+sign*z,yaw:yaw+(sign<0?PI:0),speed,yawRate};
}
const WATER=-.81;
// The surface responds to the current hull and several time-delayed wave sources. Foam is emitted in world space.
export function harbor(model:T.Group,boat:T.Group,water:T.Mesh,buoys:T.Mesh[]){
  const material=water.material as T.MeshLambertMaterial;
  water.material=material.clone();const sea=water.material as T.MeshLambertMaterial;
  const boatInfo=new T.Vector4(),time={value:0};
  sea.onBeforeCompile=s=>{
    s.uniforms.vessel={value:boatInfo};s.uniforms.seaTime=time;
    s.vertexShader='varying vec3 basin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n basin=position;');
    s.fragmentShader='varying vec3 basin; uniform vec4 vessel; uniform float seaTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(basin.y > -.812){
        vec2 p=basin.xz-vessel.xy;
        float stern=dot(p,vessel.zw),side=abs(dot(p,vec2(-vessel.w,vessel.z)));
        float outer=length(vec2(max(0.,abs(stern)-1.63),side));
        float ring=sin(outer*22.-seaTime*6.2831853+stern*1.7);
        float decay=exp(-1.6*max(0.,outer-.85));
        float ripple=sin(8.4*basin.x+14.2*basin.z+seaTime*1.57079633)+cos(17.8*basin.z+sin(11.3*basin.x-seaTime*1.30899694));
        outgoingLight *= 1.+.034*ripple+.085*ring*decay;
        outgoingLight += vec3(.045,.16,.17)*decay*smoothstep(.58,1.,ring+.26*ripple);
      }
      #include <opaque_fragment>`);
  };
  const count=184,geometry=new T.BufferGeometry(),vertices=new Float32Array(count*18),colors=new Float32Array(count*24);
  const position=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage),color=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',position);geometry.setAttribute('color',color);
  const foam=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));
  foam.name='Mira | bow waves & prop wash';foam.frustumCulled=false;foam.renderOrder=2;model.add(foam);
  const track=new T.BufferGeometry(),trailP=new T.BufferAttribute(new Float32Array(196*3),3),trailC=new T.BufferAttribute(new Float32Array(196*4),4);
  track.setAttribute('position',trailP);track.setAttribute('color',trailC);const ind:number[]=[];
  for(let k=0;k<2;k++)for(let i=0;i<48;i++){const p=k*98+i*2;ind.push(p,p+1,p+2,p+1,p+3,p+2)}
  track.setIndex(ind);const trail=new T.Mesh(track,foam.material);trail.name='Mira | divergent waves';trail.frustumCulled=false;trail.renderOrder=2;model.add(trail);
  const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];
  function streak(i:number,x:number,z:number,c:number,s:number,len:number,w:number,a:number,blue:number){
    for(let j=0;j<6;j++){
      const u=corners[2*j]*len*.5,v=corners[2*j+1]*w*.5;
      const X=x+u*c+v*s,Z=z-u*s+v*c;
      const visible=smooth((17.44-Z)*3)*smooth((Z-11.025)*4)*smooth((X+9.54)*2)*smooth((10.92-X)*2);
      position.setXYZ(i*6+j,X,WATER+.014+(i%3)*.001,Z);
      color.setXYZW(i*6+j,.38+.51*blue,.91+.085*blue,.91+.087*blue,visible*a);
    }
  }
  return (t:number)=>{
    const h=tugAt(t),c=cos(h.yaw),s=sin(h.yaw),strength=h.speed*.447,period=TAU*t/24;
    boat.position.set(h.x,-1.072+.036*sin(6*period),h.z);
    boat.rotation.order='YXZ';boat.rotation.set(.017*sin(4*period)-.018*h.yawRate,h.yaw,.012*cos(5*period),'YXZ');
    boatInfo.set(h.x,h.z,c,-s);time.value=mod(t,24);
    // Filaments start at the prow and turn outwards along the hull.
    for(let i=0;i<56;i++){
      const j=i%28,u=j/27,edge=i<28?-1:1,b=-2.63+u*4.96;
      const d=edge*(.16+1.045*(1-Math.exp(-8*u))+.058*sin(5*period+i*2.17)+.19*u*u*strength);
      const bend=-edge*.91*Math.exp(-u*9);
      streak(i,h.x+b*c+d*s,h.z-b*s+d*c,cos(h.yaw+bend),sin(h.yaw+bend),.226,.042+.043*strength,(.37+.58*strength)*(.83+.17*cos(i*2+6*period)),.82);
    }
    for(let i=56;i<count;i++){
      const f=mod((i-56)*.618033989+t/3,1),age=f*3,old=tugAt(t-age),cs=cos(old.yaw),sn=sin(old.yaw);
      const e=i%2?1:-1,trail=i%4<2;
      // Previous stern transform, with foam carried by the propeller jet and spreading laterally as it ages.
      const side=e*(trail?.81+age*.36:.04+.58*Math.abs(sin(i*4.172))+.23*age)+.11*sin(i+f*9);
      const along=2.39+age*(.45+.183*old.speed)+.16*sin(i*1.7);
      const x=old.x+along*cs+side*sn+.08*age,z=old.z-along*sn+side*cs+.043*sin(i+age*2);
      const fade=(1-f)*(1-f)*smooth(f*16)*(.64+.27*old.speed),px=x-h.x,pz=z-h.z;
      const outside=smooth((Math.hypot(Math.max(0,Math.abs(px*c-pz*s)-1.72),px*s+pz*c)-.835)*3.1);
      streak(i,x,z,cs,sn,.194+.312*Math.abs(sin(i*3.7)),.073+.086*f,fade*outside,trail?.84:.56);
    }
    // Draw two continuous diverging wave fronts along the swept stern path; older sections drift and fade.
    for(let k=0;k<2;k++){
      const sign=k===0?-1:1;
      for(let i=0;i<=48;i++){
        const f=i/48,age=f*2.62,pose=tugAt(t-age),cs=cos(pose.yaw),sn=sin(pose.yaw);
        const spread=sign*(.852+age*.481+.067*sin(period*11+f*17+k*3.1));
        const along=2.268+age*.468, width=.049+.071*f+.027*cos(23*f+period*9);
        for(let e=0;e<2;e++){
          const d=spread+sign*width*(e?1:-1),X=pose.x+along*cs+d*sn+.081*age,Z=pose.z-along*sn+d*cs;
          const index=(k*49+i)*2+e,dx=X-h.x,dz=Z-h.z;
          const coast=smooth((17.41-Z)*3)*smooth((Z-11.05)*4)*smooth((X+9.54)*2)*smooth((10.92-X)*2);
          const mask=smooth((Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-1.69),dx*s+dz*c)-.89)*3.05);
          trailP.setXYZ(index,X,WATER+.017,Z);
          trailC.setXYZW(index,.52,.997,.988,Math.pow(1-f,1.31)*coast*mask*(.47+.23*pose.speed)*(e?.85:.42));
        }
      }
    }
    trailP.needsUpdate=trailC.needsUpdate=true;
    position.needsUpdate=color.needsUpdate=true;
    for(const [i,o] of buoys.entries()){
      const x=i?9.914:-8.794,z=i?12.02:15.88;
      const dist=Math.hypot(h.x-x,h.z-z),swell=Math.exp(-Math.max(0,dist-3.1));
      o.position.set(x,WATER+(.048+.048*swell)*sin(6*period+i*2-dist*.38),z);
      o.rotation.x=.052*cos(5*period+i);o.rotation.z=(.063+.064*swell)*sin(4*period+i*1.9);
    }
  };
}