import * as T from 'three';
import { countryRoad, countryY, inCountry, dirtTrack } from './country';
import type { Car, Target, Traffic } from './layout';
import type { Climate } from './skyState';
import { clamp, road, type StreetsWorld } from './spatial';
import { wetSurfaces } from './weatherSurfaces';
import { inRegion } from './region';

// Conservative local roof raster. Refill static heights only after crossing a
// tile boundary, then lay moving, oriented vehicle footprints over that copy.
function exposure(w: StreetsWorld) {
  const n = 128,
    step = 0.375;
  const fixed = new Float32Array(n * n),
    live = new Float32Array(n * n);
  let left = Infinity,
    near = Infinity;
  function rect(a: number, b: number, c: number, d: number, top: number) {
    if (a >= left + 48 || b <= left || c >= near + 48 || d <= near) return;
    const i0 = Math.max(0, Math.floor((a - left) / step)),
      i1 = Math.min(n, Math.ceil((b - left) / step)),
      j0 = Math.max(0, Math.floor((c - near) / step)),
      j1 = Math.min(n, Math.ceil((d - near) / step));
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) fixed[j * n + i] = Math.max(fixed[j * n + i], top);
  }
  function vehicle(v: Car | Traffic) {
    if ('id' in v && v.id === 8) return;
    const radius = (v.length + v.width) * 0.5 + 0.35;
    const front = Math.sin(v.yaw),
      side = Math.cos(v.yaw),
      roof = v.y + (v.length > 6 || ('id' in v && v.id === 2) ? 3.36 : 2);
    for (let j = Math.max(0, Math.floor((v.z - radius - near) / step)); j < n; j++) {
      const dz = near + (j + 0.5) * step - v.z;
      if (dz > radius) break;
      for (let i = Math.max(0, Math.floor((v.x - radius - left) / step)); i < n; i++) {
        const dx = left + (i + 0.5) * step - v.x;
        if (dx > radius) break;
        if (
          Math.abs(dx * side + dz * front) < v.width * 0.5 + 0.32 &&
          Math.abs(dx * front - dz * side) < v.length * 0.5 + 0.32
        )
          live[j * n + i] = Math.max(live[j * n + i], roof);
      }
    }
  }
  function refresh(eye: T.Vector3, p: Target) {
    if (Math.abs(eye.x - left - 24) > 4 || Math.abs(eye.z - near - 24) > 4) {
      left = 6 * Math.round(eye.x / 6) - 24;
      near = 6 * Math.round(eye.z / 6) - 24;
      fixed.fill(-2);
      for (const b of w.solids) if (!b.vehiclesOnly) rect(b.left, b.right, b.near, b.far, b.hi);
      // Coach envelopes above the viaduct and the uncollidable Centrale canopy.
      rect(-190, 190, -16.36, -13.64, 8.1);
      rect(-7.7, 1.72, -13.8, -10.47, 8.1);
      rect(-269, -237, -188.25, -180.55, 3.9);
    }
    live.set(fixed);
    for (const fleet of [w.parked, w.traffic, w.responders])
      for (const v of fleet) if (Math.abs(v.x - eye.x) < 28 && Math.abs(v.z - eye.z) < 28) vehicle(v);
    if (p.car) vehicle(p.car);
    vehicle(w.tram);
  }
  function height(x: number, z: number) {
    const i = Math.floor((x - left) / step),
      j = Math.floor((z - near) / step);
    return i < 0 || i >= n || j < 0 || j >= n ? Infinity : live[j * n + i];
  }
  return { refresh, height };
}

// Each instance carries a centre and shape kind, then radius, age, opacity
// and a random phase. The rain ribbon follows the projected fall direction
// even when the camera rolls, pitches or looks directly into the wind.
const vertexShader = `
attribute vec4 origin,style;
uniform vec2 drift;
varying vec4 info;
varying vec2 coord;
void main(){
 coord=position.xy*2.;info=vec4(origin.w,style.yzw);
 vec4 v=viewMatrix*vec4(origin.xyz,1.);
 if(origin.w<.5){
 vec3 velocity=mat3(viewMatrix)*vec3(drift.x,-1.,drift.y);
 vec2 axis=velocity.xy-v.xy*(velocity.z/min(-.01,v.z));
 vec2 normal=vec2(-axis.y,axis.x)/max(.001,length(axis));
 v.xyz+=velocity*position.y*style.x;
 v.xy+=normal*position.x*(.013+.0029*abs(v.z));
 }else if(origin.w<1.5){
 v.xyz+=mat3(viewMatrix)*vec3(coord.x,0.,coord.y)*style.x;
 }else if(origin.w<2.5){
 v.xy+=coord*style.x*vec2(1.,.77);
 }else if(origin.w<3.5){
 float a=style.y;vec2 q=coord*style.x*vec2(1.,.21+.29*abs(cos(1.7*a)));
 v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
 }else{v.xy+=coord*vec2(.76,1.)*style.x;}
 gl_Position=projectionMatrix*v;
}`;
const fragmentShader = `
varying vec4 info;
varying vec2 coord;
uniform float lightFactor;
void main(){
 vec2 q=coord;float a=info.z;
 vec3 tint=vec3(.64,.83,1.);
 if(info.x<.5){
 a*=(1.-abs(q.x))*(1.-q.y*q.y)*(.8+.55*q.y);
 }else if(info.x<1.5){
 float r=length(q);a*=1.-smoothstep(.025,.19,abs(r-.76));
 }else if(info.x<2.5){
 a*=pow(max(0.,1.-dot(q,q)),2.);
 }else if(info.x<3.5){
 float spine=q.y+.22*(1.-q.x*q.x);
 if(abs(spine)>.70*(1.-abs(q.x)))discard;
 tint=mix(vec3(.29,.41,.065),vec3(.91,.39,.047),info.w)*(spine>0.?1.:.52);
 }else{
 // Three beads thrown up around each expanding ring.
 q.x=abs(q.x);float r=length(vec2(q.x-.63,q.y-.31));
 r=min(r,length(vec2(q.x,q.y+.16)));
 a*=1.-smoothstep(.10,.28,r);
 }
 gl_FragColor=vec4(tint*lightFactor,a);
 #include <colorspace_fragment>
}`;

const capacity = 6300;
function particles(w: StreetsWorld) {
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const origin = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage),
    style = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('origin', origin);
  geo.setAttribute('style', style);
  const uniforms = { lightFactor: { value: 1 }, drift: { value: new T.Vector2() } };
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Scirocco • showers, spray & leaves';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 4;
  w.scene.add(mesh);
  let count = 0;
  function add(
    x: number,
    y: number,
    z: number,
    kind: number,
    size: number,
    phase: number,
    alpha: number,
    seed: number,
  ) {
    if (alpha <= 0.003 || count >= capacity) return;
    origin.setXYZW(count, x, y, z, kind);
    style.setXYZW(count, size, phase, alpha, seed);
    count++;
  }
  function upload(c: Climate, reduced: boolean) {
    mesh.visible = count > 0;
    geo.instanceCount = count;
    if (count) {
      uniforms.lightFactor.value = 0.94 - 0.64 * c.night + (reduced ? 0 : c.flash * 0.58);
      uniforms.drift.value.set(c.windX, c.windZ).multiplyScalar(0.37 * c.wind);
      for (const attr of [origin, style]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, count * 4);
        attr.needsUpdate = true;
      }
    }
    count = 0;
  }
  return { add, upload };
}

function wrap(x: number, center: number, width: number) {
  return x - width * Math.floor((x - center) / width + 0.5);
}
function fraction(x: number) {
  return x - Math.floor(x);
}
function water(x: number, z: number) {
  return z >= 17.5 || (z >= 10.73 && x > -9.8 && x < 10.97);
}
// The playable bounds include a one-metre crash margin outside the A1 deck.
function land(x: number, z: number) {
  return z < -610 ? road(x, z) : inRegion(x, z);
}

export function weatherArt(w: StreetsWorld) {
  const surfaces = wetSurfaces(w),
    roof = exposure(w),
    { add, upload } = particles(w);
  let seed = 2525,
    dx = 0,
    dz = 0;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const seeds = Float32Array.from({ length: capacity * 4 }, random);
  return (
    c: Climate,
    p: Target,
    camera: T.PerspectiveCamera,
    t: number,
    dt: number,
    reduced: boolean,
    level: number,
  ) => {
    const eye = camera.position;
    const speed = (reduced ? 0.38 : 1) * c.wind * dt;
    dx += speed * c.windX;
    dz += speed * c.windZ;
    surfaces(c, eye, dx, dz, reduced);
    const leaves = clamp((c.wind - 0.42) * 2.2);
    if (c.rain < 0.005 && c.wet < 0.005 && !leaves) {
      upload(c, reduced);
      return;
    }
    roof.refresh(eye, p);
    const sheltered = roof.height(eye.x, eye.z) > eye.y || roof.height(p.x, p.z) > p.y + 1.5;
    const clearance = p.car && p.car.id !== 8 ? 1.68 : sheltered ? 1.28 : 0.64;
    const quality = level === 2 ? 1 : level === 1 ? 0.69 : 0.46;
    const motion = reduced ? 0.53 : 1;
    const rainCount = Math.floor(4340 * quality * motion * Math.sqrt(c.rain));
    for (let i = 0; i < rainCount; i++) {
      const a = seeds[4 * i],
        b = seeds[4 * i + 1],
        s = seeds[4 * i + 2],
        r = seeds[4 * i + 3];
      const width = r < 0.39 ? 18 : 36;
      const rate = 10 + s * 6;
      const x = wrap(a * width + dx * rate * 0.37, eye.x, width),
        z = wrap(b * width + dz * rate * 0.37, eye.z, width);
      const y = wrap(r * 43 - t * rate * motion, eye.y + 3, 20);
      if (
        y < -0.8 ||
        y < roof.height(x, z) + 0.27 ||
        y < (inCountry(x, z) ? countryY(x, z) : z < -640 ? w.height(x, z) : water(x, z) ? -0.81 : 0.12) + 0.12
      )
        continue;
      const d2 = (eye.x - x) ** 2 + (eye.z - z) ** 2 + (eye.y - y) ** 2;
      const fade = clamp((d2 - clearance ** 2) / 3) * clamp((width ** 2 * 0.25 - d2) / (width ** 2 * 0.12));
      add(x, y, z, 0, (0.22 + 0.29 * s) * motion, 0, fade * (0.24 + 0.36 * r) * Math.sqrt(c.rain), s);
    }
    // Impact positions change only when their own lifetimes reset. World locking
    // prevents footsteps and camera pans from dragging ripples along the street.
    const impacts = Math.floor(410 * c.rain * quality * motion);
    for (let i = 0; i < impacts; i++) {
      const k = i * 4,
        s = seeds[k + 2],
        phase = t * motion * (2.2 + s) + seeds[k + 3],
        cycle = Math.floor(phase),
        age = fraction(phase);
      const x = wrap(24 * seeds[k] + cycle * 8.17, eye.x, 24),
        z = wrap(24 * seeds[k + 1] + cycle * 5.68, eye.z, 24);
      const sea = water(x, z);
      if (!sea && !land(x, z)) continue;
      const y = sea ? -0.797 : w.height(x, z, eye.y) + 0.021;
      if (roof.height(x, z) > y) continue;
      const a = clamp((144 - (x - eye.x) ** 2 - (z - eye.z) ** 2) / 64) * (1 - age) * 0.65;
      add(x, y, z, 1, 0.037 + age * (0.1 + s * 0.115), age, a, s);
      if (age < 0.5)
        add(x, y + 0.025 + 0.096 * Math.sin(age * 6.28), z, 4, 0.067 + age * 0.084, age, a * 1.35, s);
    }
    for (let i = 0; i < Math.floor(88 * leaves * quality * motion); i++) {
      const k = i * 4,
        s = seeds[k + 2],
        angle = seeds[k + 3] * 6.28 + t * motion * (3 + 5 * s);
      const x = wrap(30 * seeds[k] + dx * (3 + 4 * s) + 0.39 * Math.cos(angle * 0.6), eye.x, 30),
        z = wrap(30 * seeds[k + 1] + dz * (3 + 4 * s) + 0.39 * Math.sin(angle * 0.6), eye.z, 30);
      if (water(x, z) || roof.height(x, z) > -1 || !land(x, z)) continue;
      const y = w.height(x, z) + 0.11 + (0.23 + 2.45 * s) * (0.5 + 0.5 * Math.sin(angle * 0.42)) ** 2;
      const d = (eye.x - x) ** 2 + (eye.z - z) ** 2 + (eye.y - y) ** 2;
      add(
        x,
        y,
        z,
        3,
        0.067 + s * 0.073,
        angle,
        clamp((225 - d) / 80) * clamp((d - clearance ** 2) * 0.5),
        seeds[k + 3],
      );
    }
    if (c.wet > 0.02)
      for (const fleet of [w.parked, w.traffic, w.responders])
        for (const v of fleet) {
          const velocity = Math.abs(v.speed),
            d = (v.x - eye.x) ** 2 + (v.z - eye.z) ** 2;
          if (velocity < 1.9 || d > 18 ** 2) continue;
          const country = inCountry(v.x, v.z);
          if (!(country ? countryRoad(v.x, v.z) : road(v.x, v.z))) continue;
          const base = country ? countryY(v.x, v.z) : 0,
            power = clamp((velocity - 1.9) / 11) * (dirtTrack(v.x, v.z) ? 0.72 : 1),
            sx = Math.sin(v.yaw),
            sz = -Math.cos(v.yaw);
          const count = Math.ceil((17 + power * 21) * quality * motion);
          for (let j = 0; j < count; j++) {
            const k = j * 4,
              s = seeds[k],
              age = fraction(t * motion * (2.6 + s) + seeds[k + 1]);
            const across = (j % 2 ? 1 : -1) * (v.width * 0.41 + age * (0.22 + 0.72 * seeds[k + 2]));
            const behind = Math.sign(v.speed) * (v.length * 0.35 + age * (0.7 + power * 2.15));
            const x = v.x - sx * behind - sz * across,
              z = v.z - sz * behind + sx * across;
            const expected = v.y + (country ? countryY(x, z) - base : 0);
            const floor = w.height(x, z, expected);
            if (Math.abs(floor - expected) > 0.31 || w.staticBlocked(x, z, 0.06, floor + 0.46, floor + 6))
              continue;
            const y = floor + 0.09 + age * (1 - age) * (0.68 + 2.3 * power) * seeds[k + 3];
            if ((x - eye.x) ** 2 + (z - eye.z) ** 2 + (y - eye.y) ** 2 < clearance ** 2) continue;
            add(
              x,
              y,
              z,
              2,
              0.061 + age * (0.12 + 0.27 * s),
              age,
              (1 - age) * c.wet * power * 0.45 * clamp((324 - d) / 160),
              s,
            );
          }
        }
    upload(c, reduced);
  };
}
