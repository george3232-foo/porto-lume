import * as T from 'three';
import { countryPaving, countryY, gates } from './country';
import { HALF as h, X, Z } from './layout';
import { NX, NZ, a1, A1_LENGTH, deckHalf, flare } from './region';
import type { Climate } from './skyState';
import type { StreetsWorld } from './spatial';

// Lay one continuous film below the lane decals, with no doubled alpha at junctions.
function asphalt() {
  const vertices: number[] = [];
  function slab(x: number, u: number, z: number, v: number) {
    const y = 0.0025;
    vertices.push(x, y, z, x, y, v, u, y, v, x, y, z, u, y, v, u, y, z);
  }
  function network(xs: number[], zs: number[], left: number, right: number) {
    for (let i = 1; i < zs.length; i++) {
      slab(left, right, zs[i] - h, zs[i] + h);
      for (const x of xs) {
        if (zs[i - 1] === Z[0]) {
          // Rain shadow of the elevated railway, across all waterfront avenues.
          slab(x - h, x + h, zs[i] + h, -17.395);
          slab(x - h, x + h, -12.565, zs[i - 1] - h);
        } else slab(x - h, x + h, zs[i] + h, zs[i - 1] - h);
      }
    }
  }
  network(X, Z.slice(0, -1), -150, 150);
  for (const x of X) slab(x - h, x + h, Z[4] + h, Z[3] - h);
  network(NX, NZ, -318 - h, 318 + h);
  for (const z of gates) {
    slab(-336, -318 - h, z - h, z + h);
    slab(318 + h, 336, z - h, z + h);
  }
  slab(-336, 336, -196 - h, -196 + h);
  slab(-150, -24, 1.7 - h, 1.7 + h);
  slab(24, 150, 1.7 - h, 1.7 + h);
  slab(-24, 24, -2.6, 6);
  // Freight opening under the railway stays dry.
  slab(1.72, 8.13, -46 + h, -17.55);
  slab(1.72, 8.13, -12.61, -2.6);
  // Match highway.ts chord endpoints (including its flared junctions and crossfall-free ramps).
  const n = Math.ceil((A1_LENGTH - 2 * h) / 1.5);
  function edge(i: number, side: number) {
    const s = h + (i * (A1_LENGTH - 2 * h)) / n;
    const p = a1(s, (side * (deckHalf(s) - 0.39) * 2) / (1 + flare(s)));
    return [p.x, p.y + 0.003, p.z];
  }
  for (let i = 0; i < n; i++) {
    const a = edge(i, -1),
      b = edge(i, 1),
      c = edge(i + 1, 1),
      d = edge(i + 1, -1);
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  // Use the paving tessellation verbatim. Earth absorbs more of the rain.
  const absorb = new Array<number>(vertices.length / 3).fill(0);
  countryPaving((a, b, c, d, dirt) => {
    for (const p of [a, b, c, a, c, d]) {
      vertices.push(p.x, countryY(p.x, p.z) + 0.004, p.z);
      absorb.push(dirt ? 0.42 : 0);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('absorb', new T.Float32BufferAttribute(absorb, 1));
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  return geo;
}

// Smooth random fields from one small, looping tile. The same long wavelengths
// drive puddle boundaries as they recede; only the surface chop moves.
function grain() {
  let s = 381;
  const data = new Uint8Array(128 * 128);
  for (let i = 0; i < data.length; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    data[i] = s >>> 24;
  }
  const tile = new T.DataTexture(data, 128, 128, T.RedFormat);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}
const vertexShader = `
attribute float absorb; varying float soak;
varying vec3 pointW;
void main(){soak=absorb;pointW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);}`;
const shared = `
varying vec3 pointW;
uniform sampler2D grain;
uniform vec2 gust;
uniform float wet,rain,dark,dusk,flash,wind;
float field(vec2 p){return texture2D(grain,p/128.).r;}`;
const roadShader =
  shared +
  `
uniform vec4 lamps[6]; varying float soak;
void main(){
 vec2 p=pointW.xz, viewRay=p-cameraPosition.xz;
 float d=max(length(viewRay),.001);
 vec3 normal=normalize(cross(dFdx(pointW),dFdy(pointW)));
 if(d>63.)discard;
 vec2 along=viewRay/d,across=vec2(-along.y,along.x);
 float eye=max(abs(dot(cameraPosition-pointW,normal)),.15);
 float glancing=d/(d+eye*2.3);
 float grit=field(p*15.3);
 float depth=.62*field(p*.83)+.23*field(p*2.72)+.11*field(p*6.8)+.04*grit;
 float margin=depth-.86+.265*wet;
 float pool=smoothstep(-.017,.018,margin);
 float ripples=field((p-gust*.36)*vec2(6.,14.));
 float rough=grit-.5+rain*(ripples-.5);
 float shine=glancing*glancing*(.48+.52*pool);
 vec3 sky=mix(vec3(.33,.48,.63),vec3(.72,.33,.19),dusk);
 sky=mix(sky,vec3(.036,.085,.17),dark)+vec3(.34,.4,.47)*flash;
 vec3 color=mix(vec3(.018,.034,.052)*(1.-.78*dark),sky,.06+.44*shine+.24*pool+.09*rough);
 color+=sky*.24*(1.-smoothstep(.0,.012,abs(margin)));
 // Stretch the virtual image of each light along the sightline. Broken
 // transverse edges follow fine aggregate on the road and moving ripples.
 for(int i=0;i<6;i++){
 vec4 lamp=lamps[i];
 vec2 delta=lamp.xy-cameraPosition.xz;
 float forward=dot(delta,along);
 float offset=dot(delta,across);
 float focus=forward*eye/(eye+lamp.z);
 float x=(offset+.42*rough)/(.42+.017*d);
 float y=(d-focus)/(.9+.16*max(0.,forward)+.11*d);
 float intensity=1./(1.+x*x+y*y);
 vec3 tint=i<4?vec3(1.,.49,.115):mix(vec3(.95,.047,.012),vec3(1.,.86,.61),step(0.,lamp.w));
 color+=tint*abs(lamp.w)*step(.0,forward)*intensity*intensity*(1.1+.72*rough+.48*pool);
 }
 gl_FragColor=vec4(color,(1.-soak)*wet*(.41+.28*pool+.13*shine)*(1.-smoothstep(31.,63.,d)));
 #include <colorspace_fragment>
}`;
const seaShader =
  shared +
  `
void main(){
 vec2 p=pointW.xz;
 float d=distance(p,cameraPosition.xz);
 vec2 q=p-gust;
 float chop=field(q*vec2(.95,4.7))*.66+field((p-.52*gust)*vec2(2.,8.))*.34;
 float foam=smoothstep(.64,.88,chop);
 vec3 c=mix(vec3(.007,.085,.163),vec3(.65,.93,.96),foam);
 c*=1.-.81*dark; c+=flash*.28;
 gl_FragColor=vec4(c,(.39+.44*foam)*max(wind,rain)*(1.-smoothstep(55.,158.,d)));
 #include <colorspace_fragment>
}`;

export function wetSurfaces(w: StreetsWorld) {
  const lamps = Array.from({ length: 6 }, () => new T.Vector4());
  const uniforms = {
    grain: { value: grain() },
    lamps: { value: lamps },
    gust: { value: new T.Vector2() },
    wet: { value: 0 },
    rain: { value: 0 },
    dark: { value: 0 },
    dusk: { value: 0 },
    flash: { value: 0 },
    wind: { value: 0 },
  };
  function layer(name: string, geometry: T.BufferGeometry, fragmentShader: string) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
    );
    mesh.name = name;
    mesh.renderOrder = -2;
    mesh.visible = false;
    w.scene.add(mesh);
    return mesh;
  }
  const road = layer('Via Marina • rain film', asphalt(), roadShader);
  const sea = layer(
    'Golfo • whitecaps',
    new T.PlaneGeometry(1150, 230).rotateX(-Math.PI / 2).translate(0, -0.802, 132.5),
    seaShader,
  );
  // Read the actual bulb coordinates once, even when the lamp pool is off.
  const bulbs: T.Vector3[] = [];
  w.scene.traverse((o) => {
    if (!(o instanceof T.InstancedMesh) || o.name !== 'Streetlight lenses') return;
    const m = new T.Matrix4();
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      bulbs.push(new T.Vector3().setFromMatrixPosition(m));
    }
  });
  const distances = new Float32Array(6);
  return (c: Climate, eye: T.Vector3, dx: number, dz: number, reduced: boolean) => {
    road.visible = c.wet > 0.003;
    sea.visible = eye.z > -142 && Math.max(c.wind, c.rain) > 0.06;
    if (!road.visible && !sea.visible) return;
    uniforms.gust.value.set(dx, dz);
    uniforms.wet.value = c.wet;
    uniforms.dark.value = c.night;
    uniforms.dusk.value = c.sunset;
    uniforms.flash.value = reduced ? 0 : c.flash;
    uniforms.wind.value = c.wind;
    uniforms.rain.value = c.rain;
    if (!road.visible) return;
    distances.fill(48 * 48);
    for (const l of lamps) l.set(eye.x, eye.z, 1, 0);
    function offer(start: number, end: number, x: number, z: number, y: number, power: number) {
      const d = (x - eye.x) ** 2 + (z - eye.z) ** 2;
      let k = end - 1;
      if (d >= distances[k]) return;
      while (k > start && d < distances[k - 1]) {
        distances[k] = distances[k - 1];
        lamps[k].copy(lamps[k - 1]);
        k--;
      }
      distances[k] = d;
      lamps[k].set(x, z, y, power * (1 - d / (48 * 48)));
    }
    if (c.night > 0.01) for (const b of bulbs) offer(0, 4, b.x, b.z, b.y, c.night);
    for (const fleet of [w.parked, w.traffic, w.responders])
      for (const v of fleet) {
        if (Math.abs(v.x - eye.x) > 48 || Math.abs(v.z - eye.z) > 48) continue;
        const power = 'lights' in v ? (v.lights ? 1 : 0) : c.night;
        if (!power) continue;
        const sx = Math.sin(v.yaw),
          sz = -Math.cos(v.yaw),
          front = (eye.x - v.x) * sx + (eye.z - v.z) * sz > 0 ? 1 : -1;
        offer(
          4,
          6,
          v.x + sx * v.length * 0.48 * front,
          v.z + sz * v.length * 0.48 * front,
          0.67,
          power * front,
        );
      }
  };
}
