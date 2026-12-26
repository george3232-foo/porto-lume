// All through services run in the same direction across the cut faces. Units: seconds and metres.
export const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function smooth(x:number){x=clamp(x);return x*x*(3-2*x)}
export const mod=(x:number,n:number)=>((x%n)+n)%n;
export const wrap=(x:number)=>mod(x+24,48)-24;
const pi=Math.PI;
// Cosine acceleration, cruise, coast into a stop. Derivative is continuous at all four boundaries.
function run(u:number,duration:number,ramp:number){
  const dist=duration-ramp,side=(t:number)=>(t-ramp*Math.sin(pi*t/ramp)/pi)/2;
  if(u<=0)return 0;if(u>=duration)return 1;
  if(u<ramp)return side(u)/dist;
  if(u>duration-ramp)return 1-side(duration-u)/dist;
  return (u-ramp/2)/dist;
}
export const STOP=-11.48,coaches=[5.81,11.22];
export function service(t:number){
  const u=mod(t,24),lap=Math.floor(t/24);
  const distance=48*(lap+run(u-9.15,14.85,3.22));
  const doors=smooth((u-.33)/.92)-smooth((u-7.82)/.97);
  return {u,lap,doors,distance,x:wrap(STOP-distance)};
}
// In each coach one traveller gets off and the other gets on. At the following stop roles exchange.
export function traveller(i:number,t:number){
  const {u,lap,x:train}=service(t),coach=+(i>=9),odd=i===6||i===10;
  const leaving=odd===!!(lap%2),d=coaches[coach],dir=odd?1:-1;
  const delay=coach*.217;
  const age=leaving?u-1.32-delay:7.55+delay-u;
  const through=run(age,1.748,.335),walk=run(age-1.611,1.171,.327);
  // A recessed threshold and two lower treads link the car floor to the platform edge.
  const off=through*1.918,side=dir*.918*walk;
  const x=leaving&&u>=4.45?STOP+d+side:wrap(train+d)+side;
  const z=-14.921+off+walk*.194;
  const height=5.596-.128*smooth((off-.763)/.19)-.125*smooth((off-.977)/.19)-.125*smooth((off-1.139)/.249);
  const g=clamp(age*4)*clamp((2.786-age)*4);
  const heading=dir*(1.393*smooth((age-1.301)/.651)+1.73*smooth((age-2.641)/.794));
  const yaw=leaving?heading:dir*(pi+1.393*smooth((age-1.301)/.651)-1.393*smooth((age-2.641)/.794));
  return {x,z,height,yaw,g,travel:leaving?off+Math.abs(side):2.836-off-Math.abs(side),leaving,coach};
}
// The parcel van drives out of the rail underpass and makes a single continuous leftward arc onto Via Marina.
export function delivery(t:number){
  const u=mod(t,24),r=4.24,cx=6.129-r,cz=1.78-r,first=7.468+cz,arc=r*pi/2,last=cx+27.65;
  const path=first+arc+last,returnLeg=21.051-7.468;
  const start=4.19,duration=13.84,edge=start+duration;
  // Match the velocities at the portal to avoid a false halt just off the diorama.
  const speed=path/(duration-1.125),out=u-start,turn=2.25;
  const ramp=(q:number,h:number)=>(q-h*Math.sin(q*pi/h)/pi)*.5;
  const s=out<0?0:speed*(out<turn?ramp(out,turn):out-turn/2);
  if(u<edge){
    if(s<first)return {x:6.129,z:-7.468+s,yaw:pi/2,distance:s};
    if(s<first+arc){const a=(s-first)/r;return {x:cx+r*Math.cos(a),z:cz+r*Math.sin(a),yaw:pi/2-a,distance:s}}
    return {x:cx-(s-first-arc),z:1.78,yaw:0,distance:s};
  }
  const h=24-edge,coast=2*(h-returnLeg/speed),k=24-u;
  const remaining=(k<coast?ramp(k,coast):k-coast*.5)*speed;
  return {x:6.129,z:-7.468-remaining,yaw:pi/2,distance:path+returnLeg-remaining};
}
export function routes(t:number){
  const u=mod(t,24),rail=service(t);
  const hatch=-6.24-48*run(u-1.1,17.43,3.3),bus=4.32-48*run(u-4.65,13.95,2.5);
  const tram=14.23-48*run(u-8.23,10.53,2.12);
  return {u,hatch,bus,tram,train:rail.x,rail,scooter:bus-6.8};
}