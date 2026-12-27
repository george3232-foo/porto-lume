import * as T from 'three';

// Masonry emits independent faces, in BL, BR, TR, TL order. Tag the actual
// shell quads, never the joinery LOD. A shutter uses the other half of row 0.
function tagBays(g: T.BufferGeometry, office: boolean, salt: number) {
  const uv = g.getAttribute('uv'),
    p = g.getAttribute('position'),
    idx = g.index!;
  const data = new Uint8Array(p.count * 4);
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    if (i + 5 >= idx.count || idx.getX(i + 3) !== a) continue;
    i += 3;
    const x = Math.round(uv.getX(a) * 1024),
      y = Math.round((1 - uv.getY(a)) * 1024);
    let kind = 0;
    if (y === 189 && x < 512) kind = 1;
    else if (y === 389 || y === 294 || y === 390) kind = 2;
    else if (y >= 707 && (y - 707) % 45 === 0) kind = 3;
    else if (y === 520 && x === 774) kind = 4;
    else if (
      office &&
      Math.abs(p.getY(a + 2) - p.getY(a) - 2.77) < 0.001 &&
      p.getY(a) > 6 &&
      Math.abs((p.getY(a) - 6.49) / 3.58 - Math.round((p.getY(a) - 6.49) / 3.58)) < 0.001
    )
      kind = 5;
    if (!kind) continue;
    const key = Math.imul(a + 37 + salt, 2654435761) >>> 24;
    for (let k = 0; k < 4; k++) data.set([kind, key, +(k === 1 || k === 2), +(k >= 2)], (a + k) * 4);
  }
  g.setAttribute('bay', new T.BufferAttribute(data, 4));
}

// Occupancy uses local time on a circle so midnight never reshuffles a block.
// Each home has its own bedtime, morning start and colour temperature.
const bayVertex = `
 varying vec4 vBay;
 attribute vec4 bay;
 uniform float localHour;
 uniform float lamps;
`;
const occupancy = `
 float strength=lamps;
 if(bay.x==1. || bay.x==5.){
  float seed=bay.y/256.;
  float bedtime=21.+5.5*fract(seed*37.);
  float rise=29.+2.75*fract(seed*13.);
  float hour=localHour<12.?localHour+24.:localHour;
  float asleep=smoothstep(bedtime,bedtime+0.07,hour)*(1.-smoothstep(rise,rise+0.09,hour));
  float occupied=bay.x==5.?0.39:0.74;
  if(seed>occupied) strength=0.;
  else if(fract(seed*71.)>0.23) strength*=1.-asleep;
  strength*=.51+.49*fract(seed*91.);
 }
 vBay=vec4(bay.zw,bay.x,strength);
`;
const bayLight = `
 if(vBay.w>0. && vBay.z>0.){
  vec2 q=vBay.xy;
  vec3 light=vec3(0.);
  if(vBay.z<1.5){
   // Bounds, mullion and transom from cityPaint's 128 x 192 window tile.
   vec2 px=q*vec2(122.,186.)+vec2(3.,3.);
   float d=min(min(px.x-14.,114.-px.x),min(px.y-18.,173.-px.y));
   d=min(d,min(abs(px.x-64.)-3.,abs(px.y-137.5)-2.5));
   float aa=clamp(fwidth(px.x)+fwidth(px.y),1.,12.);
   float fabric=step(.48,diffuseColor.r);
   vec3 tint=mix(vec3(1.,.47,.13),vec3(.55,.78,1.),step(.84,vBay.w/lamps));
   light=tint*(.51+.43*q.y-.26*fabric)*smoothstep(-aa,aa,d);
  }else if(vBay.z>4.5){
   vec3 tint=mix(vec3(.34,.73,.91),vec3(1.,.62,.28),step(.76,vBay.w/lamps));
   float desk=(1.-smoothstep(.18,.2,q.y))*(1.-smoothstep(.21,.23,abs(q.x-.5)));
   light=tint*(.16+.46*q.y-.12*desk+.22*step(.74,q.y));
  }else if(abs(vBay.z-3.)<.5){
   // Twin neon strokes follow the enamel border; retain the painted lettering.
   float line=abs(abs(q.y-.5)-.412);
   vec3 neon=mix(vec3(.07,.92,.81),vec3(1.,.09,.25),step(.17,diffuseColor.r+diffuseColor.g*.25));
   light=diffuseColor.rgb*.66+neon*(.54*exp(-line*57.)+.09*exp(-line*8.));
  }else light=diffuseColor.rgb*(vBay.z>3.5?vec3(.84,.69,.45):vec3(.87,.71,.54));
  outgoingLight+=light*vBay.w;
 }
`;

// The waterfront has its own 2048² layout (source/citykit.py). Three graded
// swatches per paint; all glass uses grade zero. GLTFLoader keeps +V down.
const harborLight = `
 if(lamps>0.){
  vec2 pixel=vMapUv*2048.;
  float tile=floor(pixel.x/64.)+32.*floor(pixel.y/64.);
  vec3 light=vec3(0.);
  if(tile==270. || tile==273. || tile==276.){
   float strength=tile==270.?.46:tile==273.?.62:.86;
   light=vec3(1.,.53,.17)*strength*(.41+fract(pixel.y/64.)*.63);
  }else if(pixel.y>646. && pixel.y<1846.){
   float signId=floor(pixel.x/512.)+4.*floor((pixel.y-646.)/100.);
   if(signId<20. || signId==34. || signId>=40.) light=diffuseColor.rgb*vec3(1.08,.92,.78);
  }else if(tile>=24. && tile<27. && abs(vPort.y-8.78)<.9 && max(abs(vPort.x+1.18),abs(vPort.z+8.918))<1.54){
   light=vec3(.87,.57,.21);
  }
  // Three banks of strip lights cast a soft wash onto the platform and roof.
  if(vPort.x>-7.64 && vPort.x<1.58 && vPort.z< -10.54 && vPort.z> -13.76 && vPort.y>=5.19 && vPort.y<7.76){
   vec2 delta=vec2(abs(fract((vPort.x+7.22)/2.79)-.5)*2.79,vPort.z+12.05);
   light+=vec3(.44,.31,.14)*exp(-dot(delta,delta)*.64)*diffuseColor.rgb;
  }
  outgoingLight+=lamps*light;
 }
`;

export function nightWindows(scene: T.Scene) {
  const lamps = { value: 0 },
    localHour = { value: 12 };
  function patch(material: T.MeshLambertMaterial, port: boolean) {
    material.customProgramCacheKey = () => (port ? 'lume-waterfront' : 'lume-bays');
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { lamps, localHour });
      s.vertexShader =
        (port ? 'varying vec3 vPort;\n' : bayVertex) +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n${port ? 'vPort=position;' : occupancy}`,
        );
      s.fragmentShader =
        'uniform float lamps;\n' +
        (port ? 'varying vec3 vPort;\n' : 'varying vec4 vBay;\n') +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          (port ? harborLight : bayLight) + '\n#include <opaque_fragment>',
        );
    };
    material.needsUpdate = true;
  }
  const paint = new Map<T.Material, T.MeshLambertMaterial>();
  for (const block of scene.children) {
    if (!/^(Porto Lume|Centro Storico|Distretto Finanziario|San Marco) · \d+,\d+$/.test(block.name)) continue;
    const shell = block.children[0] as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
    tagBays(
      shell.geometry,
      block.name.startsWith('Distretto'),
      Math.round(block.position.x * 157 + block.position.z * 13),
    );
    let mat = paint.get(shell.material);
    if (!mat) {
      mat = shell.material.clone();
      paint.set(shell.material, mat);
      patch(mat, false);
    }
    shell.material = mat;
  }
  const town = scene.getObjectByName('town');
  if (town instanceof T.Mesh && town.material instanceof T.MeshLambertMaterial) patch(town.material, true);
  return (gain: number, hour: number) => {
    lamps.value = gain;
    localHour.value = hour;
  };
}
