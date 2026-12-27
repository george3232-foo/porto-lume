import * as T from 'three';
import type { Climate } from './skyState';
import type { StreetsWorld } from './spatial';
import type { Spot } from './layout';
import { nightWindows } from './nightWindows';
import { faro, skerry } from './nightIsland';

// A single additive pass for lamp haloes, broken reflections, the sweep of
// the Fresnel lens and the tubes on the platform and cinema. No depth writes.
const vertex = `
 attribute vec3 tint;
 attribute vec4 lamp;
 varying vec3 radiance;
 varying vec2 coord;
 flat varying float kind;
 uniform mat4 launch;
 uniform vec3 source;
 uniform float seconds,density;
 void main(){
   kind=lamp.x;
   coord=uv;
   vec3 centre=position;
   vec2 spin=vec2(cos(.46*seconds),-sin(.46*seconds));
   vec2 bearing=normalize(cameraPosition.xz-source.xz);
   float alignment=pow(max(0.,dot(spin,bearing)),42.);
   float power=1.;
   if(kind==1.){
     // Horizontal glints stay on the sea along each light's sight line.
     vec2 view=cameraPosition.xz-position.xz;
     float d=max(length(view),.01);
     vec2 dir=view/d;
     float phase=lamp.w;
     float reach=lamp.z;
     float drift=.21*sin(1.4*seconds+phase);
     vec2 delta=dir*(reach+uv.y*(.08+lamp.y*.13)+drift)+vec2(-dir.y,dir.x)*lamp.y*(uv.x+.57*cos(phase)+drift);
     centre.xz+=delta;
     power=(.6+.4*sin(1.8*seconds+phase))*smoothstep(17.55,19.,centre.z)*(1.-smoothstep(.78,.98,reach/d));
     if(position.z==source.z) power*=.59+alignment*.41;
   }else if(kind==2.){
     float s=uv.x;
     centre.xz+=spin*(1.4+89.*s);
     centre.y+=uv.y*(.77+s*8.)-s*1.1;
     power=.42+.3*alignment;
   }else if(kind==3.){
     centre.xy+=uv*lamp.yz;
   }else if(kind==4.){
     centre.xz+=uv*lamp.yz;
   }else{
     if(kind==5.)centre=(launch*vec4(centre,1.)).xyz;
     if(kind==6.)power=.8+alignment*.9;
   }
   vec4 eye=viewMatrix*vec4(centre,1.);
   if(kind==0. || kind>=5.){
     eye.xy+=uv*lamp.y;
     eye.z+=lamp.z;
   }
   float haze=length(eye.xyz)*density;
   radiance=tint*power*exp(-.6*haze*haze);
   gl_Position=projectionMatrix*eye;
 }
`;
const fragment = `
 varying vec2 coord;
 varying vec3 radiance;
 flat varying float kind;
 uniform float gain;
 void main(){
   float falloff;
   if(kind==1.){
     falloff=.64*max(0.,1.-abs(coord.x)-abs(coord.y));
   }else if(kind==2.){
     falloff=pow(max(0.,1.-abs(coord.y)),1.45)*pow(max(0.,1.-coord.x),1.55);
   }else if(kind==3. || kind==4.){
     float edge=abs(coord.y);
     falloff=(1.-smoothstep(.86,1.,abs(coord.x)))*(.86*(1.-smoothstep(.09,.17,edge))+.39*exp(-4.5*edge));
   }else{
     float r=length(coord);
     falloff=1.3*(1.-smoothstep(.09,.16,r))+.48*exp(-4.*r)*(1.-smoothstep(.7,1.,r));
   }
   gl_FragColor=vec4(radiance,gain*falloff);
   #include <colorspace_fragment>
 }
`;

export function nightLights(w: StreetsWorld, fleet: T.Group[]) {
  const windows = nightWindows(w.scene);
  skerry(w.scene);
  const positions: number[] = [],
    uv: number[] = [],
    tint: number[] = [],
    lamp: number[] = [],
    indices: number[] = [];
  const ink = new T.Color();
  function panel(
    x: number,
    y: number,
    z: number,
    paint: number,
    kind: number,
    width: number,
    h: number,
    phase = 0,
    left = -1,
    right = 1,
  ) {
    const base = positions.length / 3;
    ink.setHex(paint);
    for (let i = 0; i < 4; i++) {
      positions.push(x, y, z);
      tint.push(ink.r, ink.g, ink.b);
      lamp.push(kind, width, h, phase);
      uv.push(i === 0 || i === 3 ? left : right, i < 2 ? -1 : 1);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const amber = 0xffc369,
    ice = 0x89faff,
    rose = 0xff335a,
    mint = 0x26ff98;
  function streak(x: number, z: number, color: number, length: number, n: number) {
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n,
        phase = i * 2.39996 + x;
      panel(x, -0.788, z, color, 1, (0.59 + 0.43 * Math.cos(phase * 4)) * (0.72 + 1.56 * f), length * f, phase);
    }
  }
  // Locate all eleven masts on the actual offshore instance batch.
  const matrix = new T.Matrix4();
  const streetlights = w.scene.getObjectByName('Streetlight lenses');
  if (streetlights instanceof T.InstancedMesh) {
    for (let i = 0; i < streetlights.count; i++) {
      streetlights.getMatrixAt(i, matrix);
      panel(matrix.elements[12], 4.31, matrix.elements[14], amber, 0, 1.05, 0.085);
    }
  }
  const streets = w.scene.getObjectByName('Via Marina • Passeggiata e ferrovia');
  for (const o of streets?.children ?? []) {
    if (!(o instanceof T.InstancedMesh)) continue;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matrix);
      const e = matrix.elements;
      if (
        e[14] < 48 ||
        e[14] > 136 ||
        Math.abs(e[0] - 0.1) > 0.001 ||
        Math.abs(e[10] - 0.1) > 0.001 ||
        e[5] < 5
      )
        continue;
      const color = i % 3 === 0 ? mint : i % 3 === 1 ? rose : amber;
      panel(e[12], e[13] + e[5] * 0.5, e[14], color, 0, 1.65, 0.08);
      streak(e[12], e[14], color, Math.min(51, e[14] - 18), 43);
    }
  }
  // The original breakwater marker sits beside the entrance to the basin.
  panel(-10.54, 2.701, 16.779, amber, 0, 1.18, 0.29);
  panel(faro.x, faro.y, faro.z, 0xffedb1, 6, 11, 1.65);
  for (let j = 0; j < 16; j++) panel(faro.x, faro.y, faro.z, 0xffedb1, 2, 0, 0, 0, j / 16, (j + 1) / 16);
  streak(faro.x, faro.z, amber, 96, 109);
  // The NX-41 is parked at a 32° heading. Convert the actual lamp sockets
  // from Blender's Z-up frame once; the tug instead follows its live matrix.
  const plane = fleet[10];
  plane.updateWorldMatrix(true, false);
  for (const s of [-1, 1]) {
    const v = new T.Vector3(-0.561, 2.166, s * 3.383).applyMatrix4(plane.matrixWorld);
    panel(v.x, v.y, v.z, s > 0 ? rose : mint, 0, 0.58, 0.05);
    panel(-0.98, 2.79, s * 0.694, s > 0 ? rose : mint, 5, 0.64, 0.09);
  }
  const tail = new T.Vector3(2.635, 1.606, 0).applyMatrix4(plane.matrixWorld);
  panel(tail.x, tail.y, tail.z, 0xfff4e0, 0, 0.47, 0.05);
  panel(-0.46, 3.57, 0, amber, 5, 0.79, 0.08);
  // The tubes sit under the three canopy beams, between the diagonal braces.
  for (const x of [-5.855, -3.13, -0.305])
    for (const z of [-11.23, -12.306, -13.382]) {
      panel(x, 7.592, z, 0xffe6a0, 4, 1, 0.19);
      panel(x, 7.621, z + 0.072, amber, 3, 1, 0.115);
      panel(x, 7.621, z - 0.072, amber, 3, 1, 0.115);
    }
  // Amber arch lights, a lit tactile stripe and the way down to Via Marina.
  for (const x of [-4.46, -2.28, -0.1]) panel(x, 3.783, -6.35, amber, 4, 0.91, 0.16);
  panel(-3.03, 5.24, -13.58, amber, 4, 4.53, 0.097);
  for (let k = 0; k < 26; k++) {
    const y = (5.218 * (25.5 - k)) / 26 - 0.026,
      z = -10.552 + ((k + 1) * 7.232) / 26 + 0.006;
    for (const side of [-1, 1]) panel(2.48 + side * 0.66, y, z, k % 5 ? amber : ice, 3, 0.094, 0.061);
  }
  // The Rex's champagne marquee and stepped Art Deco crown. Each stroke
  // sits on the existing painted sign or the front of its gilded ledge.
  for (const y of [2.343, 3.279]) panel(18.241, y + 0.15, -3.694, rose, 3, 2.05, 0.126);
  for (const side of [-1, 1]) {
    panel(18.241, 7.209 + side * 0.49, -5.156, ice, 3, 1.55, 0.098);
    panel(18.241, 5.804 + side * 0.206, -4.953, rose, 3, 1.31, 0.08);
    for (let i = 0; i < 3; i++)
      panel(18.241 + side * (1.426 + 0.198 * i), 6.705 + 0.431 * i, -5.2, ice, 0, 0.23, 0.015);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('lamp', new T.Float32BufferAttribute(lamp, 4));
  g.setAttribute('tint', new T.Float32BufferAttribute(tint, 3));
  g.setIndex(indices);
  const uniforms = {
    launch: { value: fleet[9].matrixWorld },
    gain: { value: 0 },
    seconds: { value: 0 },
    density: { value: 0 },
    source: { value: faro },
  };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
    }),
  );
  mesh.name = 'Via Marina • Notturno';
  // Include the whole sweep, even when the lighthouse is just offscreen.
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 12, 90), 226);
  w.scene.add(mesh);
  return (c: Climate, eye: Spot, t: number, reduced: boolean) => {
    const gain = T.MathUtils.smoothstep(c.night, 0.025, 0.72);
    windows(gain, c.hour);
    mesh.visible = gain > 0.001 && eye.z > -300;
    uniforms.gain.value = gain;
    uniforms.seconds.value = reduced ? 0 : t;
    uniforms.density.value = w.scene.fog instanceof T.FogExp2 ? w.scene.fog.density : 0.0084;
  };
}
