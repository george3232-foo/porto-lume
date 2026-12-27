import * as T from 'three';
import { clamp, ease, easeAngle, StreetsWorld, turnBy } from './spatial';
import type { Input } from './controls';
import type { Car, HeroPose, Target } from './layout';

// Bright plaster, blue air shadows and a small warm bloom around the setting sun.
export function atmosphere(w: StreetsWorld, renderer: T.WebGLRenderer) {
  const scene = w.scene;
  const sun = new T.DirectionalLight(0xffefd9, 3.3),
    ambient = new T.HemisphereLight(0xd3eaff, 0x9d93a3, 1.42);
  scene.add(sun, sun.target, ambient);
  sun.castShadow = true;
  sun.shadow.bias = -0.00034;
  sun.shadow.normalBias = 0.022;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 2, far: 146 });
  sun.shadow.camera.updateProjectionMatrix();
  const vec = new T.Vector3(-0.54, 1, 0.54).normalize();
  const sky = new T.Mesh(
    new T.SphereGeometry(470, 36, 18),
    new T.ShaderMaterial({
      uniforms: { night: { value: 0 }, sun: { value: vec } },
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 dir;uniform float night;uniform vec3 sun;
    void main(){vec3 v=normalize(dir);float u=clamp(v.y*1.58,0.,1.);float a=max(dot(sun,v),0.);
      vec3 day=mix(vec3(.91,.845,.65),vec3(.112,.504,.828),pow(u,.52));
      day+=vec3(1.,.72,.32)*(.38*pow(a,14.)+1.7*smoothstep(.9991,.99932,a));
      vec3 dusk=mix(vec3(.126,.105,.24),vec3(.008,.014,.061),sqrt(u));
      float star=fract(sin(dot(floor(v.xy*315.),vec2(23.24,51.4)))*1574.1);
      dusk+=smoothstep(.998,.9997,star)*.68*smoothstep(.12,.6,u)+smoothstep(.9995,.99958,a)*.9;
      gl_FragColor=vec4(mix(day,dusk,night),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -6;
  scene.add(sky);
  const fog = (scene.fog = new T.FogExp2(0xc7dddf, 0.0058));
  const dayFog = new T.Color(0xc7dddf),
    lateFog = new T.Color(0x475071),
    lightDay = new T.Color(0xffefd9),
    lightLate = new T.Color(0x9facff);
  const underDay = new T.Color(0x9d93a3),
    underLate = new T.Color(0x694465);
  const baseSky = new T.Color(0xd3eaff),
    evening = new T.Color(0x9399de);
  let dark = 0;
  function update(camera: T.Camera, at: T.Vector3, night: boolean, dt: number) {
    dark = ease(dark, night ? 1 : 0, 1.7, dt);
    if (Math.abs(dark - +night) < 0.001) dark = +night;
    sky.material.uniforms.night.value = dark;
    sky.position.copy(camera.position);
    sun.color.lerpColors(lightDay, lightLate, dark);
    ambient.color.lerpColors(baseSky, evening, dark);
    ambient.groundColor.lerpColors(underDay, underLate, dark);
    sun.intensity = 3.22 - dark * 2.23;
    ambient.intensity = 1.51 - 0.66 * dark;
    fog.color.lerpColors(dayFog, lateFog, dark);
    fog.density = 0.0056 + 0.0028 * dark;
    sun.target.position.set(Math.round(at.x / 2) * 2, 0, Math.round(at.z / 2) * 2);
    sun.position.copy(sun.target.position).addScaledVector(vec, 78);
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
  return { quality, update };
}

export class View {
  cam = new T.PerspectiveCamera(59, innerWidth / innerHeight, 0.045, 620);
  focus = new T.Vector3();
  private desired = new T.Vector3();
  private distance = -1;
  private eyeY = 0;
  private fov = 59;
  first = false;
  constructor(
    private w: StreetsWorld,
    readonly input: Input,
  ) {
    this.cam.rotation.order = 'YXZ';
  }
  reset(yaw: number, car = false) {
    this.input.yaw = yaw;
    this.input.pitch = this.first ? -0.065 : car ? -0.22 : -0.16;
    this.distance = -1;
    this.eyeY = 0;
  }
  resize() {
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
  }
  private lens(next: number) {
    if (Math.abs(this.fov - next) < 0.001) return;
    this.fov = this.cam.fov = next;
    this.cam.updateProjectionMatrix();
  }
  arrival(x: number, t: number) {
    if (t < 3.75) {
      const d = t / 3.75;
      this.lens(this.cam.aspect < 1 ? 66 : 49);
      this.focus.set(x + 3, 6.28, -14.98);
      this.cam.position.set(x - 7, 11.5 + 2.2 * d, -24.66 - 1.5 * d);
    } else {
      this.lens(this.cam.aspect < 1 ? 74 : 65);
      // From the platform, look along the coaches as the doors open.
      this.cam.position.set(0.71 - (t - 3.75) * 0.21, 6.66, -11.44);
      this.focus.set(-0.42, 6.25, -14.05);
    }
    this.cam.lookAt(this.focus);
  }
  title(t: number) {
    const portrait = innerWidth < innerHeight,
      pan = 1.15 * Math.sin(t * 0.112);
    this.lens(portrait ? 59 : 44);
    this.cam.position.set(19 + pan, portrait ? 26 : 22, portrait ? 49 : 42);
    this.focus.set(portrait ? 0 : -10, portrait ? -0.3 : 2.9, 1);
    this.cam.lookAt(this.focus);
  }
  set(target: Target, pose: HeroPose, inside: boolean, seat: (c: Car) => T.Vector3, dt: number) {
    const car = target.car,
      drive = car && inside,
      first = this.first && (inside || pose.entry === 0);
    const input = this.input,
      lookBack = input.down('KeyC'),
      v = Math.abs(target.speed),
      facing = target.yaw;
    if (drive && first && lookBack) {
      // Hold C for a rear bumper view instead of looking through an opaque cabin.
      this.cam.position.set(
        car.x - Math.sin(facing) * (car.length * 0.5 + 0.14),
        car.y + 1.15,
        car.z + Math.cos(facing) * (car.length * 0.5 + 0.14),
      );
      this.cam.rotation.set(-0.09, -facing - Math.PI, 0, 'YXZ');
      this.cam.updateMatrixWorld();
      return false;
    }
    if (drive && !lookBack && performance.now() - input.aimed > 760) {
      input.yaw = easeAngle(input.yaw, facing, first ? 11 : Math.min(7, 1 + v * 1.3), dt);
      input.pitch = ease(input.pitch, first ? -0.047 : -0.225, 4, dt);
    }
    if (drive && first) input.yaw = facing + clamp(turnBy(input.yaw - facing), -1.34, 1.34);
    const a = input.yaw + (lookBack ? Math.PI : 0),
      pitch = clamp(input.pitch, first ? -1.33 : -1.24, first ? 1.24 : 0.54);
    const lift = drive ? (car.id === 2 ? 1.72 : 1.25) : 1.39,
      oy = drive ? target.y : pose.y;
    if (!pose.grounded || drive || Math.abs(this.eyeY - oy) > 0.45) this.eyeY = oy;
    else this.eyeY = ease(this.eyeY, oy, 19, dt);
    const headBob = pose.grounded && !drive ? 0.017 * clamp(v / 2.2) * Math.sin(pose.stride * 8.8) : 0;
    this.focus.set(drive ? target.x : pose.x, this.eyeY + lift, drive ? target.z : pose.z);
    if (first) {
      if (drive) this.cam.position.copy(seat(car));
      else
        this.cam.position.set(
          pose.x + 0.065 * Math.sin(a),
          this.eyeY + 1.61 + headBob,
          pose.z - 0.065 * Math.cos(a),
        );
      this.cam.rotation.set(pitch, -a, 0, 'YXZ');
      this.distance = -1;
      this.lens(
        ease(this.fov, (drive ? 73 : 72) + (this.cam.aspect < 1 ? 7 : 0) + Math.min(5, v * 0.33), 9, dt),
      );
    } else {
      const truck = car?.id === 2;
      const d = drive ? (truck ? 8.68 : car.id === 8 ? 5.56 : 6.6) + Math.min(1.24, v * 0.052) : 3.54;
      const length = d * (this.cam.aspect < 1 ? 1.15 : 1),
        h = Math.cos(pitch) * length;
      this.desired
        .set(
          -Math.sin(a) * h,
          Math.max(-lift + 0.23, -Math.sin(pitch) * length + (drive ? 0.67 : 0.33)),
          Math.cos(a) * h,
        )
        .add(this.focus);
      // A shorter boom stays below the station roof. In tight doorways, put
      // the camera at eye height so it cannot clip through the character.
      const platform = pose.y > 4 && pose.z < -10 && Math.abs(pose.x) < 9;
      const limit = Math.min(platform ? 1.88 : Infinity, this.w.boomLength(this.focus, this.desired));
      this.distance = this.distance < 0 || limit < this.distance ? limit : ease(this.distance, limit, 8, dt);
      this.cam.position.copy(this.desired).sub(this.focus).setLength(this.distance).add(this.focus);
      if (!drive && this.distance < 1.02) {
        this.cam.position.set(pose.x, this.eyeY + 1.61 + headBob, pose.z);
      }
      this.cam.rotation.set(pitch - (platform ? 0.1 : 0), -a, 0, 'YXZ');
      this.lens(
        ease(
          this.fov,
          57 + (drive ? Math.min(11, 3 + v * 0.49) : clamp(v - 4, 0, 3)) + (this.cam.aspect < 1 ? 10 : 0),
          9,
          dt,
        ),
      );
    }
    this.cam.updateMatrixWorld();
    return this.distance < 1.02;
  }
}
