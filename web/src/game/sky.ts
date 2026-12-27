import { countryY, inCountry } from './country';
import * as T from 'three';
import type { StreetsWorld } from './spatial';
import type { Climate } from './skyState';

// Tileable relief map. Generate once; mipmaps filter the foreshortened banks at the horizon.
function cloudRelief() {
  const size = 256,
    heights = new Float32Array(size * size);
  let seed = 1943;
  const curve = (x: number) => x * x * (3 - 2 * x);
  for (let n = 4, amplitude = 0.48; n <= 256; n *= 2, amplitude *= 0.57) {
    const grid = Float32Array.from({ length: n * n }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    });
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size,
        row = Math.floor(v),
        a = row * n,
        b = ((row + 1) % n) * n,
        f = curve(v - row);
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size,
          left = Math.floor(u),
          right = (left + 1) % n,
          g = curve(u - left);
        const low = grid[a + left] * (1 - g) + grid[a + right] * g;
        const high = grid[b + left] * (1 - g) + grid[b + right] * g;
        heights[y * size + x] += amplitude * (low * (1 - f) + high * f);
      }
    }
  }
  const bytes = new Uint8Array(heights.length);
  for (let i = 0; i < bytes.length; i++)
    bytes[i] = T.MathUtils.clamp(Math.round(128 + heights[i] * 255), 0, 255);
  const map = new T.DataTexture(bytes, size, size, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const fragmentShader = `
  varying vec3 ray;
  uniform sampler2D relief;
  uniform vec2 drift;
  uniform vec3 solar, lunar, horizon, zenith, vapour, silver, flare;
  uniform float cover, haze, stars, gold, lightning, daylight;

  // Cells in world direction space keep point sizes even across the poles and camera turns.
  float starlight(vec3 d) {
    vec3 p=d*48.;
    vec3 h=fract(floor(p)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yxz+33.33);
    h=fract((h.xxy+h.yxx)*h.zyx);
    vec3 q=fract(p)-.22-.56*h;
    float r=length(q);
    float bright=fract(17.31*h.x+9.53*h.z);
    float width=max(.038,length(fwidth(p))*.49);
    float radius=.032+.062*bright*bright;
    return (1.-smoothstep(radius-width,radius+width,r))*min(1.,radius/width)*bright;
  }

  void main(){
    vec3 d=normalize(ray);
    float y=max(d.y,0.);
    float air=pow(min(1.,y*1.58),.52);
    vec3 colour=mix(horizon,zenith,air);
    float toward=max(0.,dot(d,solar));
    float beam=pow(toward,14.);
    float sunDist=length(d-solar), moonDist=length(d-lunar);
    float edge=max(.00065, length(fwidth(d))*.45);
    float disk=1.-smoothstep(.031-edge,.031+edge,sunDist);
    float moon=1.-smoothstep(.026-edge,.026+edge,moonDist);
    float rising=smoothstep(-.045,.025,solar.y);
    float bloom=.38*beam+.67*exp(-sunDist*26.);
    colour+=gold*vec3(.86,.205,.045)*pow(toward,3.)*exp(-y*6.);
    colour+=flare*(bloom*rising+disk*1.65);
    colour+=stars*vec3(.68,.81,1.)*starlight(d)*smoothstep(.042,.31,y);
    vec3 moonNormal=(d-lunar)/.026;
    float phase=smoothstep(-.44,-.34,moonNormal.x+.28*moonNormal.y+.48*dot(moonNormal,moonNormal));
    float maria=texture2D(relief,moonNormal.xy*.48).r;
    colour+=vec3(.72,.85,1.)*stars*(.24*exp(-moonDist*13.)+moon*(.18+phase*(.42+.63*maria)));

    // Two depths moving with the breeze. Sample the sunward slope to light exposed edges.
    vec2 p=d.xz/(y+.135);
    vec2 uv=p*.156-drift+vec2(.34,.17);
    vec2 detail=uv*3.8+drift*.74;
    float base=texture2D(relief,uv).r;
    float height=.72*base+.28*texture2D(relief,detail).r;
    float lit=texture2D(relief,uv+mix(lunar.xz,solar.xz,daylight)*.046).r;
    float slope=smoothstep(-.11,.14,base-lit);
    float bank=height-.586+.36*cover;
    float opacity=smoothstep(-.045,.078,bank);
    float opening=1.-smoothstep(.04,.31,min(sunDist,moonDist));
    opacity*=1.-.83*opening*(1.-smoothstep(.12,.55,cover));
    float thin=texture2D(relief,p*vec2(.065,.24)-drift*.38).r;
    float veil=smoothstep(.54,.79,thin)*.36;
    float depth=smoothstep(.01,.21,bank);
    vec3 cloud=mix(vapour,silver,clamp(.56*slope+.47*(1.-depth)-.23*cover,0.,1.));
    cloud+=flare*beam*(1.-depth)*(.42+.27*slope)*(1.-cover)*rising;
    cloud+=vec3(.43,.57,.85)*lightning*(.45+1.6*thin*thin);
    colour=mix(colour,silver,veil);
    colour=mix(colour,cloud,opacity);
    colour=mix(colour,horizon,haze*(1.-.45*y));
    // The bottom of the dome meets the same fog as the outermost water and hills.
    colour=mix(horizon,colour,smoothstep(-.011,.045,d.y));
    gl_FragColor=vec4(colour,1.);
    #include <colorspace_fragment>
  }`;

// Keys in hours relative to the horizon crossing. Interpolate linear light, including fog.
const key = (
  hour: number,
  air: number,
  top: number,
  shade: number,
  rim: number,
  sky: number,
  ground: number,
  source: number,
  direct: number,
  fill: number,
) => ({
  hour,
  air: new T.Color(air),
  top: new T.Color(top),
  shade: new T.Color(shade),
  rim: new T.Color(rim),
  sky: new T.Color(sky),
  ground: new T.Color(ground),
  source: new T.Color(source),
  direct,
  fill,
});
const palette = [
  key(-2, 0x293756, 0x060d24, 0x111b35, 0x43547a, 0x8496d2, 0x64476c, 0x99baff, 0.55, 0.54),
  key(-0.85, 0x736f9c, 0x152e69, 0x302e59, 0xa17591, 0x9dacff, 0x755778, 0xa0baff, 0.24, 0.89),
  key(-0.25, 0xe28b81, 0x394580, 0x613e65, 0xff9a76, 0xffbfbc, 0xa46873, 0xff8656, 0.45, 1.15),
  key(0.25, 0xffbb87, 0x5078ac, 0x926376, 0xffd591, 0xffd4b8, 0xa37473, 0xff9148, 1.85, 1.23),
  key(1.35, 0xf7d4aa, 0x548fc5, 0xa79da6, 0xffebc6, 0xffe6d4, 0xa18483, 0xffbf78, 2.86, 1.36),
  key(3, 0xc7dddf, 0x5ec0eb, 0xafc2d2, 0xfffaf0, 0xd3eaff, 0x9d93a3, 0xffefd9, 3.22, 1.51),
];

export function createSky(w: StreetsWorld, renderer: T.WebGLRenderer) {
  const scene = w.scene;
  const sun = new T.DirectionalLight(0xffefd9, 3.22),
    ambient = new T.HemisphereLight(0xd3eaff, 0x9d93a3, 1.51);
  scene.add(sun, sun.target, ambient);
  sun.castShadow = true;
  sun.shadow.bias = -0.00034;
  sun.shadow.normalBias = 0.022;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 2, far: 146 });
  sun.shadow.camera.updateProjectionMatrix();
  const fog = (scene.fog = new T.FogExp2(0xc7dddf, 0.0056));
  const solar = new T.Vector3(),
    lunar = new T.Vector3(),
    direction = new T.Vector3(),
    drift = new T.Vector2();
  const uniforms = {
    solar: { value: solar },
    lunar: { value: lunar },
    relief: { value: cloudRelief() },
    drift: { value: drift },
    horizon: { value: fog.color },
    zenith: { value: new T.Color() },
    vapour: { value: new T.Color() },
    silver: { value: new T.Color() },
    flare: { value: new T.Color() },
    cover: { value: 0 },
    haze: { value: 0 },
    stars: { value: 0 },
    gold: { value: 0 },
    lightning: { value: 0 },
    daylight: { value: 1 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(470, 36, 18),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 ray; void main(){ray=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader,
    }),
  );
  sky.frustumCulled = false;
  // Opaque geometry rejects hidden fragments before the sky shader runs.
  sky.renderOrder = 9999;
  scene.add(sky);
  const storm = new T.Color(),
    stormTop = new T.Color(),
    stormEdge = new T.Color(),
    rainSky = new T.Color(0xbed6f2),
    flashLight = new T.Color(0xa8cfff);
  const lerp = T.MathUtils.lerp,
    smooth = T.MathUtils.smoothstep;
  const sunColour = new T.Color(0xff983f),
    stormNight = new T.Color(0x283249),
    topNight = new T.Color(0x0e172b),
    edgeNight = new T.Color(0x33405a);
  let previousTime = 0;
  function update(
    camera: T.PerspectiveCamera,
    at: T.Vector3,
    c: Climate,
    t: number,
    dt: number,
    reduced: boolean,
  ) {
    sky.position.copy(camera.position);
    // Symmetric solar arc over the bay, east to west. The lower half spans midnight.
    const rise = 5.85,
      set = 18.85,
      noon = (rise + set) * 0.5;
    const offset = c.hour - noon;
    const altitude = (set - rise) * 0.5 - Math.abs(offset);
    const angle =
      (altitude >= 0 ? offset / (set - rise) : Math.sign(offset) * (0.5 - altitude / (24 - set + rise))) *
      Math.PI;
    const x = -Math.sin(angle),
      y = Math.cos(angle);
    solar.set(x, y * 0.88, 0.54 + 0.1 * y).normalize();
    lunar.set(-x, -y * 0.69, 0.5 - 0.21 * y).normalize();
    let i = 1;
    while (i < palette.length - 1 && altitude > palette[i].hour) i++;
    const a = palette[i - 1],
      b = palette[i],
      f = smooth(altitude, a.hour, b.hour);
    const dark = smooth(-altitude, 0.1, 1.85),
      gold = c.sunset;
    const flash = reduced ? 0 : c.flash,
      cover = c.cloud,
      haze = c.mist,
      overcast = Math.max(0, (cover - 0.09) / 0.91),
      gloom = overcast * 0.77 + c.rain * 0.23;
    const driftStep = t > previousTime ? Math.min(dt, t - previousTime) * (0.0017 + 0.006 * c.wind) : 0;
    if (t < previousTime) drift.set(0, 0);
    previousTime = t;
    if (!reduced) {
      drift.x += c.windX * driftStep;
      drift.y += c.windZ * driftStep;
    }
    uniforms.cover.value = cover;
    uniforms.haze.value = 0.91 * haze;
    uniforms.stars.value = dark;
    uniforms.gold.value = gold * (1 - gloom);
    uniforms.lightning.value = flash;
    uniforms.daylight.value = smooth(altitude, -0.9, -0.2);
    uniforms.flare.value
      .setRGB(1, 0.72, 0.32)
      .lerp(sunColour, gold)
      .multiplyScalar(1 - 0.89 * gloom);
    storm.setHex(0x92a8ba).lerp(stormNight, dark);
    stormTop.setHex(0x435978).lerp(topNight, dark);
    stormEdge.setHex(0xacbdc9).lerp(edgeNight, dark);
    uniforms.zenith.value.lerpColors(a.top, b.top, f).lerp(stormTop, gloom);
    uniforms.vapour.value.lerpColors(a.shade, b.shade, f).lerp(stormTop, gloom);
    uniforms.silver.value.lerpColors(a.rim, b.rim, f).lerp(stormEdge, gloom);
    fog.color.lerpColors(a.air, b.air, f).lerp(storm, gloom);
    fog.color.r += flash * 0.17;
    fog.color.g += flash * 0.26;
    fog.color.b += flash * 0.42;
    // Lighter sea haze above the rooftops; leave rain, mist and night intact.
    const above = scene.userData.airborne ? T.MathUtils.smoothstep(camera.position.y, 35, 100) : 0;
    fog.density = 0.0056 - 0.0012 * above + 0.0028 * dark + 0.0016 * overcast + 0.005 * c.rain + 0.027 * haze;
    ambient.color.lerpColors(a.sky, b.sky, f).lerp(rainSky, 0.48 * gloom);
    ambient.groundColor.lerpColors(a.ground, b.ground, f);
    ambient.intensity = lerp(a.fill, b.fill, f) * (1 + 0.16 * gloom) + flash * 1.25;
    sun.color
      .lerpColors(a.source, b.source, f)
      .lerp(rainSky, 0.62 * gloom)
      .lerp(flashLight, flash);
    // Fade the single shadow caster out for the handoff. Keep rays above grazing
    // incidence so the moving 68 m shadow window remains useful on the ground.
    const handoff = altitude + 0.56;
    sun.intensity =
      (lerp(a.direct, b.direct, f) * (1 - 0.88 * gloom) * (1 - 0.67 * haze) + flash * 1.7) *
      smooth(Math.abs(handoff), 0, 0.28);
    direction.copy(handoff >= 0 ? solar : lunar);
    direction.y = Math.max(0.23, direction.y);
    direction.normalize();
    sun.target.position.set(
      Math.round(at.x / 2) * 2,
      inCountry(at.x, at.z) ? countryY(at.x, at.z) : 0,
      Math.round(at.z / 2) * 2,
    );
    sun.position.copy(sun.target.position).addScaledVector(direction, 78);
  }
  const quality = (level: number) => {
    const size = [768, 1024, 2048][level];
    renderer.shadowMap.enabled = level > 0;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(size, size);
    }
    renderer.setPixelRatio(Math.min([1, 1.35, 1.85][level], devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
  };
  return { quality, update, sun };
}
