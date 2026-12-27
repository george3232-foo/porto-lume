import { deckY } from './region';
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
    this.previousRide = null;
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
  private previousRide: number | null = null;
  private candidate = new T.Vector3();
  private orbit = 0;
  private elevation = 0;

  // The street boom tests static geometry. Check the lens against painted
  // vehicle bodies too, especially when the two services pass each other.
  private inVehicle(v: Car | StreetsWorld['tram'], height: number) {
    const p = this.candidate;
    if (p.y > v.y + height) return false;
    const x = p.x - v.x,
      z = p.z - v.z,
      c = Math.cos(v.yaw),
      s = Math.sin(v.yaw);
    return Math.abs(x * s - z * c) < v.length / 2 + 0.3 && Math.abs(x * c + z * s) < v.width / 2 + 0.3;
  }
  private rideBoom(yaw: number, lift: number, dt: number, retract = false) {
    const reach = this.cam.aspect < 1 ? 11.6 : 10.1;
    this.desired.set(-Math.sin(yaw) * Math.cos(lift), Math.sin(lift), Math.cos(yaw) * Math.cos(lift));
    const p = this.candidate;
    const wanted = this.distance < 0 ? reach : ease(this.distance, reach, 6, dt);
    p.copy(this.focus).addScaledVector(this.desired, wanted);
    const limit = this.w.boomLength(this.focus, p);
    if (limit < 4.25 || (!retract && limit < this.distance - 0.25)) return false;
    const d = limit;
    p.copy(this.focus).addScaledVector(this.desired, d);
    if (limit < wanted - 0.001 && this.w.boomLength(this.focus, p) < d - 0.001) return false;
    if (this.inVehicle(this.w.tram, 4.2)) return false;
    for (const v of this.w.traffic) if (this.inVehicle(v, v.length > 6 ? 3.4 : 2)) return false;
    for (const v of this.w.responders) if (this.inVehicle(v, 3.4)) return false;
    for (const v of this.w.parked) if (this.inVehicle(v, 3.5)) return false;
    this.cam.position.copy(p);
    this.distance = d;
    this.orbit = yaw;
    this.elevation = lift;
    return true;
  }
  ride(t: Target, dt: number) {
    const i = this.input,
      angle = t.yaw,
      active = performance.now() - i.aimed < 3000;
    if (this.previousRide === null) {
      i.yaw = this.first ? angle : angle - 0.36;
      i.pitch = this.first ? -0.03 : -0.26;
      this.distance = -1;
    } else {
      // A reversing tram changes its leading end without turning the cabin.
      const turn = turnBy(angle - this.previousRide);
      if (Math.abs(turn) < Math.PI / 2) i.yaw += turn;
    }
    this.previousRide = angle;
    if (!active && !this.first) {
      i.yaw = easeAngle(i.yaw, angle - 0.36, 2.4, dt);
      i.pitch = ease(i.pitch, -0.26, 2.4, dt);
    }
    const yaw = i.yaw + (i.down('KeyC') ? Math.PI : 0);
    this.focus.set(t.x, t.y + 1.83, t.z);
    this.lens(ease(this.fov, (this.first ? 76 : 62) + (this.cam.aspect < 1 ? 8 : 0), 10, dt));
    if (this.first) {
      this.distance = -1;
      this.cam.position.copy(this.focus);
      this.cam.rotation.set(clamp(i.pitch, -1.24, 1.25), -yaw, 0, 'YXZ');
    } else {
      const lift = clamp(0.085 - i.pitch, 0.17, 0.9);
      const orbit = this.distance < 0 ? yaw : easeAngle(this.orbit, yaw, 12, dt);
      const pitch = this.distance < 0 ? lift : ease(this.elevation, lift, 10, dt);
      // Slide around posts or tuck beneath an arch before looking along the road.
      const side = turnBy(angle - orbit) < 0 ? -1 : 1;
      let clear = this.rideBoom(orbit, pitch, dt);
      if (!clear) {
        for (const step of [0.055, 0.12, 0.22]) {
          if (
            this.rideBoom(orbit + side * step, pitch, dt) ||
            this.rideBoom(orbit - side * step, pitch, dt) ||
            this.rideBoom(orbit, Math.max(0.16, pitch - step), dt) ||
            this.rideBoom(orbit, Math.min(1.28, pitch + step), dt)
          ) {
            clear = true;
            break;
          }
        }
      }
      if (
        !clear &&
        !this.rideBoom(orbit, pitch, dt, true) &&
        !this.rideBoom(orbit, 0.65, dt, true) &&
        !this.rideBoom(orbit, 1.05, dt, true) &&
        !this.rideBoom(orbit, 0.17, dt, true) &&
        !this.rideBoom(angle, 0.17, dt, true) &&
        !this.rideBoom(angle + Math.PI, 0.17, dt, true)
      ) {
        // Confined streets: search both sides for another unobstructed boom.
        for (let k = 1; k <= 12; k++) {
          const offset = (k * Math.PI) / 12;
          if (this.rideBoom(orbit + offset, 0.32, dt, true) || this.rideBoom(orbit - offset, 0.32, dt, true))
            break;
        }
      }
      this.cam.lookAt(this.focus);
    }
    this.cam.updateMatrixWorld();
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
  // A slow title sequence introduces the landmarks used on the map. Each shot
  // has a separate framing for a narrow screen; gameplay never uses this path.
  title(t: number) {
    const portrait = this.cam.aspect < 1;
    const shot = Math.floor(t / 10) % 5;
    const pan = Math.sin(((t % 10) / 10 - 0.5) * 1.9);
    let location = 'PORTO LUME';
    switch (shot) {
      case 0:
        this.lens(portrait ? 59 : 44);
        this.cam.position.set(20 + pan * 1.3, portrait ? 26 : 22, portrait ? 49 : 42);
        this.focus.set(portrait ? 0 : -10, portrait ? -0.3 : 2.9, 1);
        break;
      case 1:
        location = 'CENTRO STORICO';
        this.lens(portrait ? 68 : 55);
        this.cam.position.set(2.4 + pan * 2, 10 + pan * 2, -244 - pan * 1.5);
        this.focus.set(portrait ? -1 : -10, portrait ? 10 : 13.7, -282);
        break;
      case 2:
        location = 'TORRE AURORA';
        this.lens(portrait ? 61 : 52);
        this.cam.position.set(77 + pan * 7, 73 + pan * 3, -292 - pan * 4);
        this.focus.set(portrait ? 56 : 20, portrait ? 24 : 37, -404);
        break;
      case 3:
        location = 'SAN MARCO';
        this.lens(portrait ? 64 : 49);
        this.cam.position.set(-58.7 + pan * 1.1, 5.6 + pan * 0.6, -458 - pan * 2);
        this.focus.set(portrait ? -56 : -61, portrait ? 2 : 3.7, -480);
        break;
      default:
        location = 'A1  ·  PONTE DEL SOLE';
        this.lens(portrait ? 62 : 44);
        this.cam.position.set(-123 + pan * 5, 29 + pan * 1.7, -742 + pan * 4);
        this.focus.set(portrait ? -42 : -48, portrait ? 8 : 11, portrait ? -675 : -698);
    }
    this.cam.lookAt(this.focus);
    return location;
  }
  set(
    target: Target,
    pose: HeroPose,
    inside: boolean,
    seat: (c: Car) => T.Vector3,
    dt: number,
    armed = false,
    cover = false,
  ) {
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
      slope =
        drive && target.z < -640
          ? Math.atan((deckY(target.x + 1) - deckY(target.x - 1)) * 0.5) * Math.sin(a)
          : 0,
      pitch = clamp(input.pitch + slope, first ? -1.33 : -1.24, first ? 1.24 : 0.54);
    const lift = drive ? (car.id === 2 ? 1.72 : 1.25) : cover ? 1.11 : armed ? 1.53 : 1.39,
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
          this.eyeY + (cover ? 1.33 : 1.61) + headBob,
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
      if (armed && !drive) {
        // Offset the third-person boom before testing the complete path.
        const shoulder = this.cam.aspect < 1 ? 0.48 : 0.78;
        this.desired.x += Math.cos(a) * shoulder;
        this.desired.z += Math.sin(a) * shoulder;
      }
      // A shorter boom stays below the station roof. In tight doorways, put
      // the camera at eye height so it cannot clip through the character.
      const platform = !drive && pose.y > 4 && pose.z < -10 && pose.z > -15 && Math.abs(pose.x) < 9;
      const limit = Math.min(platform ? 1.88 : Infinity, this.w.boomLength(this.focus, this.desired));
      this.distance = this.distance < 0 || limit < this.distance ? limit : ease(this.distance, limit, 8, dt);
      this.cam.position.copy(this.desired).sub(this.focus).setLength(this.distance).add(this.focus);
      if (!drive && this.distance < 1.02) {
        this.cam.position.set(pose.x, this.eyeY + 1.61 + headBob, pose.z);
      }
      this.cam.rotation.set(
        pitch - (platform ? 0.1 : 0),
        -a + (armed && !drive && this.distance > 1 ? (this.cam.aspect < 1 ? 0.035 : 0.06) : 0),
        0,
        'YXZ',
      );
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
