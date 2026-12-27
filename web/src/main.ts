import './style.css';
import * as THREE from 'three';
import {cityLoader} from './cityLoader';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { animatePort,names,type Meta } from './port';
import {smooth,clamp} from './crowd';
let selectView:(n:number)=>void;
type View={name:string;point:THREE.Vector3;az:number;el:number;scale:number;glyph:string};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const scene=new THREE.Scene();
const camera=new THREE.OrthographicCamera(-30,30,22,-22,.1,180);
const renderer=new THREE.WebGLRenderer({canvas:$<HTMLCanvasElement>('city'),alpha:true,antialias:true,powerPreference:'high-performance',stencil:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0x799ca7,0);
scene.add(new THREE.HemisphereLight(0xc9dcff,0x8793ab,1.22));
const sun=new THREE.DirectionalLight(0xfff1e3,3.57);sun.position.set(-21,37.44,23.076);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-33;sun.shadow.camera.right=33;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;sun.shadow.camera.near=1;sun.shadow.camera.far=95;sun.shadow.bias=-.0003;sun.shadow.normalBias=.03;sun.shadow.radius=3;scene.add(sun,sun.target);
// Reload the atlas after context loss; CPU bitmaps have been released.
renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload());
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.075;orbit.screenSpacePanning=true;orbit.minZoom=.58;orbit.maxZoom=4;orbit.minPolarAngle=.12;orbit.maxPolarAngle=Math.PI*.49;
const V:View[]=[
{name:'City overview',point:new THREE.Vector3(-.161,3.285,.025),az:23,el:36,scale:62.09,glyph:'city'},
{name:'Via Marina',point:new THREE.Vector3(-3.15,1.76,1.3),az:-12,el:28,scale:19.65,glyph:'road'},
{name:'Old town matinee',point:new THREE.Vector3(15.64,3.74,-3.32),az:21,el:21,scale:20.55,glyph:'building'},
{name:'Harbour Line',point:new THREE.Vector3(-6.53,6.43,-14.48),az:13,el:29,scale:24.41,glyph:'rail'},
{name:'Molo 3',point:new THREE.Vector3(15.58,2.12,13.68),az:15,el:31.5,scale:17.55,glyph:'crane'},
{name:'Tug and terrace',point:new THREE.Vector3(-1.88,1.31,10.78),az:30,el:33,scale:20.37,glyph:'water'},
{name:'Air mail',point:new THREE.Vector3(-18.93,1.76,-7.04),az:-21,el:32,scale:14.2,glyph:'plane'},
{name:'Sea wall works',point:new THREE.Vector3(-18.52,1.26,12.44),az:24,el:24,scale:14.1,glyph:'work'},
{name:'Centrale',point:new THREE.Vector3(-.91,4.33,-6.43),az:-24,el:22,scale:20.6,glyph:'station'},
{name:'Harbour plan',point:new THREE.Vector3(0,3.1,0),az:0,el:88.8,scale:53.5,glyph:'plan'},
{name:'Platform 1',point:new THREE.Vector3(-3.022,6.468,-13.815),az:6,el:16.8,scale:12.07,glyph:'rail'},
{name:'Tugboat circuit',point:new THREE.Vector3(.55,.304,13.39),az:8,el:43,scale:21.43,glyph:'water'}];
const glyph:Record<string,string>={settings:'<circle cx="12" cy="12" r="3"/><path d="M20 13a8 8 0 0 0 0-2l2-1-2-4-2 1a8 8 0 0 0-2-1l-.5-2h-5L10 6a8 8 0 0 0-2 1L6 6l-2 4 2 1a8 8 0 0 0 0 2l-2 1 2 4 2-1a8 8 0 0 0 2 1l.5 2h5L16 18a8 8 0 0 0 2-1l2 1 2-4z"/>',screen:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8H5v2m12-2h2v2M5 14v2h2m12-2v2h-2"/>',hide:'<path d="M3 3l18 18m-10-10a2 2 0 0 0 2 2m-3-7a10 10 0 0 1 2-.2c5 0 8.3 4.2 9.2 6.3a2 2 0 0 1 0 1.6 14 14 0 0 1-2.4 3.5M6 6.5a14 14 0 0 0-3.2 4.7 2 2 0 0 0 0 1.6c.9 2.1 4.2 6.3 9.2 6.3a10 10 0 0 0 2.5-.3"/>',eye:'<path d="M3 12s3.2-6.3 9-6.3 9 6.3 9 6.3-3.2 6.3-9 6.3S3 12 3 12z"/><circle cx="12" cy="12" r="2.6"/>',plus:'<path d="M12 5v14m-7-7h14"/>',minus:'<path d="M5 12h14"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',play:'<path d="m8 5 11 7-11 7z" fill="currentColor"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',up:'<path d="m7 14 5-5 5 5"/>',save:'<path d="M12 3v12m-4-4 4 4 4-4M5 17v4h14v-4"/>',view:'<rect x="3" y="4" width="18" height="15" rx="2"/><path d="m6 15 4-4 3 2 2-2 4 4"/>',city:'<path d="M4 20V8h5v12m0-9h5v9m0-13h6v13M7 11v1m0 3v1m5-2v1m4-6v1m3 3v1"/>',road:'<path d="M9 3 6 21m9-18 3 18m-6-14v2m0 4v2m0 4v1"/>',building:'<path d="M4 21V8l8-5 8 5v13M3 21h18M8 10h2m4 0h2m-8 4h2m4 0h2m-5 7v-4h2v4"/>',rail:'<path d="M5 4v12m14-12v12M5 7h14M5 13h14m-9-9-2 12m7-12 2 12M5 18l-2 3m7-3-1 3m6-3 1 3m6-3 2 3"/>',crane:'<path d="M4 21h16M6 19V5h13M8 6l2 3m0 0h6l3-3m-8 3 3-3m5 0v8m-2 3 2 2 2-2"/>',water:'<path d="M2 13a5 5 0 0 0 10 0 5 5 0 1 0 10 0M2 18a5 5 0 0 0 10 0 5 5 0 1 0 10 0"/>',plane:'<path d="m3 13 18-4-18-5v4l12 1-12 1zM7 21l3-7M7 3l3 7"/>',work:'<path d="M4 20h16M5 16h4l-2-3 3-5 2 4 3-6 4 10"/>',station:'<path d="M4 20h16M5 18V8l7-5 7 5v10M8 10h8v5H8zM9 18v-3m6 3v-3"/>'};
function ico(n:string){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyph[n]||glyph.city}</svg>`;}
document.querySelectorAll<HTMLElement>('[data-icon]').forEach(e=>e.innerHTML=ico(e.dataset.icon||'city'));
const views=$('views');V.forEach((v,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',v.name);b.innerHTML=`${ico(v.glyph)}<span>${String(i+1).padStart(2,'0')}</span>${v.name}`;b.onclick=()=>selectView(i);views.append(b);});
orbit.addEventListener('change',()=>{if(camera.zoom>1.48)document.documentElement.classList.add('detail')});
const params=new URLSearchParams(location.search);
const fixedShot=params.has('frame');
let active=0,elapsed=Number(params.get('frame'))||0,paused=fixedShot,speed=1,auto=false,breeze=true,wind=1;
let quality=Number(localStorage.getItem('lume-quality')??(innerWidth<700?'1':'2'));
const clip=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp,rad=Math.PI/180;
const loading=$('loading'), canvas=$<HTMLCanvasElement>('city');
function failed(error:unknown){
  console.error(error);document.documentElement.classList.remove('ready');loading.hidden=false;
  $('progress').textContent='The waterfront could not open. Check WebGL and reload the page.';
  const retry=document.createElement('button');retry.textContent='Reload';retry.onclick=()=>location.reload();loading.append(retry);
}
async function init(){
  const [meta,asset]=await Promise.all([
    fetch('./motion.json').then(r=>{if(!r.ok)throw Error('Missing city data');return r.json() as Promise<Meta>}),
    cityLoader(renderer).loadAsync('./Porto-Lume.glb',e=>{
      const pct=Math.min(94,Math.floor(e.loaded/(e.total||30956696)*94));
      $('progress').textContent=pct<94?`Opening the harbour · ${pct}%`:'Lighting the streets';
      document.querySelector<HTMLElement>('.meter i')!.style.width=`${pct}%`;
    })
  ]);
  const model=asset.scene;scene.add(model);
  const {fleet,copies,update,sourceTris}=animatePort(model,meta,renderer);
  const viewer=renderer.domElement, offset=new THREE.Vector3(),target=new THREE.Vector3();
  const tween={from:new THREE.Vector3(),to:new THREE.Vector3(),a:new THREE.Vector3(),b:new THREE.Vector3(),zoom:1,goal:1,progress:1};
  // Enamel station fascia and balustrade stay visible when the foreground roofs are cut away.
  function platformTrim(){
    const fascia=new THREE.Group();fascia.name='Centrale | waiting platform';
    const strip=(x:number,y:number,z:number,w:number,h:number,d:number,col:number)=>{
      const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col,flatShading:true}));o.position.set(x,y,z);fascia.add(o);
    };
    strip(-3.025,4.773,-10.534,9.19,.808,.131,0x1b5754);
    for(const y of [4.386,5.154])strip(-3.025,y,-10.461,9.242,.062,.055,0xf2c274);
    strip(-3.025,4.769,-10.441,4.297,.651,.067,0x132e41);
    strip(-3.025,4.769,-10.393,4.206,.577,.039,0xffe7a6);
    for(const x of [-7.36,-5.53,-.47,1.289])strip(x,4.781,-10.45,.116,.689,.068,0x30807d);
    const batch:THREE.BufferGeometry[]=[];
    for(const child of fascia.children as THREE.Mesh<THREE.BoxGeometry,THREE.MeshLambertMaterial>[]){
      const geo=child.geometry.toNonIndexed();geo.translate(...child.position.toArray());const values=new Float32Array(geo.getAttribute('position').count*3);
      for(let i=0;i<values.length;i+=3)child.material.color.toArray(values,i);
      geo.setAttribute('color',new THREE.BufferAttribute(values,3));batch.push(geo);child.material.dispose();child.geometry.dispose();
    }
    fascia.clear();fascia.add(new THREE.Mesh(mergeGeometries(batch)!,new THREE.MeshLambertMaterial({flatShading:true,vertexColors:true})));
    if(typeof document!=='undefined'){
      const panel=document.createElement('canvas');panel.width=1024;panel.height=128;
      const ctx=panel.getContext('2d')!;ctx.fillStyle='#14334b';ctx.fillRect(0,0,1024,128);ctx.strokeStyle='#ffcd71';ctx.lineWidth=4;ctx.strokeRect(6,6,1012,116);
      ctx.fillStyle='#fff1cc';ctx.font='bold 78px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('PORTO  LUME    •    1',512,68);
      const tex=new THREE.CanvasTexture(panel);tex.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.117,.513),new THREE.MeshBasicMaterial({map:tex}));sign.position.set(-3.025,4.768,-10.367);fascia.add(sign);
    }
    return fascia;
  }
  const trim=platformTrim();trim.visible=false;model.add(trim);
  const canopy=model.getObjectByName('canopy')!;
  const fronts=model.getObjectByName('fronts')!;
  const cut=[new THREE.Plane(new THREE.Vector3(0,0,-1),-10.325)];
  const pointers:THREE.Object3D[]=[];
  model.traverse(o=>{if(o.name.startsWith('clock'))pointers.push(o)});
  const platform=(on:boolean)=>{
    canopy.visible=fronts.visible=!on;for(const hand of pointers)hand.visible=!on;
    trim.visible=on;renderer.clippingPlanes=on?cut:[];
  };
  let follow=-1;
  let hintTime=0;
  function message(text:string){$('hint').textContent=text;$('hint').classList.add('on');window.clearTimeout(hintTime);hintTime=window.setTimeout(()=>$('hint').classList.remove('on'),2200)}
  function dismiss(){views.hidden=true;$('settings').hidden=true;$('gear').setAttribute('aria-expanded','false');$('camera').setAttribute('aria-expanded','false')}
  function setAuto(on:boolean){auto=on;$('turn').setAttribute('aria-pressed',String(on));orbit.autoRotate=auto&&!paused}
  function closeFollow(){follow=-1;$('place').textContent=V[active].name;}
  function choose(i:number,snap=false){
    active=((i%V.length)+V.length)%V.length;document.documentElement.classList.toggle('detail',active!==0);
    platform(active===10);const v=V[active];setAuto(false);dismiss();closeFollow();
    const a=v.az*rad,e=v.el*rad;
    const width=v.scale;
    const portrait=innerWidth<innerHeight;
    const widthFit=portrait?(active===0?Math.max(30,innerWidth/innerHeight*58):active===9?53.5:active===10?11.31:width*.71):width;
    const heightFit=(active===0?45.65:active===9?39:v.scale*.67)*(fixedShot?1:innerHeight<530?1.155:1.075);
    const fit=portrait?widthFit:Math.max(widthFit,heightFit*innerWidth/innerHeight);
    orbit.minPolarAngle=.013;orbit.maxPolarAngle=Math.PI*.487;
    tween.a.copy(orbit.target);tween.b.copy(v.point);
    tween.from.copy(camera.position);tween.to.set(-Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(74).add(v.point);
    tween.zoom=camera.zoom;tween.goal=(camera.right-camera.left)/fit;tween.progress=snap?1:0;
    if(snap){camera.zoom=tween.goal;camera.position.copy(tween.to);orbit.target.copy(v.point);camera.updateProjectionMatrix();orbit.update()}
    views.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',j===active));
  }
  selectView=choose;
  function resize(){
    const w=innerWidth,h=innerHeight,k=23*w/h;camera.left=-k;camera.right=k;camera.top=23;camera.bottom=-23;
    renderer.setSize(w,h,false);camera.updateProjectionMatrix();
    choose(active,true);
  }
  function detail(n:number){
    quality=n;localStorage.setItem('lume-quality',String(n));
    const size=[1024,1536,2048][n];
    if(sun.shadow.mapSize.x!==size){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size)}
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.needsUpdate=true;
    document.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.quality)===n)));
  }
  function zoom(f:number){tween.progress=1;document.documentElement.classList.add('detail');camera.zoom=clip(camera.zoom*f,orbit.minZoom,orbit.maxZoom);camera.updateProjectionMatrix()}
  orbit.minZoom=.264;orbit.maxZoom=15;orbit.zoomSpeed=1.24;orbit.rotateSpeed=.72;orbit.autoRotateSpeed=.35;
  addEventListener('resize',resize);detail(quality);resize();
  choose(params.get('view')==='station'?10:params.get('view')==='tug'?11:Number(params.get('view'))||0,true);
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  const start=new THREE.Vector2();let moving=false;
  viewer.addEventListener('pointerdown',e=>{dismiss();tween.progress=1;start.set(e.clientX,e.clientY);moving=!e.isPrimary});
  viewer.addEventListener('pointermove',e=>{if(e.buttons&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){moving=true;closeFollow();setAuto(false)}});
  viewer.addEventListener('wheel',()=>{tween.progress=1},{passive:true});
  viewer.addEventListener('pointerup',e=>{
    if(e.button!==0||moving||!e.isPrimary)return;
    ndc.set(e.clientX/innerWidth*2-1,1-2*e.clientY/innerHeight);ray.setFromCamera(ndc,camera);
    const match=ray.intersectObjects([...fleet,...copies.filter(o=>o.visible)],true).find(hit=>Math.abs(hit.point.x)<24&&hit.point.z>=-17.5&&(canopy.visible||hit.point.z< -10.325));
    if(!match){closeFollow();return}
    let obj:THREE.Object3D|null=match.object;
    while(obj&&!/^(fleet|seam)\d+$/.test(obj.name))obj=obj.parent;
    if(!obj)return;
    const ix=Number(obj.name.match(/\d+/)![0]);if(ix===follow){closeFollow();return}
    setAuto(false);follow=ix;document.documentElement.classList.add('detail');$('place').textContent=names[ix];
    platform(false);
    const zoomGoal=(camera.right-camera.left)/(innerWidth<innerHeight?9.55:Math.max(14.4,10.1*innerWidth/innerHeight));
    tween.progress=0;tween.zoom=camera.zoom;tween.goal=zoomGoal;tween.a.copy(orbit.target);tween.from.copy(camera.position);
    message('Following '+names[ix]+' · drag to release');
  });
  function playback(){
    $('play').innerHTML=ico(paused?'play':'pause');$('play').setAttribute('aria-label',paused?'Resume':'Pause');$('play').title=(paused?'Resume':'Pause')+' (Space)';$('status').textContent=paused?'Paused':'Live';document.documentElement.classList.toggle('stopped',paused);
  }
  playback();$('play').onclick=()=>{paused=!paused;playback()};
  $('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=speed===.5?'½×':speed+'×'};
  $('prev').onclick=()=>choose(active-1);$('next').onclick=()=>choose(active+1);$('home').onclick=()=>choose(0);
  $('in').onclick=()=>zoom(1.27);$('out').onclick=()=>zoom(1/1.27);
  $('camera').onclick=()=>{const open=views.hidden;dismiss();views.hidden=!open;$('camera').setAttribute('aria-expanded',String(open))};
  $('gear').onclick=()=>{const open=$('settings').hidden;dismiss();$('settings').hidden=!open;$('gear').setAttribute('aria-expanded',String(open))};
  $('turn').onclick=()=>{closeFollow();setAuto(!auto)};
  $('breeze').onclick=()=>{breeze=!breeze;$('breeze').setAttribute('aria-pressed',String(breeze))};
  $('screen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{message('Full screen unavailable in this browser')}};
  if(!document.fullscreenEnabled)$('screen').hidden=true;
  $('hide').onclick=()=>{dismiss();$('interface').hidden=true;$('show').hidden=false};$('show').onclick=()=>{$('interface').hidden=false;$('show').hidden=true};
  document.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach(b=>b.onclick=()=>detail(+b.dataset.quality!));
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.key.toLowerCase();
    const ids:Record<string,string>={' ':'play',arrowright:'next',arrowleft:'prev',r:'home',f:'screen',h:$('show').hidden?'hide':'show','+':'in','=':'in','-':'out'};
    if(ids[k]){e.preventDefault();$(ids[k]).click()}else if(k==='escape'){closeFollow();dismiss()}
  });
  // Move out to the full block while a followed vehicle crosses a cut edge, then pick it up on the other side.
  let trackingZoom=1,travelWidth=0;
  const cameraControl=(dt:number)=>{
    if(follow>=0){
      const o=fleet[follow];
      const face=Math.abs(o.position.x);
      const wraps=[0,1,2,6,7,8].includes(follow);
      const widening=wraps?smooth((Math.max(face,follow===2?Math.max(0,-o.position.z-2)*1.32:0)-12.5)/10.45):0;
      target.copy(o.position);target.y+=[.86,1.49,1.64,1.35,1.23,1.29,1.62,1.88,.79,1.55,1.15][follow];
      target.lerp(V[0].point,widening);
      if(tween.progress<1){
        trackingZoom=tween.goal;travelWidth=widening;
        tween.b.copy(target);tween.to.copy(target).add(offset.copy(tween.from).sub(tween.a));
      }else{
        offset.copy(target).sub(orbit.target);orbit.target.copy(target);camera.position.add(offset);
        if(travelWidth!==widening){
          travelWidth=widening;camera.zoom=lerp(trackingZoom,Math.min((camera.right-camera.left)/65,.93),widening);camera.updateProjectionMatrix();
        }else if(widening===0)trackingZoom=camera.zoom;
      }
    }
    if(tween.progress<1){
      tween.progress=clamp(tween.progress+dt*1.16);const a=smooth(tween.progress);
      orbit.target.lerpVectors(tween.a,tween.b,a);camera.position.lerpVectors(tween.from,tween.to,a);
      camera.zoom=lerp(tween.zoom,tween.goal,a);camera.updateProjectionMatrix();
    }
    orbit.autoRotate=auto&&!paused;orbit.update(dt);
  };
  let last=0,frameCount=0,clockMinute=-1,accum=0,fps=0;

  function renderFrame(now:number){
    const dt=last?Math.min(.12,(now-last)*.001):0;last=now;
    if(!paused){elapsed+=dt*speed;wind=lerp(wind,breeze?1:0,Math.min(1,dt*4))}
    update(elapsed,wind);cameraControl(dt);
    renderer.render(scene,camera);
    if(clockMinute!==Math.floor(elapsed/3)){
      clockMinute=Math.floor(elapsed/3);const min=clockMinute+610;
      $('time').textContent=`${String(Math.floor(min/60)%24).padStart(2,'0')}:${String(min%60).padStart(2,'0')}`;
    }
    accum+=dt;frameCount++;if(accum>=1){fps=frameCount/accum;accum=0;frameCount=0}
    requestAnimationFrame(renderFrame);
  }
  if(fixedShot)$('interface').hidden=true;
  document.addEventListener('visibilitychange',()=>{last=0});
  Object.assign(window,{__portoDiagnostics:{scene,renderer,camera,fleet,meta,controller:orbit,select:choose,seek:(t:number)=>{elapsed=t;update(t,wind);renderer.render(scene,camera)},state:()=>({active,elapsed,paused,speed,quality,breeze,follow,auto,wind,fps,sourceTris,calls:renderer.info.render.calls,tris:renderer.info.render.triangles})}});
  renderFrame(performance.now());
  document.querySelector<HTMLElement>('.meter i')!.style.width='100%';
  document.documentElement.classList.add('ready');setTimeout(()=>loading.hidden=true,500);
}
init().catch(failed);
